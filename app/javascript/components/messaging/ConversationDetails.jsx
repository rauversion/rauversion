import React from "react"
import { Link } from "react-router-dom"
import { Archive, ArrowUpRight, CircleCheck, Info, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import * as styles from "../gallery/styles"
import { messageParts } from "./messages"
import { Portrait, t, title } from "./MessagingUI"

export function RelatedBooking({ thread }) {
  const proposal = thread.messageable_type === "ServiceBookingProposal"
  if (!proposal && thread.messageable_type !== "ServiceBooking") return null

  return (
    <Link className="inline-flex items-center gap-1 font-medium text-primary hover:underline dark:text-ring"
      to={(proposal ? "/service_booking_proposals/" : "/service_bookings/") + thread.messageable_id}>
      {t(proposal ? "proposal" : "booking")} <ArrowUpRight className="size-3.5" />
    </Link>
  )
}

const actions = { active: RotateCcw, archived: Archive, closed: CircleCheck }

export default function ConversationDetails({ thread, messages, userId, canManage, status }) {
  const links = new Set(messages.flatMap(message => messageParts(message.body).filter((_, i) => i % 2)))
  const heading = cn(styles.eyebrow, "mb-3 text-muted-foreground")

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="icon" variant="ghost" className={cn(styles.icon, "bg-muted")} aria-label={t("details")} title={t("details")}>
          <Info />
        </Button>
      </SheetTrigger>
      <SheetContent className="h-dvh w-full space-y-8 overflow-y-auto border-0 px-6 pb-24 pt-10 sm:max-w-md md:px-8">
        <div>
          <SheetTitle className={cn(title, "[overflow-wrap:anywhere]")}>{thread.subject}</SheetTitle>
          <SheetDescription className="mt-3 flex flex-wrap items-center gap-3">
            {t("status." + thread.status)}
            <RelatedBooking thread={thread} />
          </SheetDescription>
        </div>
        <section>
          <h3 className={heading}>{t("participants")} · {thread.participants.length}</h3>
          {thread.participants.map(({ id, user, role }) => (
            <Link key={id} to={"/" + user.username} className="group flex items-center gap-3 py-2">
              <Portrait user={user} className="size-11" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold tracking-tight group-hover:underline">
                  {getUserDisplayName(user)}{user.id === userId && " · " + t("you")}
                </p>
                <p className="truncate text-sm text-muted-foreground">@{user.username} · {t("role." + role)}</p>
              </div>
              <ArrowUpRight className="size-4" />
            </Link>
          ))}
        </section>
        <section>
          <h3 className={heading}>{t("links")}</h3>
          {links.size ? [...links].map(url => (
            <a className="block truncate py-1.5 text-sm underline underline-offset-4" key={url} href={url} target="_blank" rel="noopener noreferrer">{url}</a>
          )) : <p className="text-sm text-muted-foreground">{t("no_links")}</p>}
        </section>
        {canManage && (
          <section>
            <h3 className={heading}>{t("manage")}</h3>
            <p className="mb-3 text-sm text-muted-foreground">{t("manage_help")}</p>
            {Object.entries(actions).map(([value, Icon]) => value !== thread.status && (
              <Button key={value} className="-mx-3 flex h-11 w-full justify-start gap-3 rounded-full" variant="ghost"
                onClick={() => status.mutate(value)} disabled={status.isPending}>
                <Icon />{t("action." + value)}
              </Button>
            ))}
            {status.isError && <p role="alert" className="text-sm text-destructive">{t("status_error")}</p>}
          </section>
        )}
      </SheetContent>
    </Sheet>
  )
}
