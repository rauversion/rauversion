import React from "react"
import { ArrowRight, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import * as styles from "../../gallery/styles"
import { t } from "./shared"

const categories = ["music", "dj_set", "podcast"]

// Three screen-printed sleeves. Keep the motifs large even in the compact mobile list.
export function CategoryArt({ category, className }) {
  return (
    <svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
      className={cn("size-full", className)}>
      {category === "music" ? (
        <>
          <rect width="360" height="200" fill="#075aff" />
          <g fill="none" stroke="#cdffff" strokeWidth="2.5" transform="rotate(-23 180 100)">
            {Array.from({ length: 40 }, (_, i) =>
              <ellipse key={i} cx={39 + i * 7.2} cy={100 + 24 * Math.sin(i / 5)}
                rx="38" ry={82 + 40 * Math.cos(i / 6.2)} transform={"rotate(" + (i - 20) * 1.4 + " " + (39 + i * 7.2) + " 100)"} />
            )}
          </g>
        </>
      ) : category === "dj_set" ? (
        <>
          <rect width="360" height="200" fill="#ff5624" />
          <g transform="rotate(-30 180 100)">
            <circle cx="132" cy="100" r="129" fill="#151515" />
            {Array.from({ length: 22 }, (_, i) =>
              <circle key={i} cx="132" cy="100" r={49 + i * 3.6} fill="none" stroke="#ff5624" strokeWidth=".85" />
            )}
            <circle cx="132" cy="100" r="40" fill="#ffbe42" />
            <circle cx="132" cy="100" r="5" fill="#151515" />
            <path d="M215 -10 V139 L181 168" fill="none" stroke="#ffe8bc" strokeWidth="7" />
            <path d="M192 158 L167 179" stroke="#ffe8bc" strokeWidth="14" />
          </g>
        </>
      ) : (
        <>
          <rect width="360" height="200" fill="#c1f560" />
          <g transform="rotate(16 180 100)" fill="#141711">
            {Array.from({ length: 35 }, (_, i) => {
              const height = 20 + (1 + Math.cos((i - 17) * .61)) * (105 - Math.abs(i - 17) * 4)
              return <rect key={i} x={-11 + i * 11} y={100 - height / 2} width="8" height={height} rx="4" />
            })}
            <ellipse cx="180" cy="100" rx="47" ry="75" fill="#ffadd9" />
            <ellipse cx="180" cy="100" rx="23" ry="47" />
            <g stroke="#141711" strokeWidth="6" fill="none">
              <path d="M145 113 a35 46 0 0 0 70 0 M180 159 V185" />
            </g>
          </g>
        </>
      )}
    </svg>
  )
}

export default function CategoryStep({ category, onSelect, accepted, onAccept, onContinue }) {
  const dj = category === "dj_set"
  return (
    <>
      <div role="group" aria-label={t("category_step.title")} className="grid gap-x-[2.5%] gap-y-5 md:grid-cols-3">
        {categories.map(value => {
          const active = category === value
          return (
            <button key={value} type="button" aria-pressed={active} onClick={() => onSelect(value)}
              className="group relative flex min-w-0 cursor-pointer items-center gap-4 rounded-[3px] text-left outline-offset-4 md:block md:self-start">
              <span className="relative block size-[clamp(4.6rem,23vw,7rem)] shrink-0 overflow-hidden rounded-[3px] md:aspect-[1.72] md:size-auto">
                <CategoryArt category={value} className="motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105" />
              </span>
              <span className="block min-w-0 flex-1 md:mt-4">
                <span className="flex items-center justify-between gap-2">
                  <span className={cn("text-xl font-semibold leading-tight tracking-[-.045em] sm:text-2xl xl:text-3xl",
                    active && "text-primary dark:text-ring")}>{t("categories." + value + ".title")}</span>
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full transition-colors",
                    active ? "bg-primary text-primary-foreground" : "border border-foreground/30 group-hover:border-foreground")}>
                    {active && <Check className="size-4" strokeWidth={3} />}
                  </span>
                </span>
                <span className="mt-1.5 block max-w-[38ch] text-sm leading-snug tracking-tight text-muted-foreground lg:text-base">
                  {t("categories." + value + ".description")}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {dj && (
        <section className="mt-7 rounded-[3px] bg-muted px-5 py-5 sm:px-7">
          <h2 className="mb-2 text-xl font-semibold tracking-tight">{t("dj_set_notice.title")}</h2>
          <p className="max-w-5xl text-sm leading-relaxed text-muted-foreground">{t("dj_set_notice.removal")}</p>
          <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm font-medium">
            <Checkbox className="mt-0.5" checked={accepted} onCheckedChange={value => onAccept(value === true)} />
            {t("dj_set_notice.acknowledgement")}
          </label>
        </section>
      )}

      <div className="mt-9 flex justify-end">
        <Button type="button" className={cn(styles.pill, "w-full sm:w-auto")} onClick={onContinue}
          disabled={!category || (dj && !accepted)}>
          {t("category_step.continue")} <ArrowRight />
        </Button>
      </div>
    </>
  )
}
