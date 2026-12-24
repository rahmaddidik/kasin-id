import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import type { ChatRoom, SendMessage } from "@/schemas/chat.schema";
import { chatService } from "@/services/chat.service";
import { createClientUuid } from "@/utils/clientUuid";
import { workspaceIdentity } from "@/utils/workspaceIdentity";
import { chatKeys } from "./queryKeys";

const useChatIdentity = () => {
  const { userId, householdId, role } = useAppWorkspace();
  return workspaceIdentity(userId, householdId, role) ?? "";
};

export const useChatQuota = () => {
  const identity = useChatIdentity();
  return useQuery({
    queryKey: chatKeys.quota(identity),
    queryFn: ({ signal }) => chatService.quota(signal),
    gcTime: 0,
    staleTime: 0,
    enabled: Boolean(identity),
  });
};

export const useChatHistory = () => {
  const identity = useChatIdentity();
  return useInfiniteQuery({
    queryKey: chatKeys.history(identity),
    queryFn: ({ pageParam, signal }) => chatService.history(pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (page, pages) =>
      page.hasMore
        ? pages.reduce((total, item) => total + item.items.length, 0)
        : undefined,
    gcTime: 0,
    staleTime: 0,
    enabled: Boolean(identity),
  });
};

export const useOpenChat = () => {
  const identity = useChatIdentity();
  const client = useQueryClient();
  return useMutation({
    mutationFn: chatService.open,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: chatKeys.history(identity) }),
    gcTime: 0,
  });
};

export const useChatRoom = (id?: string) => {
  const identity = useChatIdentity();
  const client = useQueryClient();
  const room = useInfiniteQuery({
    queryKey: chatKeys.room(identity, id ?? ""),
    queryFn: ({ pageParam, signal }) =>
      chatService.room(id ?? "", pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) =>
      page.hasOlder ? page.messages[0]?.sequence : undefined,
    gcTime: 0,
    staleTime: 0,
    enabled: Boolean(identity && id),
  });
  const errorStatus =
    typeof room.error === "object" &&
    room.error !== null &&
    "status" in room.error
      ? (room.error as { status?: number }).status
      : undefined;
  const terminalError =
    errorStatus === 401 ||
    errorStatus === 403 ||
    errorStatus === 404 ||
    errorStatus === 409;

  useEffect(() => {
    if (!identity || !id || terminalError) return;
    let lastRevision: string | undefined;
    let source: EventSource | undefined;
    let fallback: ReturnType<typeof setInterval> | undefined;
    const refresh = () => {
      void client.invalidateQueries({ queryKey: chatKeys.room(identity, id) });
    };
    const stopFallback = () => {
      clearInterval(fallback);
      fallback = undefined;
    };
    const startFallback = () => {
      if (fallback === undefined) {
        fallback = setInterval(() => {
          refresh();
          connect();
        }, 10_000);
      }
    };
    const disconnect = () => {
      source?.close();
      source = undefined;
      stopFallback();
    };
    const connect = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) {
        disconnect();
        return;
      }
      if (source) return;
      if (typeof EventSource === "undefined") {
        startFallback();
        return;
      }
      source = new EventSource(
        chatService.eventsUrl(id, identity, lastRevision),
      );
      source.addEventListener("sync-ready", (event: MessageEvent) => {
        if (event.lastEventId) lastRevision = event.lastEventId;
        stopFallback();
      });
      source.addEventListener("chat-changed", (event: MessageEvent) => {
        if (event.lastEventId) lastRevision = event.lastEventId;
        stopFallback();
        refresh();
      });
      source.addEventListener("sync-unavailable", startFallback);
      source.addEventListener("access-changed", () => {
        disconnect();
        refresh();
      });
      source.onerror = () => {
        if (source?.readyState === EventSource.CLOSED) {
          source = undefined;
          refresh();
        }
        startFallback();
      };
    };
    connect();
    document.addEventListener("visibilitychange", connect);
    window.addEventListener("online", connect);
    window.addEventListener("offline", connect);
    return () => {
      disconnect();
      document.removeEventListener("visibilitychange", connect);
      window.removeEventListener("online", connect);
      window.removeEventListener("offline", connect);
    };
  }, [client, identity, id, terminalError]);
  return room;
};

