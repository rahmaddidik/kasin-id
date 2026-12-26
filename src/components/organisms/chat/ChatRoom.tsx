"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { PageHeader } from "@/components/molecules/PageHeader";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { PATH } from "@/constants/paths";
import {
  useChatActions,
  useChatQuota,
  useChatRoom,
  useChatStream,
  useOpenChat,
} from "@/hooks/queries/useChat";
import { useChatDraftActionHandlers } from "@/hooks/queries/useChatDraftActions";
import { useChatGestures } from "@/hooks/useChatGestures";
import { useChatJumpToMessage } from "@/hooks/useChatJumpToMessage";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import type { ChatRoom as ChatRoomData } from "@/schemas/chat.schema";
import { sizeTokens } from "@/theme";
import { groupChatMessages } from "@/utils/chatGrouping";
import { createClientUuid } from "@/utils/clientUuid";
import { copyTextToClipboard } from "@/utils/clipboard";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { ChatComposer } from "./ChatComposer";
import { ChatMessageList } from "./ChatMessageList";
import { ChatQuotaBanner } from "./ChatQuotaBanner";
import { ChatRoomContextBar } from "./ChatRoomContextBar";
import { ChatRoomOverlays } from "./ChatRoomOverlays";
import { ChatRoomSkeleton } from "./ChatRoomSkeleton";

// #endregion

// #region INTERFACE
interface ChatRoomProps {
  id?: string;
  householdName?: string;
  memberCount?: number;
  masked: boolean;
}
// #endregion

