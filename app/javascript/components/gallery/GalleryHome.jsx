import React, { useEffect, useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { get } from "@rails/request.js"
import { Link, useSearchParams } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import useAuthStore from "@/stores/authStore"
import useAudioStore from "@/stores/audioStore"
import { getUserDisplayName } from "@/utils/userDisplayName"
import I18n, { useLocaleStore } from "@/stores/locales"
import PersonalizedHome from "../home/PersonalizedHome"
import RecordSpotlight, { Arrows } from "./RecordSpotlight"
import { MagazineShelf } from "./ArticleCards"
import { eventDate } from "./eventDates"
import Shelf, { describeArtist, describePlaylist } from "./Shelf"
import TrackGallery, { GalleryError, GalleryLoading, playable, t } from "./TrackGallery"

export function useCollection(section, page = 1) {
  const userId = useAuthStore(state => state.currentUser?.id)
  const locale = useLocaleStore(state => state.currentLocale)
  return useQuery({
    queryKey: ["gallery", window.ENV.TENANT_ID, userId, locale, section, page],
    queryFn: async ({ signal }) => {
      const response = await get("/home/" + section + ".json", {
        query: { page }, responseKind: "json", signal,
      })
      if (!response.ok) throw new Error("Unable to load " + section)
      return response.json
    },
    placeholderData: keepPreviousData,
    retry: 1,
    staleTime: 60_000,
  })
}

function LatestTracks() {
  const [page, setPage] = useState(1)
  const { data, isPending, isFetching, isError, refetch } = useCollection("gallery", page)
  const { tracks = [], metadata } = data || {}

  useEffect(() => {
    const player = useAudioStore.getState()
    if (player.currentTrackId) return
    if (player.playlist.length) {
      player.setCurrentTrack(player.playlist[0])
      return
    }
    const available = tracks.filter(playable)
    if (!available.length) return
    player.setPlaylist(available)
    player.setCurrentTrack(available[0].id)
  }, [tracks])

  if (isError) return <GalleryError retry={() => refetch()} />
  if (isPending) return <GalleryLoading />

  return (
    <TrackGallery tracks={tracks} title={t("releases")} actions={metadata?.total_pages > 1 && <>
      <Link to="/tracks?sort=latest" className="inline-flex items-center gap-2 text-sm font-medium hover:text-primary hover:underline">{t("all_tracks")} <ArrowUpRight size={17} /></Link>
      <Arrows back={!isFetching && metadata.prev_page ? () => setPage(metadata.prev_page) : null}
        forward={!isFetching && metadata.next_page ? () => setPage(metadata.next_page) : null} />
    </>} />
  )
}

function Spotlight() {
  const { data } = useCollection("spotlight")
  const albums = (data?.collection || []).map(album => ({
    entity_id: album.id,
    title: album.title,
    subtitle: getUserDisplayName(album.user),
    author_url: "/" + album.user.username,
    badge: album.playlist_type,
    href: album.url || "/playlists/" + album.slug,
    track_ids: album.tracks.filter(playable).map(track => String(track.id)),
    image_url: album.cover_url?.large || album.cover_url?.medium,
  }))
  return <RecordSpotlight title={t("featured")} albums={albums} />
}

function HomeShelf({ section, ...props }) {
  const { data } = useCollection(section)
  return <Shelf items={data?.collection?.slice(0, 4)} {...props} />
}

function Explore() {
  const magazine = useCollection("posts")
  const podcasts = useCollection("podcasts")
  const episodes = podcasts.data?.tracks || []
  return (
    <main>
      <LatestTracks />
      <Spotlight />
      <HomeShelf section="events" title={I18n.t("menu.events")} href="/events"
        describe={event => ["/events/" + event.slug, event.title,
          [eventDate(event, event.event_start, { month: "short", day: "numeric" }), event.online ? I18n.t("events.online") : event.city].filter(Boolean).join(" · ")]} />
      <MagazineShelf title={I18n.t("menu.magazine")} articles={magazine.data?.collection?.slice(0, 3)} />
      <HomeShelf section="releases" title={t("editorial")} href="/releases"
        describe={release => [release.urls.show, release.title, getUserDisplayName(release.user)]} />
      <HomeShelf section="artists" title={I18n.t("menu_main.music.artists.title")} href="/artists"
        describe={describeArtist} />
      <HomeShelf section="playlists" title={I18n.t("home.curated_playlists.title")} href="/playlists"
        describe={describePlaylist} />
      {episodes.length > 0 && <TrackGallery heading="h2" tracks={episodes} title={I18n.t("home.podcasts.title")} />}
    </main>
  )
}

export default function GalleryHome() {
  const [params] = useSearchParams()
  const { currentUser, loading } = useAuthStore()
  if (loading) return <GalleryLoading />
  if (currentUser && params.get("tab") === "following") return <PersonalizedHome currentUser={currentUser} />
  return <Explore />
}