export interface PendingChatUserMessage {
  id: string;
  body: string;
  createdAt: string;
  reply?: ChatRoom["messages"][number]["reply"];
}

export interface FailedChatAttempt {
  roomId: string;
  input: SendMessage;
  error: string;
}

export const useChatStream = (
  id: string | undefined,
  onRoomCreated?: (createdRoomId: string) => void,
) => {
  const identity = useChatIdentity();
  const client = useQueryClient();
  const [streaming, setStreaming] = useState(false);
  const [expectingAi, setExpectingAi] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [streamText, setStreamText] = useState("");
  const [pendingUserMessage, setPendingUserMessage] =
    useState<PendingChatUserMessage | null>(null);
  const [failedAttempt, setFailedAttempt] = useState<FailedChatAttempt | null>(
    null,
  );
  const abortRef = useRef<AbortController | null>(null);
  const activeRoomRef = useRef<string | undefined>(id);
  const onRoomCreatedRef = useRef(onRoomCreated);
  onRoomCreatedRef.current = onRoomCreated;

  useEffect(() => {
    activeRoomRef.current = id;
  }, [id]);

  const resetStreamState = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setExpectingAi(false);
    setStatusLabel(null);
    setStreamText("");
    setPendingUserMessage(null);
    setFailedAttempt(null);
  }, []);

  useEffect(() => {
    if (!identity) {
      resetStreamState();
      return;
    }
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [identity, resetStreamState]);

  const runStream = useCallback(
    async (
      targetRoomId: string,
      input: SendMessage,
      replyPreview?: ChatRoom["messages"][number]["reply"],
      options?: { expectingAi?: boolean; isRetry?: boolean },
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      activeRoomRef.current = targetRoomId;

      const willExpectAi =
        options?.expectingAi ??
        Boolean(
          !id ||
            input.createPrivate ||
            input.askAi ||
            replyPreview?.role === "assistant" ||
            /(?:^|[\s(])@ai\b/i.test(input.body),
        );

      if (!options?.isRetry) {
        setFailedAttempt(null);
      }
      setStreaming(true);
      setExpectingAi(willExpectAi);
      setStatusLabel(null);
      setStreamText("");
      setPendingUserMessage({
        id: input.id,
        body: input.body,
        createdAt: new Date().toISOString(),
        reply: replyPreview ?? null,
      });

      let acknowledgedRoomId = targetRoomId;
      let receivedAck = false;
      let streamErrorMessage: string | null = null;

      try {
        const outcome = await chatService.sendStream(
          targetRoomId,
          input,
          {
            onAck: (ack) => {
              receivedAck = true;
              acknowledgedRoomId = ack.conversationId;
              activeRoomRef.current = ack.conversationId;
            },
            onStatus: (label) => {
              if (!controller.signal.aborted) {
                setExpectingAi(true);
                setStatusLabel(label || null);
              }
            },
            onDelta: (text) => {
              if (!controller.signal.aborted) {
                setExpectingAi(true);
                setStatusLabel(null);
                setStreamText((prev) => prev + text);
              }
            },
            onDone: ({ quota }) => {
              if (quota) {
                client.setQueryData(chatKeys.quota(identity), quota);
              }
            },
            onError: ({ message, quota }) => {
              streamErrorMessage = message;
              if (quota) {
                client.setQueryData(chatKeys.quota(identity), quota);
              }
            },
          },
          controller.signal,
        );

        await client.invalidateQueries({ queryKey: chatKeys.all(identity) });

        if (streamErrorMessage) {
          setFailedAttempt({
            roomId: acknowledgedRoomId,
            input: { ...input, createPrivate: false },
            error: streamErrorMessage,
          });
          setStreamText("");
          setStatusLabel(null);
        } else {
          setFailedAttempt(null);
          setPendingUserMessage(null);
          setStreamText("");
          setStatusLabel(null);
          if (!id && (outcome.kind === "stream" || acknowledgedRoomId)) {
            onRoomCreatedRef.current?.(acknowledgedRoomId);
          }
        }
      } catch (error) {
        if (controller.signal.aborted) {
          await client.invalidateQueries({ queryKey: chatKeys.all(identity) });
          setPendingUserMessage(null);
          setStreamText("");
          setStatusLabel(null);
          if (!id && activeRoomRef.current) {
            onRoomCreatedRef.current?.(activeRoomRef.current);
          }
          return;
        }
        if (receivedAck) {
          await client.invalidateQueries({ queryKey: chatKeys.all(identity) });
          setFailedAttempt({
            roomId: acknowledgedRoomId,
            input: { ...input, createPrivate: false },
            error:
              "Koneksi ke Kasin AI terputus sebelum jawaban selesai. Silakan coba lagi.",
          });
          setStreamText("");
          setStatusLabel(null);
          return;
        }
        if (options?.isRetry) {
          setFailedAttempt({
            roomId: targetRoomId,
            input: { ...input, createPrivate: false },
            error:
              error instanceof Error && error.message
                ? error.message
                : "Kasin AI belum berhasil memproses pertanyaan. Silakan coba lagi.",
          });
          setStreamText("");
          setStatusLabel(null);
          throw error;
        }
        setPendingUserMessage(null);
        setStreamText("");
        setStatusLabel(null);
        throw error;
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setStreaming(false);
        setExpectingAi(false);
      }
    },
    [client, id, identity],
  );

  const send = useCallback(
    async (
      input: SendMessage,
      replyPreview?: ChatRoom["messages"][number]["reply"],
      options?: { expectingAi?: boolean },
    ) => {
      const targetRoomId = id ?? createClientUuid();
      const payload: SendMessage = id
        ? input
        : { ...input, createPrivate: true };
      await runStream(targetRoomId, payload, replyPreview, options);
    },
    [id, runStream],
  );

  const stop = useCallback(async () => {
    const targetRoomId = activeRoomRef.current;
    abortRef.current?.abort();
    setStreaming(false);
    setExpectingAi(false);
    setStatusLabel(null);
    if (targetRoomId) {
      await chatService.stop(targetRoomId).catch(() => undefined);
      await client.invalidateQueries({ queryKey: chatKeys.all(identity) });
      if (!id) {
        onRoomCreatedRef.current?.(targetRoomId);
      }
    }
  }, [client, id, identity]);

  const retry = useCallback(async () => {
    if (!failedAttempt || streaming) return;
    await runStream(failedAttempt.roomId, failedAttempt.input, undefined, {
      expectingAi: true,
      isRetry: true,
    });
  }, [failedAttempt, runStream, streaming]);

  return {
    streaming,
    aiPending: streaming && expectingAi,
    statusLabel,
    streamText,
    pendingUserMessage,
    failedAttempt,
    send,
    stop,
    retry,
  };
};

export const useChatActions = (id?: string) => {
  const identity = useChatIdentity();
  const client = useQueryClient();
  const refresh = () =>
    client.invalidateQueries({ queryKey: chatKeys.all(identity) });
  const send = useMutation({
    mutationFn: (input: Parameters<typeof chatService.send>[1]) =>
      id
        ? chatService.send(id, input)
        : chatService.open({
            kind: "private",
            id: input.id,
            firstMessage: input,
          }),
    onSuccess: refresh,
    gcTime: 0,
  });
  const remove = useMutation({
    mutationFn: (messageId?: string) => chatService.remove(id ?? "", messageId),
    onSuccess: (_, messageId) => {
      if (!id || messageId) return refresh();
      client.removeQueries({ queryKey: chatKeys.room(identity, id) });
      return client.invalidateQueries({ queryKey: chatKeys.history(identity) });
    },
    gcTime: 0,
  });
  return { send, remove };
};