// #region MAIN RENDER
export function ChatRoom({
  id,
  masked,
  householdName,
  memberCount,
}: ChatRoomProps) {
  const router = useRouter();
  const { showSnackbar } = useSnackbar();
  const overlay = useOverlayRoute();
  const [deletedRoom, setDeletedRoom] = useState(false);
  const room = useChatRoom(deletedRoom ? undefined : id);
  const quotaQuery = useChatQuota();
  const openChat = useOpenChat();
  const { remove } = useChatActions(id);
  const draftHandlers = useChatDraftActionHandlers();
  const handleRoomCreated = useCallback(
    (createdRoomId: string) => {
      router.replace(`${PATH.chat}?room=${createdRoomId}`);
    },
    [router],
  );
  const stream = useChatStream(id, handleRoomCreated);
  const [replyId, setReplyId] = useState<string>();
  const [contextMenuId, setContextMenuId] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const [listEl, setListEl] = useState<HTMLDivElement | null>(null);
  const setListRef = useCallback((node: HTMLDivElement | null) => {
    list.current = node;
    setListEl(node);
  }, []);
  const scrollState = useRef({ atEnd: true, height: 0, loadingOlder: false });
  const cleanupRedirectRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanupRedirectRef.current?.(), []);
  const data = room.data?.pages[0];
  const family = data?.kind === "family";
  const roomTitle = family ? "Room Keluarga" : "Chat Pribadi";
  const hidden = masked || room.data?.pages.some((page) => page.privacyMasked);
  const messages = useMemo(
    () =>
      room.data?.pages
        .slice()
        .reverse()
        .flatMap((page) => page.messages) ?? [],
    [room.data],
  );

  const hasPendingInList = Boolean(
    stream.pendingUserMessage &&
      !messages.some((msg) => msg.id === stream.pendingUserMessage?.id),
  );

  const displayMessages = useMemo(() => {
    if (!hasPendingInList || !stream.pendingUserMessage) {
      return messages;
    }
    const pendingItem: ChatRoomData["messages"][number] = {
      id: stream.pendingUserMessage.id,
      sequence: String(messages.length + 1),
      role: "user",
      author: "Kamu",
      mine: true,
      body: stream.pendingUserMessage.body,
      createdAt: stream.pendingUserMessage.createdAt,
      reply: stream.pendingUserMessage.reply ?? null,
    };
    return [...messages, pendingItem];
  }, [hasPendingInList, messages, stream.pendingUserMessage]);

  const dayGroups = useMemo(
    () =>
      groupChatMessages(
        displayMessages,
        hasPendingInList ? stream.pendingUserMessage?.id : undefined,
      ),
    [displayMessages, hasPendingInList, stream.pendingUserMessage?.id],
  );

  const reply = messages.find((message) => message.id === replyId);
  const quota = quotaQuery.data;
  const aiDisabled = Boolean(
    quota &&
      (!quota.aiAvailable ||
        quota.userRemaining === 0 ||
        quota.householdRemaining === 0),
  );
  const quotaLabel = quota
    ? !quota.aiAvailable
      ? "AI belum aktif"
      : quota.userRemaining === 0 || quota.householdRemaining === 0
        ? "Kuota AI habis"
        : `${quota.userRemaining} dari ${quota.userLimit} pesan AI`
    : "Memuat kuota…";
  const modal = overlay.searchParams.get(OVERLAY_PARAM.modal);
  const deleteRoom =
    modal === MODAL_NAME.deleteChat && data?.kind === "private";
  const deleting =
    modal === MODAL_NAME.deleteChatMessage
      ? messages.find(
          (message) =>
            message.mine &&
            message.id === overlay.searchParams.get(OVERLAY_PARAM.id),
        )
      : undefined;
  const actions = data?.actions ?? [];
  const confirmDeleteAction =
    modal === MODAL_NAME.confirmChatAction
      ? actions.find(
          (item) =>
            item.id === overlay.searchParams.get(OVERLAY_PARAM.id) &&
            item.status === "pending" &&
            item.actionType === "transaction.delete",
        )
      : undefined;

  const contextMenuItem = useMemo(() => {
    if (!contextMenuId) return null;
    for (const group of dayGroups) {
      const found = group.items.find(
        (item) => item.message.id === contextMenuId && !item.isPending,
      );
      if (found)
        return {
          message: found.message,
          dayLabel: group.label,
          timeLabel: found.timeLabel,
        };
    }
    return null;
  }, [contextMenuId, dayGroups]);

  const { pressingMessageId, handleBubbleContextMenu } = useChatGestures({
    listEl,
    disabled: Boolean(contextMenuId || deleteRoom || deleting),
    onReply: useCallback(
      (msgId: string) => {
        if (messages.some((msg) => msg.id === msgId)) {
          setReplyId(msgId);
        }
      },
      [messages],
    ),
    onLongPress: useCallback(
      (msgId: string) => {
        if (messages.some((msg) => msg.id === msgId)) {
          setContextMenuId(msgId);
        }
      },
      [messages],
    ),
  });

  const { highlightedMessageId, jumpToMessage } = useChatJumpToMessage({
    listRef: list,
    messages,
    hasNextPage: room.hasNextPage,
    fetchNextPage: () => room.fetchNextPage({ cancelRefetch: false }),
    onBeforeJump: () => {
      scrollState.current.atEnd = false;
    },
    onNotFound: () => showSnackbar("Pesan asli sudah tidak tersedia.", "info"),
  });

  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const position = scrollState.current;
    if (position.loadingOlder && !room.isFetchingNextPage) {
      el.scrollTop += el.scrollHeight - position.height;
      position.loadingOlder = false;
    } else if (!position.loadingOlder && position.atEnd) {
      el.scrollTop = el.scrollHeight;
    }
    position.height = el.scrollHeight;
  });

  const confirmDelete = () => {
    if (!deleteRoom && !deleting) return;
    remove.mutate(deleting?.id, {
      onSuccess: () => {
        if (!deleteRoom) {
          overlay.close();
          return;
        }
        setDeletedRoom(true);
        const target = `${PATH.chat}?view=history`;
        const navigation = (
          window as Window & { navigation?: { canGoBack: boolean } }
        ).navigation;
        const canGoBack = navigation?.canGoBack ?? window.history.length > 1;
        if (!canGoBack) {
          router.replace(target);
          return;
        }
        cleanupRedirectRef.current?.();
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          cleanupRedirectRef.current?.();
          cleanupRedirectRef.current = null;
          router.replace(target);
        };
        const timer = window.setTimeout(finish, 150);
        window.addEventListener("popstate", finish, { once: true });
        cleanupRedirectRef.current = () => {
          window.clearTimeout(timer);
          window.removeEventListener("popstate", finish);
        };
        overlay.close();
      },
      onError: () => showSnackbar("Belum bisa menghapus. Coba lagi.", "error"),
    });
  };

  const openFamilyRoom = () =>
    openChat.mutate(
      { kind: "family" },
      {
        onSuccess: (familyId) => router.push(`${PATH.chat}?room=${familyId}`),
        onError: () =>
          showSnackbar("Room Keluarga belum bisa dibuka.", "error"),
      },
    );

  const showError = (error: unknown, fallback: string) =>
    showSnackbar(
      error instanceof Error && error.message ? error.message : fallback,
      "error",
    );

  const sendMessageFromRoom = (body: string, askAi?: boolean) => {
    if (stream.streaming || aiDisabled) return;
    scrollState.current.atEnd = true;
    void stream
      .send({ id: createClientUuid(), body, askAi }, undefined, {
        expectingAi: true,
      })
      .catch((error) => showError(error, "Pesan belum terkirim. Coba lagi."));
  };

  const handleCopyMessage = async (
    message: ChatRoomData["messages"][number],
  ) => {
    try {
      await copyTextToClipboard(message.body);
      showSnackbar("Pesan disalin", "success");
    } catch {
      showSnackbar("Gagal menyalin pesan", "error");
    }
  };

  const showFullQuotaView =
    !id &&
    !family &&
    messages.length === 0 &&
    quota &&
    aiDisabled &&
    !stream.streaming;

  return (
    <Box sx={styles.root}>
      <PageHeader
        title={data || !id ? roomTitle : "Tanya AI"}
        showBack
        backFallback={PATH.chat}
      />
      <ChatRoomContextBar
        family={family}
        householdName={householdName}
        quotaLabel={quotaLabel}
        canDeletePrivate={data?.kind === "private"}
        onDeletePrivate={() => overlay.open({ modal: MODAL_NAME.deleteChat })}
      />
      {id && room.isPending ? (
        <LoadingContentGate
          isLoading
          label="Memuat percakapan"
          skeleton={<ChatRoomSkeleton />}
        >
          <ChatRoomSkeleton />
        </LoadingContentGate>
      ) : room.isError ? (
        <Alert
          severity="error"
          action={<Button onClick={() => room.refetch()}>Coba lagi</Button>}
        >
          Percakapan tidak tersedia atau akses sudah berubah.
        </Alert>
      ) : hidden ? (
        <Alert
          severity="info"
          action={
            <Button component={Link} href={PATH.account}>
              Atur
            </Button>
          }
        >
          Mode privasi aktif. Tampilkan nominal di pengaturan akun untuk membaca
          dan mengirim pesan.
        </Alert>
      ) : showFullQuotaView && quota ? (
        <ChatQuotaBanner
          quota={quota}
          family={false}
          fullView
          onOpenFamilyRoom={openFamilyRoom}
        />
      ) : (
        (data || !id) && (
          <>
            {quota && aiDisabled && (
              <ChatQuotaBanner quota={quota} family={family} />
            )}
            <ChatMessageList
              listRef={setListRef}
              dayGroups={dayGroups}
              family={family}
              memberCount={memberCount}
              hasNextPage={room.hasNextPage}
              isFetchingNextPage={room.isFetchingNextPage}
              hasPendingInList={hasPendingInList}
              pressingMessageId={pressingMessageId}
              highlightedMessageId={highlightedMessageId}
              aiPending={stream.aiPending}
              statusLabel={stream.statusLabel}
              streamText={stream.streamText}
              failedError={
                stream.streaming ? null : stream.failedAttempt?.error
              }
              actions={actions}
              busyActionId={draftHandlers.busyActionId}
              onQuickReply={(qr) =>
                sendMessageFromRoom(qr.prompt, family ? true : undefined)
              }
              onConfirmAction={draftHandlers.handleConfirmAction}
              onEditAction={draftHandlers.handleEditAction}
              onCancelAction={draftHandlers.handleCancelAction}
              onScroll={(event) => {
                const el = event.currentTarget;
                scrollState.current.atEnd =
                  el.scrollHeight - el.scrollTop - el.clientHeight <=
                  sizeTokens.touchTargetMin;
              }}
              onFetchOlder={() => {
                scrollState.current.loadingOlder = true;
                void room.fetchNextPage({ cancelRefetch: false });
              }}
              onReplyQuoteClick={(targetId) => void jumpToMessage(targetId)}
              onBubbleContextMenu={handleBubbleContextMenu}
              onStopStream={() => void stream.stop()}
              onRetryStream={() =>
                void stream
                  .retry()
                  .catch((error) =>
                    showError(
                      error,
                      "Kasin AI belum berhasil memproses pertanyaan. Silakan coba lagi.",
                    ),
                  )
              }
              onSendStarter={(prompt) => sendMessageFromRoom(prompt)}
            />
            <Divider sx={styles.divider} />
            <ChatComposer
              family={family}
              reply={reply}
              onCancelReply={() => setReplyId(undefined)}
              sending={stream.streaming}
              aiDisabled={aiDisabled}
              onStop={() => void stream.stop()}
              onSend={(input) => {
                scrollState.current.atEnd = true;
                const replyPreview = reply
                  ? {
                      id: reply.id,
                      author: reply.author,
                      body: reply.body.slice(0, 120),
                      role: reply.role,
                    }
                  : null;
                const expectingAi =
                  !family ||
                  Boolean(
                    input.askAi ||
                      reply?.role === "assistant" ||
                      /(?:^|[\s(])@ai\b/i.test(input.body),
                  );
                return stream.send(input, replyPreview, { expectingAi });
              }}
            />
          </>
        )
      )}
      <ChatRoomOverlays
        family={family}
        contextMenuItem={contextMenuItem}
        deleteRoom={deleteRoom}
        deletingMessage={deleting}
        removing={remove.isPending}
        actions={actions}
        confirmDeleteAction={confirmDeleteAction}
        confirmingAction={draftHandlers.confirmingAction}
        onCloseContextMenu={() => setContextMenuId(null)}
        onReplyMessage={(msg) => setReplyId(msg.id)}
        onCopyMessage={(msg) => void handleCopyMessage(msg)}
        onDeleteMessage={(msg) =>
          overlay.open({ modal: MODAL_NAME.deleteChatMessage, id: msg.id })
        }
        onCloseOverlay={overlay.close}
        onConfirmDelete={confirmDelete}
        onConfirmDeleteAction={(action) =>
          draftHandlers.runConfirmAction(action, true)
        }
      />
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    flex: 1,
    display: "flex",
    minHeight: 0,
    flexDirection: "column",
    gap: 2,
  },
  divider: { mx: -4 },
});
// #endregion
