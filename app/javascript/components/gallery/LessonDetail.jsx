import React, { useEffect, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { get, post } from "@rails/request.js"
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, List, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import useAudioStore from "@/stores/audioStore"
import useAuthStore from "@/stores/authStore"
import I18n from "@/stores/locales"
import YouTubePlayer from "../courses/YouTubePlayer"
import { CourseArtwork, CourseProgress } from "./CourseInfo"
import { CourseOutline, CourseTabs, Resources } from "./CourseProgram"
import { GalleryError, t } from "./TrackGallery"
import * as styles from "./styles"

const copy = key => I18n.t("courses.lesson_show." + key)

function LessonMedia({ lesson, course }) {
  const [failed, setFailed] = useState(false)
  const pauseMusic = useAudioStore(state => state.pause)
  return (
    <div className="relative mt-5 aspect-video max-h-[54svh] w-full overflow-hidden rounded-[3px] bg-black lg:[@media(max-height:800px)]:mt-3 [&>iframe]:absolute [&>iframe]:inset-0">
      {lesson.youtube_url ? <YouTubePlayer url={lesson.youtube_url} title={lesson.title} /> : failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-sm text-white" role="alert">
          <p>{t("lesson.video_error")}</p>
          <Button variant="link" className="mt-2 text-white" onClick={() => setFailed(false)}>{t("retry")}</Button>
        </div>
      ) : (
        <video src={lesson.video_url} poster={course.thumbnail_url} aria-label={lesson.title} controls playsInline
          preload="metadata" onPlay={pauseMusic} onError={() => setFailed(true)} className="absolute inset-0 size-full object-contain" />
      )}
    </div>
  )
}

function LessonHeading({ lesson, course, number, total, hasVideo }) {
  const kind = lesson.type || (hasVideo ? "video" : "")
  return (
    <header className={cn(!hasVideo && "grid min-h-40 grid-cols-[minmax(0,1fr)_30%] overflow-hidden rounded-[3px] bg-[#ffafd9] text-black lg:min-h-56")}>
      <div className={cn("min-w-0 self-center", !hasVideo && "p-5 md:p-8")}>
        <div className={cn(styles.eyebrow, "gap-x-2", hasVideo && "text-muted-foreground")}>
          <span className={cn("font-semibold", hasVideo && "text-primary dark:text-ring")}>
            {t("lesson.position", { current: number, total })}
          </span>
          {kind && <span>{I18n.t("courses.lesson_form.type_" + kind, { defaultValue: kind })}</span>}
          {lesson.duration && <span>· {lesson.duration}</span>}
        </div>
        <h1 className={cn(styles.detailTitle, "mt-2 leading-[1.02]!",
          lesson.title?.length > 45 ? "text-[clamp(1.8rem,3.2vw,3.6rem)]" : "text-[clamp(2rem,4.4vw,4.6rem)]")}>
          {lesson.title}
        </h1>
      </div>
      {!hasVideo && <div className="relative isolate bg-[#ffb35c]">
        <CourseArtwork course={course} eager className="absolute inset-0 size-full rounded-none object-cover mix-blend-multiply grayscale" />
      </div>}
    </header>
  )
}

