import React from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { getUserDisplayName } from "@/utils/userDisplayName"
import Artwork from "./Artwork"
import * as styles from "./styles"

export const describeArtist = artist => ["/" + artist.username, getUserDisplayName(artist), artist.city]
export const describePlaylist = list => [list.url, list.title, getUserDisplayName(list.user)]

export default function Shelf({ title, href, items, describe, landscape }) {
  if (!items?.length) return null

  return (
    <section className={cn(styles.frame, "border-b py-9 md:py-14")}>
      <header>
        <h2 className="mb-6 text-3xl font-semibold tracking-[-.05em] md:text-5xl">{href ? (
          <Link className="inline-flex items-center gap-3 hover:text-primary" to={href}>{title} <ArrowUpRight /></Link>
        ) : title}</h2>
      </header>
      <div className={cn(styles.grid, items.length === 3 && "sm:grid-cols-3")}>
        {items.map(item => {
          const [url, name, description] = describe(item)
          return (
            <Link key={item.id} to={url} className="group min-w-0">
              <Artwork item={item} className={cn("mb-3", landscape && "aspect-[4/3]")} />
              <span className={cn(styles.title, "group-hover:underline")} title={name}>{name}</span>
              <span className={styles.artist}>{description}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
