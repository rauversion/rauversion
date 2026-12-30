import React, { useRef, useState } from "react"
import { ArrowLeft, FileAudio, FileVideo, Plus, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import * as styles from "../../gallery/styles"
import { CategoryArt } from "./CategoryStep"
import { t } from "./shared"
import { megabyte } from "./batch"

function FileRow({ entry, limit, remove, busy }) {
  const { file, progress, blobId, error } = entry
  const Icon = file.type.startsWith("video/") ? FileVideo : FileAudio
  const oversized = file.size > limit * megabyte
  const status = blobId ? t("controls.complete") : busy ? Math.round(progress) + "%" : t("controls.waiting")
  return (
    <li className="flex items-center gap-3 py-4 sm:gap-5">
      <Icon className="size-6 shrink-0" strokeWidth={1.6} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold tracking-tight" title={file.name}>{file.name}</p>
        <div className={cn(styles.mono, "mt-1 flex flex-wrap justify-between gap-x-3 text-muted-foreground")}>
          <span>{(file.size / megabyte).toFixed(2)} MB</span>
          {oversized || error ? (
            <span role="alert" className="text-destructive">
              {oversized ? t("messages.file_too_large", { size: limit }) : t("messages.file_error")}
            </span>
          ) : <span>{status}</span>}
        </div>
        {(busy || progress > 0) && <Progress className="mt-2 h-1" value={progress} aria-label={file.name} />}
      </div>
      <Button type="button" disabled={busy} className={styles.icon} variant="ghost" size="icon"
        onClick={remove} aria-label={t("controls.remove", { name: file.name })}><X /></Button>
    </li>
  )
}

export default function FileStep({ category, limit, files, busy, onBack, onAdd, onRemove, onClear, onUpload, children }) {
  const input = useRef(null)
  const [dragging, setDragging] = useState(false)
  const compact = files.length > 0
  const failed = files.some(entry => entry.error)

  function drop(event) {
    event.preventDefault()
    setDragging(false)
    if (!busy) onAdd([...event.dataTransfer.files])
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" onClick={onBack} disabled={busy} className="-ml-3 rounded-full">
          <ArrowLeft />{t("upload.change_category")}
        </Button>
        <span className={cn(styles.eyebrow, "text-muted-foreground")}>{t("upload.size_limit", { size: limit })}</span>
      </div>
      <input ref={input} type="file" id="audio-upload" multiple accept="audio/*,video/*" disabled={busy}
        className="hidden" onChange={event => { onAdd([...event.target.files]); event.target.value = "" }} />
      <button type="button" onClick={() => input.current?.click()} disabled={busy}
        onDragOver={event => { event.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)} onDrop={drop}
        className={cn("group flex w-full cursor-pointer items-center justify-center gap-4 rounded-[3px] px-4 transition-colors disabled:cursor-wait [&>*]:pointer-events-none",
          compact ? "py-5" : "flex-col py-12 sm:py-16",
          dragging ? "bg-primary/15 ring-2 ring-primary" : "bg-muted hover:bg-accent")}>
        {!compact && <>
          <span aria-hidden className="gallery-vinyl relative mb-3 mr-6 block size-28 -rotate-6 sm:size-36">
            <CategoryArt category={category} className="relative shadow-md motion-safe:transition-transform motion-safe:group-hover:-translate-x-2" />
          </span>
          <span className="text-2xl font-semibold leading-none tracking-[-.045em] sm:text-4xl">{t("upload.drop")}</span>
        </>}
        <span className={cn(styles.pill, "inline-flex items-center justify-center gap-2 text-sm", compact ? "" : "bg-primary text-primary-foreground")}>
          {compact ? <Plus className="size-4" /> : <Upload className="size-4" />}{t("upload.button")}
        </span>
      </button>
      <p className="mt-4 text-center text-sm text-muted-foreground">{t("upload.subtitle_by_category." + category)}</p>

      {compact && (
        <>
          <ul className="mt-6 divide-y">{files.map(entry => (
            <FileRow key={entry.id} entry={entry} limit={limit} busy={busy} remove={() => onRemove(entry.id)} />
          ))}</ul>
          {files.length > 1 && children}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <Button type="button" variant="ghost" className="rounded-full" onClick={onClear} disabled={busy}>
              {t("controls.clear_all")}
            </Button>
            <Button type="button" className={styles.pill} onClick={onUpload}
              disabled={busy || files.some(entry => entry.file.size > limit * megabyte)}>
              {busy ? t("controls.uploading") : t(failed ? "controls.retry" : "controls.start_upload")} <Upload />
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
