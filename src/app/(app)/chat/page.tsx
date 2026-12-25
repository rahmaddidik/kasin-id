// #region IMPORT
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ChatSkeleton } from "@/components/organisms/chat/ChatSkeleton";
import { ChatView } from "@/components/organisms/chat/ChatView";
import { PATH } from "@/constants/paths";
import { getAppEntry } from "@/lib/appEntry";
import { chatEnabled } from "@/lib/chatAccess";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export default async function ChatPage() {
  if (!chatEnabled || (await getAppEntry()).kind !== "home")
    redirect(PATH.account);
  return (
    <Suspense fallback={<ChatSkeleton includeChrome />}>
      <ChatView />
    </Suspense>
  );
}
// #endregion

// #region STYLES
// #endregion
