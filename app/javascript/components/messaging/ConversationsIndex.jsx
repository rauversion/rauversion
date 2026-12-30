import React, { useEffect } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import useAudioStore from "@/stores/audioStore"
import useAuthStore from "@/stores/authStore"
import Artwork from "../gallery/Artwork"
import * as styles from "../gallery/styles"
import ConversationList from "./ConversationList"
import Conversation from "./Conversation"
import NewConversation from "./NewConversation"
import { Back, detailColumn, Failed, Pending, t, title } from "./MessagingUI"
import { useInbox } from "./useConversations"

export function MessagesFrame({ children }) {
  const player = useAudioStore(state => !!state.currentTrackId)
  return (
    <div className={cn("flex h-dvh flex-col bg-background text-foreground",
      (player || !window.ENV.TENANT_CENTRAL) && "pb-[calc(6rem+env(safe-area-inset-bottom))]")}>
      {children}
    </div>
  )
}

function Welcome({ empty = false }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex min-h-full flex-col items-center justify-center gap-4 py-8 text-center">
        <div aria-hidden className="relative mb-4 aspect-[1.65] w-[min(62%,38svh,21rem)]">
          <Artwork item={{ id: 5 }} className="absolute left-[6%] top-[2%] w-[51%] -rotate-12 rounded-none shadow-md" />
          <div className="gallery-vinyl absolute right-[17%] top-[8%] w-[49%] rotate-[9deg]">
            <Artwork item={{ id: 6 }} className="relative rounded-none shadow-lg" />
          </div>
        </div>
        <h2 className={cn(title, "max-w-[16ch] text-balance")}>{t(empty ? "no_conversations" : "choose")}</h2>
        <Button asChild className={cn(styles.pill, "mt-2")}>
          <Link to="/conversations/new">{t("new_message")} <ArrowUpRight /></Link>
        </Button>
      </div>
    </div>
  )
}

export default function ConversationsIndex({ composing = false }) {
  const { conversationId } = useParams()
  const userId = useAuthStore(state => state.currentUser?.id)
  const inbox = useInbox(userId)
  const threads = inbox.data || []
  const selected = threads.find(item => String(item.id) === conversationId)
  const detail = composing || !!conversationId
  const retry = !inbox.data && inbox.isError ? () => inbox.refetch() : null
  const frame = cn(styles.frame, "flex min-h-0 flex-1 gap-[3%] py-4 md:py-7 lg:py-9")
  const pageTitle = composing ? t("new_message") : selected?.subject || t("title")
  useEffect(() => {
    const previous = document.title
    document.title = [pageTitle, window.ENV.APP_NAME].filter(Boolean).join(" | ")
    return () => { document.title = previous }
  }, [pageTitle])

  if (!detail && inbox.data?.length === 0) {
    return (
      <main className={cn(frame, "flex-col")}>
        <h1 className={cn(styles.detailTitle, "text-[clamp(2.5rem,4vw,3.5rem)]")}>{t("title")}</h1>
        <Welcome empty />
      </main>
    )
  }

  return (
    <main className={frame}>
      <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col md:w-[clamp(18.25rem,31%,26rem)] md:flex-none", detail && "hidden md:flex")}>
        <ConversationList threads={threads} selectedId={selected?.id} userId={userId}
          loading={inbox.isPending} retry={retry} />
      </div>
      {composing ? <NewConversation userId={userId} /> : selected ? (
        <Conversation key={selected.id} thread={selected} userId={userId} />
      ) : (
        <section className={cn(detailColumn, !detail && "hidden md:flex")}>
          {conversationId && <Back />}
          {conversationId && inbox.isPending && <Pending />}
          {conversationId && retry && <Failed retry={retry} />}
          {inbox.data && (conversationId ? (
            <div className="m-auto text-center" role="alert">
              <h2 className={title}>{t("unavailable")}</h2>
              <Button variant="link" asChild><Link to="/conversations">{t("back")}</Link></Button>
            </div>
          ) : <Welcome />)}
        </section>
      )}
    </main>
  )
}
