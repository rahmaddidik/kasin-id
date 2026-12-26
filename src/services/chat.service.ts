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
  type ChatAction,
  type ChatActionCreatePayload,
  type ChatActionUpdatePayload,
  type ChatQuota,
  type ChatRoom,
  type CreateChat,
  chatActionSchema,
  chatHistorySchema,
  chatIdSchema,
  chatQuotaSchema,
  chatRoomSchema,
  type SendMessage,
} from "@/schemas/chat.schema";
import { apiClient } from "./apiClient";

const endpoint = "/api/v1/chat/conversations";
const actionsEndpoint = "/api/v1/chat/actions";
const quotaEndpoint = "/api/v1/chat/quota";
const config = { baseURL: "/" };
const idResponse = z.object({ id: chatIdSchema });

export type ConfirmChatActionClientResult =
  | { status: "confirmed"; idempotent: boolean; action: ChatAction }
  | { status: "refreshed"; message: string; action: ChatAction }
  | { status: "invalid"; message: string; action: ChatAction };

export interface ChatStreamCallbacks {
  onAck?: (payload: { conversationId: string; messageId: string }) => void;
  onStatus?: (label: string) => void;
  onDelta?: (text: string) => void;
  onDone?: (payload: {
    message: ChatRoom["messages"][number] | null;
    action: ChatAction | null;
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
          action: (payload.action as ChatAction | null) ?? null,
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
  async getAction(id: string) {
    const { data } = await apiClient.get<{ action: ChatAction }>(
      `${actionsEndpoint}/${id}`,
      config,
    );
    return chatActionSchema.parse(data.action);
  },
  async confirmAction(
    id: string,
    version: number,
  ): Promise<ConfirmChatActionClientResult> {
    const response = await apiClient.post<Record<string, unknown>>(
      `${actionsEndpoint}/${id}/confirm`,
      { version },
      {
        ...config,
        validateStatus: (status) =>
          (status >= 200 && status < 300) || status === 409,
      },
    );
    if (response.status === 409) {
      const code = response.data?.code;
      if (code === "DRAFT_REFRESHED" || code === "DRAFT_INVALID") {
        return {
          status: code === "DRAFT_REFRESHED" ? "refreshed" : "invalid",
          message: String(
            response.data.message ?? "Draf perlu ditinjau ulang.",
          ),
          action: chatActionSchema.parse(response.data.action),
        };
      }
      throw Object.assign(
        new Error(
          String(
            response.data?.message ?? "Draf tindakan tidak dapat dikonfirmasi.",
          ),
        ),
        { status: 409, code },
      );
    }
    return {
      status: "confirmed",
      idempotent: Boolean(response.data?.idempotent),
      action: chatActionSchema.parse(response.data?.action),
    };
  },
  async reviseAction(
    id: string,
    version: number,
    payload: ChatActionCreatePayload | ChatActionUpdatePayload,
  ) {
    const { data } = await apiClient.patch<{ action: ChatAction }>(
      `${actionsEndpoint}/${id}`,
      { version, payload },
      config,
    );
    return chatActionSchema.parse(data.action);
  },
  async cancelAction(id: string, version?: number) {
    const { data } = await apiClient.post<{ action: ChatAction }>(
      `${actionsEndpoint}/${id}/cancel`,
      { version },
      config,
    );
    return chatActionSchema.parse(data.action);
  },
};
