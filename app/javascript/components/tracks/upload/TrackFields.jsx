import React from "react"
import { ImagePlus, Loader2 } from "lucide-react"
import SearchSelect from "react-select"
import { useQuery } from "@tanstack/react-query"
import { get } from "@rails/request.js"
import { Button } from "@/components/ui/button"
import { ImageUploader } from "@/components/ui/image-uploader"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Category } from "@/lib/constants"
import { cn } from "@/lib/utils"
import * as styles from "../../gallery/styles"
import { titleFromFile } from "./batch"
import { field, label, t } from "./shared"

const types = ["playlist", "album", "ep", "single", "compilation"]
const genres = Category.Genres.map(value => ({ value, label: value }))
const selectClasses = {
  control: ({ isFocused }) => cn("min-h-12 border-b py-2", isFocused ? "border-ring" : "border-foreground/30"),
  valueContainer: () => "gap-2",
  placeholder: () => "text-muted-foreground",
  menu: () => "mt-1 rounded-md bg-popover p-1 text-popover-foreground shadow-lg",
  option: ({ isFocused, isSelected }) => cn("rounded-md px-3 py-2 text-sm", isFocused && "bg-muted", isSelected && "font-bold"),
  multiValue: () => "gap-1 rounded-full bg-muted py-1 pl-3 pr-2 text-sm",
  multiValueRemove: () => "rounded-full p-1 hover:bg-background",
  noOptionsMessage: () => "p-4 text-sm text-muted-foreground",
}

export function ArtistSelect({ userId, value, onChange, disabled }) {
  const artists = useQuery({
    queryKey: ["upload-artists", window.ENV.TENANT_ID, userId],
    queryFn: async ({ signal }) => {
      const response = await get("/tracks/new.json", { signal, responseKind: "json" })
      if (!response.ok) throw new Error("Unable to load label artists")
      const data = await response.json
      return data.artists
    },
    retry: 1,
    refetchOnWindowFocus: false,
  })
  const options = [
    { value: "", label: t("label_artist.own_account") },
    ...(artists.data || []).map(artist => ({
      value: String(artist.id), label: artist.display_name + " (@" + artist.username + ")",
    })),
  ]

  return (
    <div className="mb-8 max-w-2xl">
      <Label className={label} htmlFor="label-artist">{t("label_artist.title")}</Label>
      <SearchSelect unstyled classNames={selectClasses} inputId="label-artist"
        options={options} value={options.find(option => option.value === value)}
        onChange={item => onChange(item.value)} isLoading={artists.isFetching}
        isDisabled={disabled || artists.isFetching || artists.isError} />
      <p className="mt-2 text-sm text-muted-foreground">{t("label_artist.description")}</p>
      {artists.isError ? (
        <div role="alert" className="mt-2 flex items-center gap-2 text-sm text-destructive">
          {t("label_artist.load_error")}
          <Button type="button" variant="link" onClick={() => artists.refetch()}>{t("label_artist.retry")}</Button>
        </div>
      ) : artists.data?.length === 0 && <p className="mt-2 text-sm text-muted-foreground">{t("label_artist.empty")}</p>}
    </div>
  )
}

export function PlaylistOptions({ playlist, change, disabled, editing }) {
  return (
    <section className="mt-6 rounded-[3px] bg-muted/70 px-5 py-5 md:px-7">
      <div className="flex items-center gap-3">
        <Switch id="make-playlist" checked={playlist.enabled} onCheckedChange={value => change("enabled", value)} disabled={disabled} />
        <Label htmlFor="make-playlist" className="text-base font-semibold leading-tight tracking-tight">{t("controls.create_playlist")}</Label>
      </div>
      {playlist.enabled && (
        <div className="mt-6 grid gap-6 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Label className={label} htmlFor="playlist-title">{t("controls.playlist_title")}</Label>
            <Input id="playlist-title" className={field} value={playlist.title} required={editing}
              onChange={event => change("title", event.target.value)} disabled={disabled}
              placeholder={t("controls.playlist_title_placeholder")} />
          </div>
          <div>
            <Label className={label} htmlFor="playlist-type">{t("controls.playlist_type")}</Label>
            <Select value={playlist.type} onValueChange={value => change("type", value)} disabled={disabled}>
              <SelectTrigger className={field} id="playlist-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                {types.map(type => <SelectItem key={type} value={type}>{t("controls.playlist_types." + type)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <p className={label} id="playlist-privacy">{t("controls.playlist_privacy")}</p>
            <RadioGroup value={playlist.privacy} onValueChange={value => change("privacy", value)}
              disabled={disabled} className="flex min-h-12 flex-wrap gap-4" aria-labelledby="playlist-privacy">
              {["public", "private"].map(privacy => (
                <Label key={privacy} className="flex items-center gap-2">
                  <RadioGroupItem value={privacy} />{t("controls." + privacy)}
                </Label>
              ))}
            </RadioGroup>
          </div>
        </div>
      )}
    </section>
  )
}

