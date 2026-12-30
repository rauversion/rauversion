import React, { useEffect, useRef, useState } from "react"
import { DirectUpload } from "@rails/activestorage"
import { post } from "@rails/request.js"
import { ArrowRight, Check, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import { InterestAlert } from "../shared/alerts"
import * as styles from "../gallery/styles"
import CategoryStep from "./upload/CategoryStep"
import FileStep from "./upload/FileStep"
import TrackFields, { ArtistSelect, PlaylistOptions } from "./upload/TrackFields"
import ShareStep from "./upload/ShareStep"
import { t } from "./upload/shared"
import { maxSize, megabyte, selectMedia, titleFromFile, uploadBatch } from "./upload/batch"

const steps = ["category", "upload", "info", "share"]
const initialPlaylist = { enabled: false, title: "", type: "playlist", privacy: "public" }

function uploadFile(file, onProgress) {
  return new Promise((resolve, reject) => {
    const upload = new DirectUpload(file, "/rails/active_storage/direct_uploads", {
      directUploadWillStoreFileWithXHR(request) {
        request.upload.addEventListener("progress", event => {
          if (event.total) onProgress(event.loaded / event.total * 100)
        })
      },
    })
    upload.create((error, blob) => error ? reject(error) : resolve(blob.signed_id))
  })
}

function UploadHeader({ step, category }) {
  const heading = useRef(null)
  const title = t({
    category: "category_step.title",
    upload: "upload.title_by_category." + category,
    info: "form.heading",
    share: "share.upload_complete",
  }[step])

  useEffect(() => {
    const previous = document.title
    document.title = [title, window.ENV.APP_NAME].filter(Boolean).join(" | ")
    return () => { document.title = previous }
  }, [title])

  useEffect(() => {
    if (step !== "category" || heading.current.getBoundingClientRect().top < 0) {
      heading.current.focus({ preventScroll: true })
      heading.current.scrollIntoView({ block: "start" })
    }
  }, [step])

  return (
    <header ref={heading} tabIndex={-1} className="mb-8 scroll-mt-36 outline-none md:mb-10">
      <ol aria-label={t("steps.label")} className="mb-7 flex items-center gap-2 sm:gap-4 md:mb-9">
        {steps.map((value, index) => {
          const active = value === step
          const done = index < steps.indexOf(step)
          return (
            <li key={value} aria-current={active ? "step" : undefined}
              className={cn("flex items-center gap-2 text-sm font-medium tracking-tight", !active && !done && "text-muted-foreground")}>
              {index > 0 && <span aria-hidden className="h-px w-3 bg-border sm:w-7" />}
              <span className={cn(styles.mono, "grid size-6 place-items-center rounded-full bg-muted", active && "bg-primary text-primary-foreground",
                done && "bg-foreground text-background")}>
                {done ? <Check className="size-3.5" /> : "0" + (index + 1)}
              </span>
              <span className={cn(!active && "sr-only sm:not-sr-only")}>{t("steps." + value)}</span>
            </li>
          )
        })}
      </ol>
      <h1 className={cn("text-[clamp(2.125rem,5.8vw,6rem)]", styles.detailTitle)}>{title}</h1>
      {step === "info" && (
        <p className="mt-4 max-w-2xl tracking-tight text-muted-foreground">
          <strong className="font-semibold text-foreground">{t("categories." + category + ".title")} · </strong>
          {t("categories." + category + ".detail")}
        </p>
      )}
    </header>
  )
}

export default function NewTrack() {
  const { toast } = useToast()
  const user = useAuthStore(state => state.currentUser)
  const [step, setStep] = useState("category")
  const [category, setCategory] = useState(null)
  const [accepted, setAccepted] = useState(false)
  const [artistId, setArtistId] = useState("")
  const [files, setFiles] = useState([])
  const [playlist, setPlaylist] = useState(initialPlaylist)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const nextId = useRef(0)
  const limit = maxSize(category)
  const creatingPlaylist = playlist.enabled && files.length > 1

  function notifyError(description, title = t("messages.error_title")) {
    toast({ title, description, variant: "destructive" })
  }

  function addFiles(selection) {
    const { valid, invalidType, oversized } = selectMedia(selection, limit)
    if (invalidType) notifyError(t("messages.media_only"), t("messages.invalid_files"))
    if (oversized) notifyError(t("messages.file_too_large", { size: limit }), t("messages.invalid_files"))
    const entries = valid.map(file => ({
      id: nextId.current++, file, progress: 0, title: titleFromFile(file),
      tags: [], description: "", private: false, coverId: null,
    }))
    setFiles(previous => [...previous, ...entries])
  }

  function update(id, patch) {
    setFiles(previous => previous.map(entry => entry.id === id ? { ...entry, ...patch } : entry))
  }

  function remove(id) {
    const remaining = files.filter(entry => entry.id !== id)
    setFiles(remaining)
    if (remaining.length < 2) setPlaylist(initialPlaylist)
  }

  function clear() {
    setFiles([])
    setPlaylist(initialPlaylist)
  }

  function restart() {
    clear()
    setResult(null)
    setArtistId("")
    setAccepted(false)
    setCategory(null)
    setStep("category")
  }

  function changePlaylist(key, value) {
    const next = { ...playlist, [key]: value }
    if (key === "enabled" && value && !next.title.trim()) next.title = files[0].title
    setPlaylist(next)
  }

  async function upload() {
    if (busy || !files.length || files.some(entry => entry.file.size > limit * megabyte)) return
    setBusy(true)
    const complete = await uploadBatch(files, uploadFile, update)
    setBusy(false)
    if (complete) setStep("info")
  }

  async function save(event) {
    event.preventDefault()
    if (busy || files.some(entry => entry.coverBusy)) return
    if (creatingPlaylist && !playlist.title.trim()) {
      return notifyError(t("messages.playlist_title_required_description"), t("messages.playlist_title_required"))
    }

    setBusy(true)
    try {
      const response = await post("/tracks", {
        responseKind: "json",
        body: JSON.stringify({
          track_form: {
            step: "info",
            artist_id: user.label ? artistId || null : null,
            make_playlist: creatingPlaylist,
            playlist_title: playlist.title.trim(),
            playlist_type: playlist.type,
            playlist_private: playlist.privacy === "private",
            tracks_attributes: files.map(entry => ({
              audio: entry.blobId,
              title: entry.title.trim(),
              description: entry.description,
              tags: entry.tags,
              cover: entry.coverId,
              private: entry.private,
              podcast: category === "podcast",
              dj_set: category === "dj_set",
            })),
          },
        }),
      })
      const data = await response.json
      if (!response.ok || !data.success) return notifyError(data.errors?.join(", ") || t("messages.save_error"))
      setResult(data)
      setStep("share")
    } catch {
      notifyError(t("messages.save_error"))
    } finally {
      setBusy(false)
    }
  }

  if (!user?.is_creator) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <InterestAlert type="artist" onSubmit={() => toast({
          title: t("messages.success_title"), description: t("messages.artist_interest_submitted"),
        })} />
      </div>
    )
  }

  const options = files.length > 1 && (
    <PlaylistOptions playlist={playlist} change={changePlaylist} disabled={busy} editing={step === "info"} />
  )

  return (
    <main className={cn(styles.frame, "max-w-[1380px] py-8 md:py-10 lg:py-12")}>
      <UploadHeader step={step} category={category} />
      {step === "category" && (
        <CategoryStep category={category} accepted={accepted} onAccept={setAccepted}
          onSelect={value => { setCategory(value); if (value !== "dj_set") setAccepted(false) }}
          onContinue={() => setStep("upload")} />
      )}
      {step === "upload" && (
        <FileStep category={category} limit={limit} files={files} busy={busy} onBack={() => setStep("category")}
          onAdd={addFiles} onRemove={remove} onClear={clear} onUpload={upload}>
          {options}
        </FileStep>
      )}
      {step === "info" && (
        <form onSubmit={save} className="mx-auto max-w-5xl">
          {user.label && <ArtistSelect userId={user.id} value={artistId} onChange={setArtistId} disabled={busy} />}
          {options}
          <div className="divide-y">
            {files.map((entry, index) => (
              <TrackFields key={entry.id} entry={entry} index={index} disabled={busy}
                change={(key, value) => update(entry.id, { [key]: value })} />
            ))}
          </div>
          <div className="mt-3 flex justify-end">
            <Button type="submit" className={cn(styles.pill, "w-full sm:w-auto")} disabled={busy || files.some(entry => entry.coverBusy)}>
              {t("form.save")} {busy ? <Loader2 className="animate-spin" /> : <ArrowRight />}
            </Button>
          </div>
        </form>
      )}
      {step === "share" && <ShareStep result={result} restart={restart} />}
    </main>
  )
}
