import React, { useState } from "react"
import { Link } from "react-router-dom"
import { get } from "@rails/request.js"
import { ArrowUpRight, CheckCircle2, Download, Lock } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import I18n from "@/stores/locales"
import { t } from "./TrackGallery"
import * as styles from "./styles"

const tab = "h-10 rounded-full px-5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none"

export function Resources({ course, resources, isLesson }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function download(resource) {
    setBusy(true)
    setFailed(false)
    try {
      const response = await get("/courses/" + course.slug + "/course_documents/" + resource.id + "/download.json")
      if (!response.ok) throw new Error()
      const { url } = await response.json
      const link = document.createElement("a")
      link.href = url
      link.download = resource.name || resource.title
      link.target = "_blank"
      link.rel = "noopener noreferrer"
      link.click()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  if (!isLesson && !course.can_access_content) return (
    <p className={styles.notice}><Lock size={16} />
      {I18n.t(course.enrollment_type === "invite" ? "courses.enrollment_form.enrollment_closed" : "courses.access.enrollment_required")}
    </p>
  )
  if (!resources.length) return (
    <p className={styles.notice}>{isLesson ? I18n.t("courses.lesson_show.no_resources") : t("courses.empty_resources")}</p>
  )

  return (
    <>
      {resources.map(resource => (
        <div key={resource.id} className="flex items-center justify-between gap-3 border-b py-4">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <p className="font-medium">{resource.title || resource.name}</p>
            {resource.title && resource.name && resource.title !== resource.name &&
              <p className="text-sm text-muted-foreground">{resource.name}</p>}
          </div>
          <Button variant="outline" disabled={busy} onClick={() => download(resource)} className="rounded-full shadow-none">
            <Download />{I18n.t("courses.show.download")}
          </Button>
        </div>
      ))}
      {failed && <p role="alert" className="mt-2 text-sm text-destructive">{t("courses.download_error")}</p>}
    </>
  )
}

export function CourseTabs({ course, resources, isLesson = false, actions, children }) {
  return (
    <Tabs defaultValue="content" className="min-w-0">
      <div className="flex flex-col-reverse items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <TabsList className="h-auto gap-0 bg-transparent p-0">
          <TabsTrigger value="content" className={tab}>{I18n.t("courses.show.content")}</TabsTrigger>
          <TabsTrigger value="resources" className={tab}>
            {I18n.t("courses.show.resources")}{resources?.length > 0 && <span className={cn(styles.mono, "ml-1.5")}>({resources.length})</span>}
          </TabsTrigger>
        </TabsList>
        {actions}
      </div>
      <TabsContent value="content" className="mt-5 border-t">
        {children}
      </TabsContent>
      <TabsContent value="resources" className="mt-5 border-t">
        <Resources course={course} resources={resources} isLesson={isLesson} />
      </TabsContent>
    </Tabs>
  )
}

export function CourseOutline({ course, modules, finished, enrolled, next, onLesson, disabled, activeId }) {
  const current = modules.find(mod => mod.lessons.some(lesson => lesson.id === (activeId ?? next?.id)))
  if (!modules.length) return <p className={styles.notice}>{t("courses.empty_lessons")}</p>
  return (
    <Accordion type="multiple" defaultValue={current ? [String(current.id)] : []}>
      {modules.map((mod, index) => (
        <AccordionItem key={mod.id} value={String(mod.id)}>
          <AccordionTrigger className={cn("gap-3 py-5 text-lg font-semibold leading-tight tracking-[-.035em]", !activeId && "lg:text-xl")}>
            <span className={cn(styles.mono, "text-primary dark:text-ring")}>{String(index + 1).padStart(2, "0")}</span>
            <span className="flex-1 [overflow-wrap:anywhere]">{mod.title}</span>
            <span className={cn(styles.mono, "shrink-0 text-muted-foreground")}>
              {enrolled ? mod.lessons.filter(lesson => finished.has(lesson.id)).length + " / " + mod.lessons.length :
                t("courses.lessons", { count: mod.lessons.length })}
            </span>
          </AccordionTrigger>
          <AccordionContent>
            {mod.lessons.map(lesson => {
              const done = finished.has(lesson.id)
              const active = lesson.id === activeId
              const locked = !activeId && !course.can_access_content
              const Icon = locked ? Lock : done ? CheckCircle2 : ArrowUpRight
              const row = (
                <>
                  <Icon aria-hidden className={cn("size-4 shrink-0", !active && !locked && "text-primary dark:text-ring", locked && "text-muted-foreground")} />
                  {done && <span className="sr-only">{I18n.t("courses.lesson_show.completed")}</span>}
                  <span className="flex-1 [overflow-wrap:anywhere]">{lesson.title}</span>
                  <span className={cn("text-sm", !active && "text-muted-foreground")}>{lesson.duration}</span>
                </>
              )
              const classes = "flex w-full items-center gap-3 py-3 text-left"
              if (activeId) return (
                <Link key={lesson.id} to={"/courses/" + course.slug + "/lessons/" + lesson.id} aria-current={active ? "page" : undefined}
                  className={cn(classes, "rounded-[3px] px-3 font-medium", active ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                  {row}
                </Link>
              )
              return (
                <button key={lesson.id} type="button" disabled={disabled} onClick={() => onLesson(lesson)}
                  className={cn(classes, "text-base disabled:cursor-default enabled:hover:underline")}>{row}</button>
              )
            })}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

export default function CourseProgram({ course, resources, ...outline }) {
  return (
    <CourseTabs course={course} resources={resources}>
      <CourseOutline course={course} {...outline} />
    </CourseTabs>
  )
}
