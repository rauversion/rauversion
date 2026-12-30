import React, { useState } from "react"
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { get, post } from "@rails/request.js"
import { ArrowLeft, ArrowRight, Award, Clock, Layers, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { usePageMetadata } from "@/hooks/usePageMetadata"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import I18n from "@/stores/locales"
import { getUserDisplayName } from "@/utils/userDisplayName"
import CourseCover from "../courses/CourseCover"
import CourseEnrollmentForm from "../courses/CourseEnrollmentForm"
import { Byline } from "./ArticleCards"
import { CourseArtwork, CourseProgress, courseLabel, coursePrice } from "./CourseInfo"
import CourseProgram from "./CourseProgram"
import { ShareButton } from "./RecordDetail"
import { GalleryError, t } from "./TrackGallery"
import * as styles from "./styles"

function EnrollmentDialog({ course, signedIn, open, setOpen, refresh }) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent aria-describedby={undefined}
        className="max-h-[90svh] w-[92%] overflow-y-auto rounded-lg sm:p-8 [&_button.w-full]:rounded-full [&_button.w-full]:shadow-none">
        <DialogTitle className="pr-3 text-2xl font-semibold leading-tight tracking-[-.04em] [overflow-wrap:anywhere]">
          {I18n.t("courses.show.enroll_in", { title: course.title })}
        </DialogTitle>
        {signedIn ? (
          <CourseEnrollmentForm courseId={course.slug} courseProduct={course.course_product}
            enrollmentType={course.enrollment_type} checkoutQuote={course.checkout_quote}
            onSuccess={() => { setOpen(false); refresh() }} />
        ) : (
          <>
            <p className="text-muted-foreground">{I18n.t("courses.access.login_required")}</p>
            <Button asChild className={styles.pill}>
              <Link to={"/users/sign_in?return_to=" + encodeURIComponent("/courses/" + course.slug)}>
                {t("courses.sign_in")}<ArrowRight />
              </Link>
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Course({ course, enrollment, modules, resources, signedIn, backTo, refresh, paymentReturned }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [starting, setStarting] = useState(false)
  const [failed, setFailed] = useState(false)
  const path = "/courses/" + course.slug
  const program = modules.filter(mod => mod.lessons.length)
  const lessons = program.flatMap(mod => mod.lessons)
  const finished = new Set(enrollment?.finished_lessons)
  const started = new Set(enrollment?.started_lessons)
  const remaining = lessons.filter(lesson => !finished.has(lesson.id))
  const next = remaining.find(lesson => started.has(lesson.id)) || remaining[0] || lessons[0]
  const percent = lessons.length ? Math.floor(100 * (lessons.length - remaining.length) / lessons.length) : 0
  const action = !remaining.length ? "review" : started.size ? "continue_learning" : "start"
  const pending = paymentReturned && signedIn && !course.can_access_content && course.enrollment_type === "paid"
  const closed = !course.can_access_content && course.enrollment_type === "invite"
  const instructor = course.instructor?.trim()
  const video = (course.cover_type === "video" && course.intro_video_url) || (course.cover_type === "youtube" && course.youtube_url)

  async function openLesson(lesson) {
    if (!course.can_access_content) return setOpen(true)
    if (!lesson || starting) return
    setFailed(false)
    if (enrollment && !started.has(lesson.id) && !finished.has(lesson.id)) {
      setStarting(true)
      try {
        const response = await post("/course_enrollments/" + enrollment.id + "/start_lesson.json", {
          body: JSON.stringify({ lesson_id: lesson.id }),
        })
        if (!response.ok) throw new Error()
      } catch {
        setFailed(true)
        setStarting(false)
        return
      }
    }
    navigate(path + "/lessons/" + lesson.id)
  }

  return (
    <main className={cn(styles.frame, "pb-10 pt-1 md:pt-5 lg:[@media(max-height:800px)]:pt-2")}>
      <div className="mb-2 flex items-center gap-2 md:mb-5 lg:[@media(max-height:800px)]:mb-2">
        <Link to={backTo} className="mr-auto inline-flex items-center gap-2 text-sm font-medium hover:underline">
          <ArrowLeft size={16} />{I18n.t("courses.admin_page.courses")}
        </Link>
        {!course.published && <span className={styles.eyebrow}>{I18n.t("courses.admin_page.draft")}</span>}
        {course.can_manage && <Button asChild variant="outline" className="rounded-full shadow-none">
          <Link to={path + "/edit"}><Pencil />{I18n.t("courses.admin_page.edit")}</Link>
        </Button>}
        <ShareButton url={path} title={course.title} />
      </div>
      <div className="grid items-center gap-5 md:grid-cols-[50%_minmax(0,1fr)] md:gap-[5%]">
        {video ? <CourseCover course={course} className="rounded-[3px]!" /> : <CourseArtwork course={course} eager />}
        <header className="min-w-0">
          <div className={cn(styles.eyebrow, "text-muted-foreground")}>
            {course.category && <span className="text-primary dark:text-ring">{courseLabel(course.category)}</span>}
            {courseLabel(course.level)}
          </div>
          <h1 className={cn(styles.detailTitle, "mb-3 mt-2 leading-[1.02]! lg:my-5",
            course.title.length > 36 ? "text-[clamp(2rem,3.6vw,4rem)]" : "text-[clamp(2.45rem,5.2vw,5.5rem)]")}>
            {course.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Byline author={course.user} />
            {instructor && (instructor !== getUserDisplayName(course.user) || course.instructor_title) && (
              <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                {I18n.t("courses.index.instructor")}{instructor}{course.instructor_title && " · " + course.instructor_title}
              </span>
            )}
          </div>
          <div className="my-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-b pb-5 text-sm lg:my-6 [&>span]:inline-flex [&>span]:items-center [&>span]:gap-2">
            <span><Layers size={16} />{t("courses.lessons", { count: lessons.length })}</span>
            {course.duration && <span><Clock size={16} />{course.duration}</span>}
            {course.certificate && <span><Award size={16} />{I18n.t("courses.settings.certificate")}</span>}
          </div>
          {pending ? (
            <div role="status" className="text-sm">
              {I18n.t("courses.enrollment_form.payment_pending")}
              <Button variant="link" onClick={() => refresh()}>{t("retry")}</Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4 lg:gap-7">
              {enrollment ? (
                <div className="min-w-32 flex-1">
                  <span className="text-sm font-medium">{I18n.t("courses.show.your_progress")}</span>
                  <CourseProgress percent={percent} />
                </div>
              ) : (
                <span className="text-2xl font-semibold tracking-[-.045em] text-primary tabular-nums lg:text-3xl dark:text-ring">
                  {coursePrice(course)}
                </span>
              )}
              {!closed && (!course.can_access_content || next) && (
                <Button className={cn(styles.pill, "lg:h-12 lg:text-base")} disabled={starting} onClick={() => openLesson(next)}>
                  {I18n.t("courses.show." + (course.can_access_content ? action : "enroll_now"))}<ArrowRight />
                </Button>
              )}
            </div>
          )}
          {failed && <p role="alert" className="mt-3 text-sm text-destructive">{t("courses.lesson_error")}</p>}
        </header>
      </div>
      <div className="mt-7 grid items-start gap-8 border-t pt-6 md:mt-12 md:grid-cols-[50%_minmax(0,1fr)] md:gap-[5%] md:pt-9 lg:[@media(max-height:800px)]:mt-6 lg:[@media(max-height:800px)]:pt-5">
        <CourseProgram course={course} modules={program} resources={resources} enrolled={Boolean(enrollment)}
          next={next} finished={finished} onLesson={openLesson} disabled={starting || pending || closed} />
        {course.description && <section className="min-w-0">
          <h2 className="mb-4 text-3xl font-semibold tracking-[-.045em] lg:text-4xl">{t("courses.about")}</h2>
          <div className={cn(styles.description, "whitespace-normal prose-a:underline")}
            dangerouslySetInnerHTML={{ __html: course.description }} />
        </section>}
      </div>
      {!course.can_access_content && !closed && !pending &&
        <EnrollmentDialog course={course} signedIn={signedIn} open={open} setOpen={setOpen} refresh={refresh} />}
    </main>
  )
}

export default function CourseDetail() {
  const { id } = useParams()
  const { state } = useLocation()
  const [params] = useSearchParams()
  const userId = useAuthStore(state => state.currentUser?.id)
  const backTo = state?.courses || "/courses"
  const paymentReturned = params.get("checkout") === "success"
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["course", window.ENV.TENANT_ID, I18n.locale, id, userId],
    queryFn: async ({ signal }) => {
      const response = await get("/courses/" + encodeURIComponent(id) + ".json?catalog=true", { responseKind: "json", signal })
      if (response.statusCode === 404) return null
      if (!response.ok) throw new Error("Unable to load course")
      return response.json
    },
    refetchInterval: ({ state }) => paymentReturned && userId && state.data?.course.enrollment_type === "paid" &&
      !state.data.course.can_access_content && state.dataUpdateCount <= 15 ? 2000 : false,
    gcTime: 0,
    retry: false,
  })
  usePageMetadata(data?.seo)

  if (isPending) return (
    <div role="status" aria-label={t("courses.loading")} className={cn(styles.frame, "grid gap-6 py-10 md:grid-cols-2")}>
      <Skeleton className="aspect-video" /><Skeleton className="h-44" />
    </div>
  )
  if (isError) return <GalleryError retry={() => refetch()} message={t("courses.failed")} />
  if (!data?.course) return (
    <main className={styles.notice}>
      <h1>{t("courses.unavailable")}</h1>
      <Button asChild variant="link"><Link to={backTo}>{I18n.t("courses.admin_page.courses")}</Link></Button>
    </main>
  )
  return <Course key={data.course.id} {...data} signedIn={Boolean(userId)} backTo={backTo} refresh={refetch} paymentReturned={paymentReturned} />
}
