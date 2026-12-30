import React, { useState } from "react"
import { Link } from "react-router-dom"
import { Archive, CircleCheck, Search, SquarePen, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import * as styles from "../gallery/styles"
import { filterThreads, messageText, otherUsers, threadTime } from "./messages"
import { dateLabel, Failed, Pending, Portrait, t } from "./MessagingUI"

function ConversationItem({ thread, active, userId }) {
  const users = otherUsers(thread, userId)
  const last = thread.last_message
  const unread = thread.unread_messages_count
  const time = threadTime(thread)
  const name = users.map(getUserDisplayName).join(", ") || t("you")
  const Status = thread.status === "archived" ? Archive : CircleCheck
  return (
    <Link to={"/conversations/" + thread.id} aria-current={active ? "page" : undefined}
      className={cn("flex items-center gap-3 rounded-[3px] px-3 py-4 transition-colors hover:bg-muted",
        active && "bg-accent hover:bg-accent")}>
      <div className="relative shrink-0">
        <Portrait user={users[0] || thread.participants[0].user} className="size-[52px]" />
        {users.length > 1 && <Portrait user={users[1]} className="absolute -right-1 -bottom-1 size-7 ring-2 ring-background" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[17px] font-semibold leading-tight tracking-[-.035em]">{name}</p>
          <time dateTime={time} className={cn(styles.mono, "shrink-0 text-muted-foreground", unread > 0 && "text-primary dark:text-ring")}>{dateLabel(time, true)}</time>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <div className="min-w-0 flex-1 text-sm tracking-tight">
            <p className={cn("truncate", unread > 0 && "font-semibold")}>{thread.subject}</p>
            {last && <p className="truncate text-muted-foreground">
              {last.user.id === userId && <span>{t("you")} · </span>}{messageText(last.body)}
            </p>}
          </div>
          {thread.status !== "active" && <Status role="img" aria-label={t("status." + thread.status)} className="size-4 shrink-0 text-muted-foreground" />}
          {unread > 0 && <span aria-label={t("unread_count", { count: unread })}
            className="min-w-5 rounded-full bg-primary px-1 text-center text-xs font-semibold leading-5 text-primary-foreground">{unread}</span>}
        </div>
      </div>
    </Link>
  )
}

export default function ConversationList({ threads, userId, selectedId, loading, retry }) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const results = filterThreads(threads, query, filter, userId)
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className={cn("text-[clamp(2.5rem,4vw,3.5rem)]", styles.detailTitle)}>{t("title")}</h1>
        <Button asChild size="icon" className={cn(styles.icon, "size-11 shadow-none")}>
          <Link to="/conversations/new" title={t("new_message")} aria-label={t("new_message")}><SquarePen /></Link>
        </Button>
      </div>
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-foreground/35 focus-within:border-primary dark:focus-within:border-ring">
        <Search className="size-[18px] text-muted-foreground" />
        <Input type="search" aria-label={t("search")} placeholder={t("search")} value={query} autoComplete="off"
          onChange={event => setQuery(event.target.value)}
          className="min-w-0 flex-1 border-0 px-0 tracking-tight shadow-none focus-visible:ring-0 md:text-base [&::-webkit-search-cancel-button]:hidden" />
        {query && <Button size="icon" variant="ghost" className="rounded-full" aria-label={t("clear")} onClick={() => setQuery("")}><X /></Button>}
      </div>
      <div className="my-4 flex shrink-0 flex-wrap items-center justify-between gap-y-1" role="group" aria-label={t("filter")}>
        {["all", "unread", "archived", "closed"].map(value => (
          <Button key={value} variant="ghost" aria-pressed={filter === value} onClick={() => setFilter(value)}
            className="h-8 rounded-full px-2 text-[13px] tracking-tight aria-pressed:bg-foreground aria-pressed:text-background xl:px-3 xl:text-sm">
            {t("filter_" + value)}
          </Button>
        ))}
      </div>
      <nav className="-mx-3 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain" aria-label={t("title")}>
        {loading ? <Pending /> : retry ? <Failed retry={retry} /> : results.length ? results.map(thread => (
          <ConversationItem key={thread.id} thread={thread} userId={userId} active={thread.id === selectedId} />
        )) : (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground" role="status">
            {threads.length ? t("no_results") : t("no_conversations")}
            {!!threads.length && <Button variant="link" className="mx-auto block dark:text-ring" onClick={() => { setQuery(""); setFilter("all") }}>{t("clear_filters")}</Button>}
          </div>
        )}
      </nav>
    </>
  )
}
