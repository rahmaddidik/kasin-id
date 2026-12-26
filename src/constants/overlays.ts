export const OVERLAY_PARAM = {
  sheet: "sheet",
  modal: "modal",
  drawer: "drawer",
  mode: "mode",
  id: "id",
  type: "type",
  amount: "amount",
  accountId: "accountId",
} as const;

export const GLOBAL_SHEET = {
  quickInput: "quick-input",
} as const;

export const QUICK_INPUT_MODE = {
  voice: "voice",
  scan: "scan",
  manual: "manual",
} as const;

export const MODAL_NAME = {
  filter: "filter",
  editTransaction: "edit",
  confirmDelete: "confirm-delete",
  deleteChat: "delete-chat",
  deleteChatMessage: "delete-chat-message",
  editChatAction: "edit-chat-action",
  confirmChatAction: "confirm-chat-action",
  exportReport: "export",
  configureBudget: "configure",
  plannerForm: "planner-form",
  plannerDeposit: "planner-deposit",
  plannerUse: "planner-use",
  accountForm: "account-form",
  transferAsset: "transfer",
  debtForm: "debt-form",
  payDebt: "pay-debt",
} as const;