export default function TrackFields({ entry, index, change, disabled }) {
  const { title, tags, coverId, description } = entry
  const cover = coverId ? "/rails/active_storage/blobs/redirect/" + coverId + "/cover.jpg" : null

  return (
    <fieldset disabled={disabled} className="grid min-w-0 items-start gap-6 py-8 sm:grid-cols-[26%_1fr] sm:gap-[5%]">
      <legend className="sr-only">{entry.file.name}</legend>
      <div className="flex min-w-0 items-center gap-4 sm:block">
        <ImageUploader aspectRatio={1} imageUrl={cover} disabled={disabled}
          onUploadingChange={loading => change("coverBusy", loading)}
          onUploadComplete={id => change("coverId", id)}
          className="aspect-square w-28 shrink-0 sm:w-full"
          renderTrigger={({ select, loading, dragActive }) => (
            <button type="button" onClick={select} disabled={loading || disabled}
              className={cn("relative flex size-full cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-[3px] bg-muted p-2 text-sm font-medium tracking-tight hover:bg-accent",
                dragActive && "ring-2 ring-primary", cover && "text-white")}>
              {cover && <img src={cover} alt="" className="absolute inset-0 size-full object-cover" />}
              <span className={cn("relative grid justify-items-center gap-2", cover && "rounded-full bg-black/70 px-3 py-2")}>
                {loading ? <Loader2 className="animate-spin" /> : !cover && <ImagePlus className="size-6" />}
                {t(cover ? "form.change_cover" : "form.cover")}
              </span>
            </button>
          )} />
        <p className={cn(styles.mono, "min-w-0 text-muted-foreground [overflow-wrap:anywhere] sm:mt-3")}>
          {String(index + 1).padStart(2, "0")} / {entry.file.name}
        </p>
      </div>
      <div className="min-w-0 space-y-6">
        <div>
          <Label className={label} htmlFor={"title-" + index}>{t("form.title")}</Label>
          <Input id={"title-" + index} className={cn(field, "h-14 text-xl font-semibold tracking-[-.035em] md:text-2xl")}
            value={title} onChange={event => change("title", event.target.value)} placeholder={titleFromFile(entry.file)} />
        </div>
        <div>
          <Label className={label} htmlFor={"tags-" + index}>{t("form.tags")}</Label>
          <SearchSelect inputId={"tags-" + index} unstyled isMulti isDisabled={disabled} classNames={selectClasses}
            options={genres} value={tags.map(value => ({ value, label: value }))}
            onChange={selected => change("tags", selected.map(option => option.value))}
            placeholder={t("form.tags_placeholder")} />
        </div>
        <div>
          <Label className={label} htmlFor={"description-" + index}>{t("form.description")}</Label>
          <Textarea id={"description-" + index} className="mt-2 min-h-24 resize-y rounded-[3px] border-0 bg-muted p-4 shadow-none md:text-base"
            value={description} onChange={event => change("description", event.target.value)} />
        </div>
        <div className="flex items-center gap-3">
          <Switch id={"private-" + index} checked={entry.private} disabled={disabled} onCheckedChange={value => change("private", value)} />
          <Label htmlFor={"private-" + index}>{t("form.private_track")}</Label>
        </div>
      </div>
    </fieldset>
  )
}
