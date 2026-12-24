import { z } from "zod";
import {
  WORKSPACE_CHANGED_CODE,
  WORKSPACE_IDENTITY_HEADER,
} from "@/constants/workspace";
import {
  getWorkspaceRequestIdentity,
  notifyWorkspaceChanged,
} from "@/lib/workspaceRequest";
import {
  type ChatQuota,
  type ChatRoom,
  type CreateChat,
  chatHistorySchema,
  chatIdSchema,
  chatQuotaSchema,
  chatRoomSchema,
  type SendMessage,
} from "@/schemas/chat.schema";
import { apiClient } from "./apiClient";

const endpoint = "/api/v1/chat/conversations";
const quotaEndpoint = "/api/v1/chat/quota";
const config = { baseURL: "/" };
const idResponse = z.object({ id: chatIdSchema });

export interface ChatStreamCallbacks {
  onAck?: (payload: { conversationId: string; messageId: string }) => void;
  onStatus?: (label: string) => void;
  onDelta?: (text: string) => void;
  onDone?: (payload: {
    message: ChatRoom["messages"][number] | null;
    quota: ChatQuota | null;
    stopped: boolean;
  }) => void;
  onError?: (payload: {
    message: string;
    retryable: boolean;
    quota: ChatQuota | null;
  }) => void;
}

export type ChatStreamOutcome =
  | { kind: "message"; id: string }
  | { kind: "stream"; stopped: boolean; incomplete?: boolean };

function parseSseBlock(block: string): { event: string; data: string } | null {
  const lines = block.split(/\r?\n/);
  let event = "message";
  const dataLines: string[] = [];
  for (const line of lines) {
    if (!line || line.startsWith(":")) continue;
    if (line.startsWith("event:")) {
      event = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trimStart());
    }
  }
  if (!dataLines.length) return null;
  return { event, data: dataLines.join("\n") };
}

export const chatService = {
  async open(input: CreateChat) {
    const { data } = await apiClient.post(endpoint, input, config);
    return idResponse.parse(data).id;
  },
  async quota(signal?: AbortSignal) {
    const { data } = await apiClient.get(quotaEndpoint, { ...config, signal });
    return chatQuotaSchema.parse(data);
  },
  async history(offset: number, signal: AbortSignal) {
    const { data } = await apiClient.get(endpoint, {
      ...config,
      params: { offset },
      signal,
    });
    return chatHistorySchema.parse(data);
  },
  async room(id: string, before: string | undefined, signal: AbortSignal) {
    const { data } = await apiClient.get(`${endpoint}/${id}`, {
      ...config,
      params: { before },
      signal,
    });
    return chatRoomSchema.parse(data);
  },
  async send(id: string, input: SendMessage) {
    const { data } = await apiClient.post(
      `${endpoint}/${id}/messages`,
      input,
      config,
    );
    return idResponse.parse(data).id;
  },
  async stop(id: string) {
    await apiClient.post(`${endpoint}/${id}/stop`, undefined, config);
  },
  async sendStream(
    id: string,
    input: SendMessage,
    callbacks: ChatStreamCallbacks,
    signal: AbortSignal,
  ): Promise<ChatStreamOutcome> {
    const identity = getWorkspaceRequestIdentity();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "text/event-stream, application/json",
    };
    if (identity) {
      headers[WORKSPACE_IDENTITY_HEADER] = identity;
    }

    const response = await fetch(`${endpoint}/${id}/messages`, {
      method: "POST",
      headers,
      body: JSON.stringify(input),
      signal,
    });

    if (!response.ok) {
      const errData = (await response.json().catch(() => null)) as {
        code?: string;
        message?: string;
      } | null;
      if (errData?.code === WORKSPACE_CHANGED_CODE && identity) {
        notifyWorkspaceChanged(identity);
      }
      throw Object.assign(
        new Error(errData?.message || "Pesan belum terkirim. Coba kirim lagi."),
        { status: response.status, code: errData?.code },
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/event-stream")) {
      const json = await response.json();
      return { kind: "message", id: idResponse.parse(json).id };
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("Streaming respons tidak tersedia.");
    }

    const decoder = new TextDecoder();
    let buffer = "";
    let stopped = false;
    let receivedAck = false;
    let receivedTerminalEvent = false;

    const dispatchBlock = (rawBlock: string) => {
      const parsed = parseSseBlock(rawBlock);
      if (!parsed) return;
      let payload: Record<string, unknown> = {};
      try {
        payload = JSON.parse(parsed.data) as Record<string, unknown>;
      } catch {
        return;
      }
      if (parsed.event === "ack") {
        receivedAck = true;
        callbacks.onAck?.({
          conversationId: String(payload.conversationId ?? id),
          messageId: String(payload.messageId ?? input.id),
        });
      } else if (parsed.event === "status") {
        callbacks.onStatus?.(String(payload.label ?? ""));
      } else if (parsed.event === "delta") {
        callbacks.onDelta?.(String(payload.text ?? ""));
      } else if (parsed.event === "done") {
        receivedTerminalEvent = true;
        stopped = Boolean(payload.stopped);
        callbacks.onDone?.({
          message:
            (payload.message as ChatRoom["messages"][number] | null) ?? null,
          quota: (payload.quota as ChatQuota | null) ?? null,
          stopped,
        });
      } else if (parsed.event === "error") {
        receivedTerminalEvent = true;
        callbacks.onError?.({
          message: String(
            payload.message ?? "Kasin AI belum berhasil memproses pertanyaan.",
          ),
          retryable: Boolean(payload.retryable),
          quota: (payload.quota as ChatQuota | null) ?? null,
        });
      }
    };

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split(/\r?\n\r?\n/);
        buffer = parts.pop() ?? "";
        for (const part of parts) {
          dispatchBlock(part);
        }
      }
      if (buffer.trim()) {
        dispatchBlock(buffer);
      }
    } finally {
      reader.releaseLock();
    }

    if (!receivedTerminalEvent && !signal.aborted) {
      if (!receivedAck) {
        throw new Error(
          "Koneksi terputus sebelum pesan diterima. Coba kirim lagi.",
        );
      }
      callbacks.onError?.({
        message:
          "Koneksi ke Kasin AI terputus sebelum jawaban selesai. Silakan coba lagi.",
        retryable: true,
        quota: null,
      });
      return { kind: "stream", stopped: false, incomplete: true };
    }

    return { kind: "stream", stopped };
  },
  async remove(id: string, messageId?: string) {
    const path = messageId
      ? `${endpoint}/${id}/messages/${messageId}`
      : `${endpoint}/${id}`;
    await apiClient.delete(path, config);
  },
  eventsUrl(id: string, identity: string, revision?: string) {
    const params = new URLSearchParams({ workspace: identity });
    if (revision !== undefined) params.set("revision", revision);
    return `${endpoint}/${id}/events?${params}`;
  },
};
