import React from "react"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import * as styles from "../gallery/styles"
import { messageParts } from "./messages"
import { clock, Portrait, t } from "./MessagingUI"

export default function Message({ message, currentUserId, sender = message.user, grouped }) {
  const own = sender.id === currentUserId
  const name = getUserDisplayName(sender)
  const text = messageParts(message.body).map((part, i) => i % 2 ? (
    <a key={i} className="underline underline-offset-2" href={part} target="_blank" rel="noopener noreferrer">{part}</a>
  ) : part)
  const time = <time className={cn(styles.mono, "ml-3 inline-block")} dateTime={message.created_at}>{clock(message.created_at)}</time>

  if (message.message_type === "system") {
    return <p className="mx-auto my-5 max-w-prose whitespace-pre-wrap text-center text-sm text-muted-foreground [overflow-wrap:anywhere]">
      {text}{time}
    </p>
  }

  return (
    <div className={cn("flex items-start gap-2.5", grouped ? "mt-1" : "mt-5", own && "justify-end")}>
      {!own && (grouped ? <div className="w-8 shrink-0" /> : (
        <Link to={"/" + sender.username} aria-label={name}><Portrait user={sender} className="size-8" /></Link>
      ))}
      <div className="min-w-0 max-w-[85%] md:max-w-[78%] xl:max-w-[65%]">
        <span className={cn("mb-1 block text-sm font-semibold tracking-tight", (own || grouped) && "sr-only")}>
          {own ? t("you") : name}
        </span>
        <p className={cn("flow-root w-fit whitespace-pre-wrap rounded-[20px] px-4 py-2.5 text-[15px] leading-relaxed [overflow-wrap:anywhere]",
          own ? "rounded-br-[5px] bg-primary text-primary-foreground" : "rounded-tl-[5px] bg-muted")}>
          {text}<span className={cn("float-right", own ? "opacity-90" : "text-muted-foreground")}>{time}</span>
        </p>
      </div>
    </div>
  )
}
