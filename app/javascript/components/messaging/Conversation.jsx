import React, { useRef, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Link } from "react-router-dom"
import { ArrowDown, ArrowUp, Loader2, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import * as styles from "../gallery/styles"
import ConversationDetails, { RelatedBooking } from "./ConversationDetails"
import Message from "./Message"
import { Back, dateLabel, detailColumn, Failed, Pending, Portrait, t, title } from "./MessagingUI"
import { otherUsers } from "./messages"
import { useThread } from "./useConversations"

function Reply({ send, onSent }) {
  const [body, setBody] = useState("")
  const field = useRef(null)
  const reply = useMutation({
    mutationFn: send,
    onSuccess() {
      setBody("")
      onSent()
      field.current?.focus({ preventScroll: true })
    },
  })

  function submit(event) {
    event.preventDefault()
    if (body.trim() && !reply.isPending) reply.mutate(body.trim())
  }

  function handleKey(event) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
      submit(event)
    }
  }

  return (
    <form className="shrink-0 pt-3" onSubmit={submit}>
      {reply.isError && <p role="alert" className="mb-2 text-sm text-destructive">{t("send_error")}</p>}
      <div className="flex items-end gap-2 rounded-[28px] bg-muted p-2 pl-5 focus-within:ring-1 focus-within:ring-ring">
        <Textarea ref={field} value={body} onChange={event => setBody(event.target.value)} onKeyDown={handleKey}
          rows={1} readOnly={reply.isPending} placeholder={t("reply")} aria-label={t("reply")}
          className="field-sizing-content max-h-36 min-h-10 min-w-0 flex-1 resize-none border-0 px-0 shadow-none focus-visible:ring-0 md:text-base" />
        <Button type="submit" disabled={!body.trim() || reply.isPending} size="icon" aria-label={t("send")}
          className={cn(styles.icon, "shadow-none disabled:bg-foreground disabled:text-background disabled:opacity-40")}>
          {reply.isPending ? <Loader2 className="animate-spin" /> : <ArrowUp />}
        </Button>
      </div>
    </form>
  )
}

export default function Conversation({ thread, userId }) {
  const { history, messages, send, setStatus } = useThread(thread, userId)
  const status = useMutation({ mutationFn: setStatus })
  const scroll = useRef(null)
  const [showLatest, setShowLatest] = useState(false)
  const users = otherUsers(thread, userId)
  const person = users[0] || thread.participants[0].user
  const names = users.map(getUserDisplayName).join(", ") || t("you")
  const participants = new Map(thread.participants.map(p => [p.user.id, p]))
  const canManage = participants.get(userId)?.role === "owner"
  const toBottom = () => scroll.current?.scrollTo({ top: 0 })

  return (
    <section className={detailColumn} aria-label={thread.subject}>
      <header className="flex shrink-0 items-center gap-3 pb-4 md:gap-4">
        <Back />
        <Link to={"/" + person.username} aria-label={getUserDisplayName(person)} className="shrink-0">
          <Portrait user={person} className="size-11 md:size-14" />
        </Link>
        <div className="min-w-0 flex-1">
          <h2 className={cn(title, "line-clamp-2 py-0.5 text-2xl [overflow-wrap:anywhere] leading-[1.06] md:text-3xl md:leading-[1.06] lg:text-4xl lg:leading-[1.06]")}>{thread.subject}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 text-sm tracking-tight text-muted-foreground">
            <span className="truncate">{names}</span>
            <RelatedBooking thread={thread} />
          </div>
        </div>
        <ConversationDetails {...{ thread, messages, userId, canManage, status }} />
      </header>

      <div className="relative min-h-0 flex-1">
        {/* Bottom origin keeps the latest message visible and older pages above the current view. */}
        <div ref={scroll} role="log" aria-label={t("title")} onScroll={event => setShowLatest(event.currentTarget.scrollTop < -180)}
          className="flex h-full flex-col-reverse overflow-y-auto overscroll-contain">
          <div className={cn("shrink-0 py-3", !messages.length && "my-auto")}>
            {history.isPending ? <Pending /> : history.isError && !messages.length ? <Failed retry={() => history.refetch()} /> :
              !messages.length ? <p className={styles.notice}>{t("no_messages")}</p> : (
                <>
                  {history.hasNextPage && (
                    <Button type="button" variant="secondary" className="mx-auto mb-5 flex rounded-full shadow-none"
                      onClick={() => history.fetchNextPage()} disabled={history.isFetching}>
                      {history.isFetchingNextPage && <Loader2 className="animate-spin" />}
                      {t(history.isFetchNextPageError ? "retry" : "older")}
                    </Button>
                  )}
                  {messages.map((message, i) => {
                    const previous = messages[i - 1]
                    const date = new Date(message.created_at)
                    const newDay = !previous || new Date(previous.created_at).toDateString() !== date.toDateString()
                    const grouped = !newDay && previous.message_type === "text" && message.user.id === previous.user.id &&
                      date - new Date(previous.created_at) < 300000
                    return (
                      <React.Fragment key={message.id}>
                        {newDay && <p className={cn(styles.eyebrow, "my-5 justify-center text-muted-foreground")}>{dateLabel(message.created_at)}</p>}
                        <Message message={message} sender={participants.get(message.user.id)?.user}
                          currentUserId={userId} grouped={grouped} />
                      </React.Fragment>
                    )
                  })}
                </>
              )}
          </div>
        </div>
        {showLatest && <Button className={cn(styles.icon, "absolute bottom-1 left-1/2 -translate-x-1/2 shadow-md")}
          size="icon" onClick={toBottom} aria-label={t("latest")}><ArrowDown /></Button>}
      </div>

      {thread.status === "active" ? <Reply send={send} onSent={toBottom} /> : (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 pt-3">
          <p role="status" className="text-sm text-muted-foreground">{t("readonly." + thread.status)}</p>
          {canManage && <Button className={styles.pill} onClick={() => status.mutate("active")} disabled={status.isPending}>
            <RotateCcw />{t("action.active")}
          </Button>}
          {status.isError && <p role="alert" className="text-sm text-destructive">{t("status_error")}</p>}
        </div>
      )}
    </section>
  )
}
