import React from "react"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import Artwork from "./Artwork"
import { t } from "./TrackGallery"
import * as styles from "./styles"

export function coursePrice(course) {
  return course.enrollment_type === "paid" ? course.formatted_price : t("courses." + course.enrollment_type)
}

export function courseLabel(value) {
  if (!value) return ""
  const keys = { theory: "music_theory", production: "music_production", "all-levels": "all_levels" }
  return I18n.t("courses.details_form." + (keys[value] || value), { defaultValue: value })
}

export function CourseArtwork({ course, className, eager }) {
  return <Artwork item={{ id: course.id, artwork_url: course.thumbnail_url }} eager={eager}
    className={cn("aspect-video", className)} />
}

export function CourseProgress({ percent }) {
  return (
    <div className="flex items-center gap-3">
      <Progress value={percent} className="h-1.5" aria-label={I18n.t("courses.show.your_progress")} />
      <span className={cn(styles.mono, "font-semibold text-primary dark:text-ring")}>{percent}%</span>
    </div>
  )
}
