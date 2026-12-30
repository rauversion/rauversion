import { useMemo } from "react"
import { usePageMetadata } from "@/hooks/usePageMetadata"

export default function useGalleryMetadata(item, type) {
  const name = item.title || item.username
  const artist = item.user?.username
  const image = (item.cover_url || item.avatar_url)?.large
  const path = type === "profile" ? "/" + item.username : "/" + type + "s/" + item.slug
  const metadata = useMemo(() => ({
    title: name + " on Rauversion",
    document_title: "Rauversion | " + name,
    description: "Stream " + name + (artist ? " by " + artist : "") + " on Rauversion.",
    image: image || "",
    url: window.location.origin + path,
    type: type === "profile" ? type : type === "track" ? "music.song" : "music.playlist",
  }), [name, artist, image, path, type])
  usePageMetadata(metadata)
}
