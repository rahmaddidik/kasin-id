"use client";

// #region IMPORT
import { DialogConfirm } from "@/components/organisms/DialogConfirm";
import type { ChatAction, ChatRoom } from "@/schemas/chat.schema";
import { ChatActionEditSheet } from "./ChatActionEditSheet";
import { ChatMessageContextMenu } from "./ChatMessageContextMenu";
// #endregion

// #region INTERFACE
export interface ChatRoomOverlaysProps {
  family: boolean;
  contextMenuItem: {
    message: ChatRoom["messages"][number];
    dayLabel?: string;
    timeLabel?: string;
  } | null;
  deleteRoom: boolean;
  deletingMessage?: ChatRoom["messages"][number];
  removing: boolean;
  actions: ChatAction[];
  confirmDeleteAction?: ChatAction;
  confirmingAction: boolean;
  onCloseContextMenu: () => void;
  onReplyMessage: (message: ChatRoom["messages"][number]) => void;
  onCopyMessage: (message: ChatRoom["messages"][number]) => void;
  onDeleteMessage: (message: ChatRoom["messages"][number]) => void;
  onCloseOverlay: () => void;
  onConfirmDelete: () => void;
  onConfirmDeleteAction: (action: ChatAction) => void;
}
// #endregion

// #region MAIN RENDER
export function ChatRoomOverlays({
  family,
  contextMenuItem,
  deleteRoom,
  deletingMessage,
  removing,
  actions,
  confirmDeleteAction,
  confirmingAction,
  onCloseContextMenu,
  onReplyMessage,
  onCopyMessage,
  onDeleteMessage,
  onCloseOverlay,
  onConfirmDelete,
  onConfirmDeleteAction,
}: ChatRoomOverlaysProps) {
  return (
    <>
      <ChatMessageContextMenu
        message={contextMenuItem?.message ?? null}
        dayLabel={contextMenuItem?.dayLabel}
        timeLabel={contextMenuItem?.timeLabel}
        onClose={onCloseContextMenu}
        onReply={onReplyMessage}
        onCopy={onCopyMessage}
        onDelete={onDeleteMessage}
      />
      <DialogConfirm
        open={Boolean(deleteRoom || deletingMessage)}
        title={deleteRoom ? "Hapus chat pribadi?" : "Hapus pesan?"}
        description={
          deleteRoom
            ? "Seluruh pesan di chat pribadi ini akan dihapus."
            : family
              ? "Pesan ini beserta jawaban AI terkait akan dihapus dari Room Keluarga untuk semua anggota."
              : "Pesan ini beserta jawaban AI terkait akan dihapus dari chat pribadi."
        }
        confirmLabel="Hapus"
        submitting={removing}
        onClose={onCloseOverlay}
        onConfirm={onConfirmDelete}
      />
      <DialogConfirm
        open={Boolean(confirmDeleteAction)}
        title="Hapus transaksi?"
        description={
          confirmDeleteAction
            ? `${confirmDeleteAction.preview.title} · ${confirmDeleteAction.preview.accountName} (${confirmDeleteAction.preview.displayDate}). ${confirmDeleteAction.preview.impactSummary}`
            : ""
        }
        confirmLabel="Hapus transaksi"
        submitting={confirmingAction}
        onClose={onCloseOverlay}
        onConfirm={() => {
          if (confirmDeleteAction) onConfirmDeleteAction(confirmDeleteAction);
        }}
      />
      <ChatActionEditSheet actions={actions} />
    </>
  );
}
// #endregion

// #region STYLES
// #endregion