function LessonStatus({ enrollment, lesson, queryKey, coursePath, next, percent }) {
  const client = useQueryClient()
  const [showResult, setShowResult] = useState(false)
  const done = enrollment.finished_lessons?.includes(lesson.id)
  const started = enrollment.started_lessons?.includes(lesson.id)
  const { mutate, isPending, isError } = useMutation({
    mutationFn: async () => {
      const action = started ? "finish_lesson" : "start_lesson"
      const response = await post("/course_enrollments/" + enrollment.id + "/" + action + ".json", {
        body: JSON.stringify({ lesson_id: lesson.id }),
      })
      if (!response.ok) throw new Error("Unable to update lesson")
      return response.json
    },
    onSuccess: ({ progress }) => {
      client.setQueryData(queryKey, data => data && {
        ...data, enrollment: { ...data.enrollment, started_lessons: progress.started_lessons, finished_lessons: progress.finished_lessons },
      })
      setShowResult(progress.finished_lessons?.includes(lesson.id))
    },
  })

  return (
    <>
      {done ? (
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary dark:text-ring">
          <CheckCircle2 size={18} />{t("lesson.completed")}
        </span>
      ) : (
        <Button disabled={isPending} onClick={() => mutate()} className={styles.pill}>
          {started ? <CheckCircle2 /> : <Play />}{copy(started ? "finish_lesson" : "start_lesson")}
        </Button>
      )}
      {isError && <p role="alert" className="w-full text-sm text-destructive">{t("lesson.progress_error")}</p>}
      <Dialog open={showResult} onOpenChange={setShowResult}>
        <DialogContent className="w-[92%] rounded-lg sm:p-8">
          <CheckCircle2 className="size-10 text-primary dark:text-ring" />
          <DialogTitle className="text-3xl font-semibold tracking-[-.045em]">
            {t(percent === 100 ? "lesson.course_completed" : "lesson.completed")}
          </DialogTitle>
          <DialogDescription className="[overflow-wrap:anywhere]">{lesson.title}</DialogDescription>
          <CourseProgress percent={percent} />
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" className={styles.pill} onClick={() => setShowResult(false)}>{copy("close")}</Button>
            <Button asChild className={styles.pill}>
              {next && percent < 100 ? (
                <Link to={coursePath + "/lessons/" + next.id}>{copy("next_lesson")}<ArrowRight /></Link>
              ) : (
                <Link to={coursePath}>{copy("back_to_course")}<ArrowRight /></Link>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

function Lesson({ lesson, course, modules, enrollment, resources, queryKey }) {
  const coursePath = "/courses/" + course.slug
  const program = modules.filter(mod => mod.lessons.length)
  const lessons = program.flatMap(mod => mod.lessons)
  const index = lessons.findIndex(item => item.id === lesson.id)
  const previous = lessons[index - 1]
  const next = lessons[index + 1]
  const finished = new Set(enrollment?.finished_lessons)
  const completed = lessons.filter(item => finished.has(item.id)).length
  const percent = lessons.length ? Math.floor(100 * completed / lessons.length) : 0
  const hasVideo = Boolean(lesson.youtube_url || lesson.video_url)
  const hasText = Boolean(lesson.description?.replace(/<[^>]*>|&nbsp;/g, "").trim())

  useEffect(() => {
    const title = document.title
    document.title = [lesson.title, course.title, "Rauversion"].join(" | ")
    return () => { document.title = title }
  }, [lesson.title, course.title])

  const syllabus = (
    <nav aria-label={t("lesson.outline")}>
      <Link to={coursePath} className="flex items-center gap-4 hover:underline">
        <CourseArtwork course={course} className="aspect-square size-16 shrink-0" />
        <span className="min-w-0 text-2xl font-semibold leading-tight tracking-[-.045em] [overflow-wrap:anywhere]">
          {course.title}
        </span>
      </Link>
      {enrollment && <div className="mt-5">
        <div className="mb-1 flex justify-between gap-2 text-sm">
          <span>{I18n.t("courses.show.your_progress")}</span>
          <span className="tabular-nums">{completed} / {lessons.length}</span>
        </div>
        <CourseProgress percent={percent} />
      </div>}
      <div className="mt-5 border-t">
        <CourseOutline course={course} modules={program} activeId={lesson.id} finished={finished} enrolled={Boolean(enrollment)} />
      </div>
    </nav>
  )

  const status = enrollment && (
    <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
      <LessonStatus enrollment={enrollment} lesson={lesson} queryKey={queryKey} coursePath={coursePath} next={next} percent={percent} />
      <div className="min-w-20 flex-1 lg:hidden"><CourseProgress percent={percent} /></div>
    </div>
  )

  return (
    <main className={cn(styles.frame, "pb-10")}>
      <div className="flex items-center gap-1.5 py-4 sm:gap-2 md:py-6 lg:[@media(max-height:800px)]:py-3">
        <Link to={coursePath} className="mr-auto inline-flex items-center gap-2 text-sm font-medium hover:underline">
          <ArrowLeft size={16} />{copy("back_to_course")}
        </Link>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" className="rounded-full px-2 lg:hidden" aria-label={t("lesson.outline")}>
              <List /><span className="hidden min-[360px]:inline">{t("lesson.outline")}</span>
            </Button>
          </SheetTrigger>
          <SheetContent className="w-[92%] overflow-y-auto" aria-describedby={undefined}>
            <SheetTitle className={cn(styles.eyebrow, "mb-6 text-primary dark:text-ring")}>{t("lesson.outline")}</SheetTitle>
            {syllabus}
          </SheetContent>
        </Sheet>
        {previous && <Button asChild variant="outline" className="rounded-full shadow-none max-sm:size-9 max-sm:p-0">
          <Link to={coursePath + "/lessons/" + previous.id} aria-label={copy("previous")} title={previous.title}>
            <ChevronLeft /><span className="hidden sm:inline">{copy("previous")}</span>
          </Link>
        </Button>}
        {next && <Button asChild className="rounded-full shadow-none max-sm:size-9 max-sm:p-0">
          <Link to={coursePath + "/lessons/" + next.id} aria-label={copy("next_lesson")} title={next.title}>
            <span className="hidden sm:inline">{copy("next_lesson")}</span><ChevronRight />
          </Link>
        </Button>}
      </div>
      <div className="grid items-start lg:grid-cols-[minmax(0,1fr)_32%] lg:gap-[4%]">
        <article className="min-w-0">
          <LessonHeading lesson={lesson} course={course} number={index + 1} total={lessons.length} hasVideo={hasVideo} />
          {hasVideo && <LessonMedia lesson={lesson} course={course} />}
          {!hasText && status && <div className="mt-5">{status}</div>}
          {hasText ? (
            <div className="mt-5">
              <CourseTabs course={course} resources={resources} isLesson actions={status}>
                <div className={cn(styles.description, "pt-5 whitespace-normal prose-a:underline")}
                  dangerouslySetInnerHTML={{ __html: lesson.description }} />
              </CourseTabs>
            </div>
          ) : resources.length > 0 ? (
            <section className="mt-7">
              <h2 className="border-b pb-3 text-2xl font-semibold tracking-tight">{copy("resources")}</h2>
              <Resources course={course} resources={resources} isLesson />
            </section>
          ) : !hasVideo && <p className={styles.notice}>{t("lesson.empty")}</p>}
        </article>
        <aside className="sticky top-6 hidden max-h-[calc(100svh-8rem)] overflow-y-auto lg:block">
          {syllabus}
        </aside>
      </div>
    </main>
  )
}

export default function LessonDetail() {
  const { id, lesson_id: lessonId } = useParams()
  const userId = useAuthStore(state => state.currentUser?.id)
  const coursePath = "/courses/" + encodeURIComponent(id)
  const queryKey = ["galleryLesson", window.ENV.TENANT_ID, I18n.locale, id, lessonId, userId]
  const { data, isPending, isError, refetch } = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const response = await get(coursePath + "/lessons/" + encodeURIComponent(lessonId) + ".json?catalog=true", { responseKind: "json", signal })
      if (response.statusCode === 403) return { locked: true }
      if (response.statusCode === 404) return null
      if (!response.ok) throw new Error("Unable to load lesson")
      return response.json
    },
    gcTime: 0,
    retry: false,
  })

  if (isPending) return (
    <div role="status" aria-label={copy("loading_lesson")} className={cn(styles.frame, "grid gap-8 py-12 lg:grid-cols-[1fr_32%]")}>
      <Skeleton className="aspect-video" /><Skeleton className="hidden h-56 lg:block" />
    </div>
  )
  if (isError) return <GalleryError retry={() => refetch()} message={t("lesson.load_error")} />
  if (data?.locked) return <Navigate to={coursePath} replace />
  if (!data?.lesson) return (
    <main className={styles.notice}>
      <h1>{copy("lesson_not_found")}</h1>
      <Button asChild variant="link"><Link to={coursePath}>{copy("back_to_course")}</Link></Button>
    </main>
  )
  return <Lesson key={data.lesson.id} {...data} queryKey={queryKey} />
}
