import React, { useState } from "react"
import { useOutletContext } from "react-router-dom"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { hint, SettingsHeader, t, useSaveSettings } from "./SettingsUI"

const topics = {
  new_follower: "new_follower",
  reposts: "repost_of_your_post",
  new_posts: "new_post_by_followed_user",
  likes_plays: "like_and_plays_on_your_post",
  comments: "comment_on_your_post",
  suggested: "suggested_content",
  messages: "new_message",
}
const channels = ["email", "app"]
const row = "grid grid-cols-[minmax(0,1fr)_3.6rem_3.6rem] items-center gap-x-2 @lg:grid-cols-[minmax(0,1fr)_6rem_6rem]"

export default function NotificationSettings() {
  const { user, updateUser } = useOutletContext()
  const [pending, setPending] = useState(null)
  const save = useSaveSettings("notifications")

  async function change(key, value) {
    setPending(key)
    updateUser({ [key]: value })
    const saved = await save({ [key]: value }, { quiet: true })
    if (!saved) updateUser({ [key]: user[key] })
    setPending(null)
  }

  return (
    <>
      <SettingsHeader section="notifications" />
      <div className={cn(row, "pb-2 text-center text-sm font-medium tracking-tight")}>
        <span />
        {channels.map(channel => <span key={channel} id={channel}>{t("notifications.form.labels." + channel)}</span>)}
      </div>
      <div className="divide-y border-t" aria-busy={!!pending}>
        {Object.entries(topics).map(([topic, field]) => (
          <div key={topic} className={cn(row, "py-4")}>
            <div>
              <h2 id={topic} className="font-semibold leading-tight tracking-tight">{t("notifications.form.sections." + topic + ".title")}</h2>
              <p className={cn(hint, "mt-1")}>{t("notifications.form.sections." + topic + ".description")}</p>
            </div>
            {channels.map(channel => {
              const key = field + "_" + channel
              return (
                <Switch key={key} aria-labelledby={topic + " " + channel} checked={!!user[key]} className="justify-self-center shadow-none"
                  disabled={!!pending} onCheckedChange={value => change(key, value)} />
              )
            })}
          </div>
        ))}
      </div>
    </>
  )
}
