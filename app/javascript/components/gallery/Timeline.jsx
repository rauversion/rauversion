import React from "react"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import * as styles from "./styles"

export default function Timeline({ track, position, duration, onSeek, formatTime, expanded = false }) {
  const peaks = track.peaks || []
  const progress = duration > 0 ? Math.min(position / duration, 1) : 0

  return (
    <div className={cn(styles.mono, "order-last flex w-full min-w-0 items-center gap-3 md:order-none md:w-auto md:flex-1", expanded && "order-none gap-2 md:flex-none")}>
      <span>{formatTime(position)}</span>
      <div className={cn("relative flex min-w-0 flex-1 items-center focus-within:ring-2 focus-within:ring-ring", expanded ? "h-16 lg:h-24" : "h-10")}>
        {peaks.length > 0 ? (
          <svg className={expanded ? "size-full" : "h-6 w-full lg:h-8"} viewBox={"0 0 " + peaks.length * 3 + " 32"} preserveAspectRatio="none" aria-hidden="true">
            {peaks.map((peak, i) => {
              const height = Math.max(2, Math.min(1, peak) * 32)
              return <rect key={i} x={3 * i} y={(32 - height) / 2} width="2" height={height}
                className={i < progress * peaks.length ? "fill-primary dark:fill-ring" : expanded ? "fill-foreground/70" : "fill-foreground/25"} />
            })}
          </svg>
        ) : <div className="h-1 w-full bg-foreground/20"><div className="h-full bg-primary" style={{ width: progress * 100 + "%" }} /></div>}
        <input type="range" min="0" max={duration || 0} step="0.1" value={position}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          aria-label={I18n.t("gallery.seek")} aria-valuetext={formatTime(position) + " / " + formatTime(duration)}
          disabled={!duration || !onSeek} onChange={event => onSeek(event.target.valueAsNumber)} />
      </div>
      <span className="text-muted-foreground">{formatTime(duration)}</span>
    </div>
  )
}
