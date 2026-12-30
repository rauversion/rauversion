import React from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll"
import I18n from "@/stores/locales"
import TrackItemMenu from "../users/TrackItemMenu"
import TrackGallery, { GalleryLoading, GalleryError, t } from "./TrackGallery"

export default function ArtistTracks({ username, mode = "tracks", preview = false }) {
  const path = "/" + username + "/" + mode
  const { items, loading, lastElementRef, hasMore, data, refresh } = useInfiniteScroll(path + ".json")
  if (!data && loading) return <GalleryLoading />
  if (!data) return <GalleryError retry={refresh} />
  const count = data.metadata?.total_count ?? items.length
  const title = I18n.t("profile." + mode)
  return (
    <TrackGallery title={title} heading="h2" tracks={preview ? items.slice(0, 4) : items} count={count}
      renderActions={track => <TrackItemMenu track={track} gallery onTrackUpdated={refresh} />}
      empty={<p className="py-10 text-muted-foreground">{I18n.t("profile.empty." + mode)}</p>}
      actions={preview ? count > 4 && (
        <Link to={path} className="inline-flex items-center gap-2 text-sm font-medium hover:underline">
          {t("see_tracks")} <ArrowUpRight size={16} />
        </Link>
      ) : hasMore && <div ref={lastElementRef} className="min-h-px text-sm">{loading && t("loading")}</div>} />
  )
}
