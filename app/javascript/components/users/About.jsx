import React, { useEffect, useState } from 'react'
import { useParams, Link, useOutletContext } from 'react-router-dom'
import { get } from '@rails/request.js'
import { Plus } from 'lucide-react'
import I18n from "@/stores/locales"
import { cn } from "@/lib/utils"
import * as styles from "../gallery/styles"
import useAuthStore from '../../stores/authStore'
import { getUserDisplayName } from '@/utils/userDisplayName'

export default function UserAbout({ gallery = false }) {
  const profile = useOutletContext()
  const { username } = useParams()
  const [data, setData] = useState(null)
  const currentUser = useAuthStore((state) => state.currentUser)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await get(`/${username}/about.json`)
        if (response.ok) {
          const jsonData = await response.json
          setData(jsonData)
        }
      } catch (error) {
        console.error('Error fetching user data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [username])

  if (loading || (!data?.user && !gallery)) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
      </div>
    )
  }

  const user = data?.user || profile.user
  const stats = data?.stats
  const displayName = getUserDisplayName(user)

  if (gallery) {
    return (
      <section className={cn(styles.frame, "grid gap-8 py-9 md:grid-cols-[28%_1fr]")}>
        <div>
          <h2 className={styles.sectionTitle}>{I18n.t("users.artist_page.bio")}</h2>
          {stats && <p className="mt-5 text-lg font-semibold">{I18n.t("gallery.listeners", { count: stats.monthly_listeners || 0 })}</p>}
          {stats?.top_countries?.filter(place => place.country && place.count > 0).map(place => (
            <p key={place.country} className="text-sm text-muted-foreground">{place.country} · {place.count}</p>
          ))}
        </div>
        <div>
          <p className={styles.description}>{profile.user.bio || displayName}</p>
          <div className="mt-6 grid grid-cols-2 gap-4">
            {user.photos?.map(photo => (
              <a href={photo.image_url} key={photo.id} target="_blank" rel="noopener noreferrer">
                <img className="w-full rounded-[3px]" src={photo.variants.medium} alt={displayName} />
              </a>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <div className="relative mx-auto max-w-7xl px-4 sm:static sm:px-6 lg:px-8">
      <div className="flex space-x-5">
        <div>
          <div className="space-y-2 my-6">
            <div className="p-2">
              <div className="text-4xl font-extrabold">{user.followers_count}</div>
              <div className="text-muted">Followers</div>
            </div>

            <div className="p-2">
              <div className="text-4xl font-extrabold">{stats.monthly_listeners}</div>
              <div className="text-sm text-muted">Monthly Listeners</div>
            </div>

            {stats.top_countries?.map((location, index) => (
              <div key={index} className="p-2">
                <div className="text-xl font-bold">{location.country}</div>
                <div className="text-sm text-muted">{location.count} listeners</div>
              </div>
            ))}
          </div>
        </div>

        <div className="sm:max-w-lg py-5">
          <h1 className="text-4xl font-bold tracking-tight text-default sm:text-6xl">
            <Link to={`/${user.username}`} className="text-brand-500 hover:underline">
              {displayName}
            </Link>
          </h1>
          {!user.hide_username_from_profile && (
            <p className="text-sm text-muted py-2">@{user.username}</p>
          )}
          <p className="text-muted py-4">
            {user.country && user.city ? `${user.country}, ${user.city}` : null}
          </p>
          <p className="mt-4 text-xl text-subtle">
            {user.bio}
          </p>
        </div>
      </div>

      {currentUser?.id === user.id && (
        <div className="flex justify-start">
          <Link
            to="/photos/new"
            className="button-sm-outline inline-flex items-center gap-2"
            data-turbo-frame="modal"
          >
            <Plus className="h-4 w-4" />
            New Image
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 my-6">
        {user.photos?.map((photo) => (
          <div key={photo.id}>
            <Link
              to={`/photos/${photo.id}?user_id=${user.id}`}
              data-turbo-frame="modal"
              className="h-auto max-w-full rounded-lg"
            >
              <img
                src={photo.variants.medium}
                alt=""
                className="rounded-lg"
              />
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}
