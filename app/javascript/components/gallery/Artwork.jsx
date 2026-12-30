import React, { memo, useId, useState } from "react"
import { cn } from "@/lib/utils"

// Keep a missing sleeve recognizable across the catalogue, queue and player.
const palettes = [
  ["#beeb55", "#172329", "#edffb0"],
  ["#553ddf", "#180847", "#ffab7f"],
  ["#ffb810", "#211112", "#ff4f16"],
  ["#181818", "#f6f4e6", "#646462"],
  ["#ff4714", "#1d100e", "#ffeab6"],
  ["#003be9", "#080735", "#8affff"],
  ["#ffa9d9", "#24051e", "#ff2c74"],
  ["#f4ece0", "#22201a", "#e24500"],
]

function Sleeve({ id }) {
  const gradient = useId()
  const seed = Number(id) || 0
  const [paper, ink, accent] = palettes[seed % palettes.length]
  const fill = "url(#" + gradient + ")"
  const variant = seed % 4
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className="size-full!" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={gradient} x1="0" y1="1" x2="0.9" y2="0">
          <stop stopColor={ink} />
          <stop offset=".46" stopColor={paper} />
          <stop offset="1" stopColor={accent} />
        </linearGradient>
      </defs>
      <rect x="-100" y="-100" width="200" height="200" fill={paper} />
      {variant === 0 && (
        <g transform="rotate(-32)" fill={ink}>
          {Array.from({ length: 12 }, (_, i) =>
            <ellipse key={i} cy={i * 13 - 71.5} rx={Math.sqrt(1 - ((i - 5.5) / 6) ** 2) * 93} ry={3 + i * 0.5} />
          )}
        </g>
      )}
      {variant === 1 && (
        <g transform="rotate(35)" fill={fill} stroke={ink} strokeWidth=".45">
          {Array.from({ length: 38 }, (_, i) =>
            <ellipse key={i} cx={42 * Math.sin(i / 8)} cy={i * 4 - 74} rx="67" ry="27" />
          )}
        </g>
      )}
      {variant === 2 && (
        <g transform="rotate(-15)" fill={fill} stroke={ink} strokeWidth="1">
          {Array.from({ length: 14 }, (_, i) =>
            <ellipse key={i} cy="-46" rx="17" ry="49" transform={"rotate(" + i * 360 / 14 + ")"} />
          )}
          <circle r="14" fill={ink} />
        </g>
      )}
      {variant === 3 && (
        <g fill="none" stroke={ink} strokeWidth="1.6" transform="rotate(30)">
          {Array.from({ length: 48 }, (_, i) =>
            <ellipse key={i} rx="102" ry="38" transform={"rotate(" + i * 3.75 + ")"} />
          )}
        </g>
      )}
    </svg>
  )
}

export default memo(function Artwork({ item, eager = false, small = false, className }) {
  const urls = item.cover_url || item.avatar_url
  const src = item.artwork_url || (small ? urls?.small : urls?.large) || urls?.medium
  const [failed, setFailed] = useState(null)
  const classes = cn("block aspect-square w-full rounded-[3px] bg-muted object-cover", className)
  if (item.has_cover === false || !src || src === failed || src.includes("/images/default-sq")) {
    return <span className={cn(classes, "overflow-hidden")}><Sleeve id={item.id} /></span>
  }
  return <img className={classes} loading={eager ? "eager" : "lazy"} src={src} onError={() => setFailed(src)} alt="" />
})
