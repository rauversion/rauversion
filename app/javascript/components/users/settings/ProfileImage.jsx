import React from "react"
import { Camera, Crop, Upload } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ImageUploader } from "@/components/ui/image-uploader"
import { cn } from "@/lib/utils"
import Artwork from "../../gallery/Artwork"
import { t } from "./SettingsUI"

export default function ProfileImage({ id, urls, kind = "avatar", onSave, disabled, onUploadingChange }) {
  const banner = kind === "header"
  const podcast = kind === "podcast"
  const url = urls?.large || urls?.medium
  const image = url && !url.includes("/images/default-sq") ? url : null
  const label = t(banner && !image ? "profile.add_header" : "profile.edit_" + kind)
  const help = t(podcast ? "podcast.form.avatar.help" : "profile.form.images." + kind + ".help")

  return (
    <ImageUploader aspectRatio={banner ? 16 / 6 : 1} imageUrl={image} onUploadComplete={onSave}
      cropUploadMode="always_crop" disabled={disabled} onUploadingChange={onUploadingChange}
      className={cn("shrink-0 overflow-hidden rounded-[3px]", banner ? "h-[clamp(8.5rem,23cqw,14.5rem)] w-full" : "size-24 @lg:size-36",
        !banner && !podcast && "ring-[5px] ring-background")}
      renderTrigger={({ select, edit, loading, dragActive }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={label} disabled={loading || disabled}
              className={cn("group relative block size-full outline-offset-[-4px] focus-visible:outline-2 focus-visible:outline-white", dragActive && "opacity-60")}>
              <Artwork item={{ id: banner ? 5 : id, artwork_url: image }} eager className="size-full aspect-auto" />
              <span className={cn("absolute flex items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold tracking-tight text-black shadow-sm transition-colors group-hover:bg-black group-hover:text-white",
                banner ? "right-3 top-3 h-10 px-4 @lg:right-5 @lg:top-5" : "bottom-2 right-2 size-9")}>
                <Camera className="size-[18px]" />{banner && label}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align={banner ? "end" : "start"} className="max-w-[85vw] rounded-[3px] border-0 p-2 shadow-[0_6px_32px_#0002] dark:ring-1 dark:ring-border">
            <DropdownMenuLabel>{label}</DropdownMenuLabel>
            <p className="max-w-56 px-2 pb-3 text-xs text-muted-foreground">{help} · 10 MB</p>
            <DropdownMenuItem className="min-h-10 cursor-pointer" onSelect={select}><Upload />{t("profile.upload")}</DropdownMenuItem>
            {image && <DropdownMenuItem className="min-h-10 cursor-pointer" onSelect={edit}><Crop />{t("profile.crop")}</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      )} />
  )
}
