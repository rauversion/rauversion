import React, { useEffect, useState } from 'react'
import { useParams, useOutletContext, Link, useSearchParams } from 'react-router-dom'
import { get } from '@rails/request.js'
import RecordCollection from "../gallery/RecordCollection"
import ArtistTracks from "../gallery/ArtistTracks"
import { MagazineShelf } from "../gallery/ArticleCards"
import I18n from "@/stores/locales"
import ArticleSide from './ArticleSide'
import Albums from './Albums'
import TrackItem from './TrackItem'
import SpotlightEditor from './SpotlightEditor'
import { useInfiniteScroll } from '../../hooks/useInfiniteScroll'

export default function UserHome() {
  const { username } = useParams()
  const { handlePlay, currentTrackId, isPlaying, gallery } = useOutletContext()
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)

  const {
    items: tracks,
    loading: loadingTracks,
    lastElementRef
  } = useInfiniteScroll(`/${username}/tracks.json`, { enabled: !gallery })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const params = gallery ? "catalog=true&per=3" : "per=4&order=created_at"
        const articlesResponse = await get(`/${username}/articles.json?${params}`)

        if (articlesResponse.ok) {
          const articlesData = await articlesResponse.json
          setArticles(articlesData.collection)
        }
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [username, gallery])

  if (gallery) {
    return (
      <>
        <SpotlightEditor gallery />
        <RecordCollection scope="discography" username={username} hideEmpty />
        <ArtistTracks username={username} preview />
        <MagazineShelf title={I18n.t("profile.articles")} articles={articles} href={`/${username}/articles`} />
      </>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-12 px-4">
    
      <Albums />

      <SpotlightEditor 
        isPlaying={isPlaying} 
        handlePlay={handlePlay} 
        currentTrackId={currentTrackId}
      />
         
      {/* Articles Section */}
      {articles.length > 0 && (
        <section className="min-w-0 overflow-hidden">
          <h2 className="text-2xl font-bold mb-6">Recent Articles</h2>
          <ArticleSide articles={articles} />
        </section>
      )}


      <div className="flex flex-col space-y-3">
        {tracks.map((track, index) => (
          <TrackItem
            key={track.id}
            track={track}
            currentTrackId={currentTrackId}
            isPlaying={isPlaying}
            onPlay={handlePlay}
            elementRef={tracks.length === index + 1 ? lastElementRef : null}
          />
        ))}
      </div>

      {loadingTracks && (
        <div className="flex justify-center p-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
        </div>
      )}
    </div>
  )
}
