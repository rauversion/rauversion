import React, { useState } from 'react'
import { Share2, Heart, MoreHorizontal, Lock, Pencil, Trash2, ListMusic } from 'lucide-react'
import useAuthStore from '@/stores/authStore'
import { post, destroy } from "@rails/request.js"
import { useToast } from "@/hooks/use-toast"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import I18n from "@/stores/locales"
import { Button } from "@/components/ui/button"
import MusicPurchaseForm from "../shared/MusicPurchaseForm"
import TrackEdit from '../tracks/TrackEdit'
import AddToPlaylist from '../playlists/AddToPlaylist'
import { Link } from "react-router-dom"
import { ShareDialog } from "@/components/ui/share-dialog"

export default function TrackItemMenu({ track, onTrackUpdated, gallery = false }) {
  const { isAuthenticated, currentUser } = useAuthStore()
  const [purchase, setPurchase] = useState(false)
  const [likes, setLikes] = useState(track.likes_count || 0)
  const [isLiked, setIsLiked] = useState(!!track.like_id)
  const { toast } = useToast()
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [addToPlaylistOpen, setAddToPlaylistOpen] = useState(false)

  const handleLike = async () => {
    if (!currentUser) {
      toast({
        title: "Authentication required",
        description: "Please sign in to like tracks",
        variant: "destructive"
      })
      return
    }

    try {
      const response = await post(`/tracks/${track.slug}/likes`, {
        responseKind: "json"
      })

      if (response.ok) {
        const { liked, resource } = await response.json
        setLikes(resource.likes_count)
        setIsLiked(liked)
        toast({
          title: "Success",
          description: !liked ? "Unliked track!" : "Track liked!"
        })
      } else {
        const error = await response.json
        toast({
          title: "Error",
          description: error.message || "Error liking track",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.log(error)
      toast({
        title: "Error",
        description: "Error liking track",
        variant: "destructive"
      })
    }
  }

  const handleShare = () => {
    const url = window.location.origin + "/tracks/" + track.slug
    if (navigator.share) {
      navigator.share({
        title: track.title,
        text: `Check out ${track.title} by ${track.user.username}`,
        url
      })
    } else {
      // Fallback to copying to clipboard
      navigator.clipboard.writeText(url)
      toast({
        title: "Link copied",
        description: "Link copied to clipboard!"
      })
    }
  }

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this track?')) {
      try {
        const response = await destroy(`/tracks/${track.id}`, {
          responseKind: "json"
        })

        if (response.ok) {
          toast({
            title: "Success",
            description: "Track deleted successfully"
          })
          if (gallery) onTrackUpdated()
        } else {
          const error = await response.json
          toast({
            title: "Error",
            description: error.message || "Error deleting track",
            variant: "destructive"
          })
        }
      } catch (error) {
        toast({
          title: "Error",
          description: "Error deleting track",
          variant: "destructive"
        })
      }
    }
  }

  const isOwner = currentUser && currentUser.id === track.user.id
  const canEdit = currentUser && track.can_edit

  if (gallery) {
    return (
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full" aria-label={I18n.t("gallery.track_actions", { title: track.title })}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={handleShare}><Share2 />{I18n.t("tracks.show.share")}</DropdownMenuItem>
            {!track.dj_set && (track.name_your_price || Number(track.price) > 0) && (
              <DropdownMenuItem onSelect={() => setPurchase(true)}>{I18n.t("shared.music_purchase.track.button")}</DropdownMenuItem>
            )}
            {currentUser && <DropdownMenuItem onSelect={() => setAddToPlaylistOpen(true)}><ListMusic />{I18n.t("playlists.add_to_playlists")}</DropdownMenuItem>}
            {canEdit && <DropdownMenuItem onSelect={() => setEditDialogOpen(true)}><Pencil />{I18n.t("tracks.show.edit_track")}</DropdownMenuItem>}
            {isOwner && <DropdownMenuItem className="text-destructive" onSelect={handleDelete}><Trash2 />{I18n.t("gallery.delete_track")}</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
        {editDialogOpen && canEdit && <TrackEdit track={track} canDelete={isOwner} open onOpenChange={setEditDialogOpen} onOk={onTrackUpdated} />}
        {addToPlaylistOpen && <AddToPlaylist track={track} open onOpenChange={setAddToPlaylistOpen} />}
        {purchase && <MusicPurchaseForm resource={track} type="Track" open onOpenChange={setPurchase} />}
      </>
    )
  }

  return (
    <>
      <div className="flex items-center sm:gap-3 gap-1">
        <button
          onClick={handleLike}
          className={`p-2 hover:text-white flex items-center gap-1 ${isLiked || track.liked_by_current_user ? 'text-brand-500' : 'text-muted-foreground'
            }`}
        >
          <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
          <span className="text-sm">{likes}</span>
        </button>

        <ShareDialog
          url={`${window.location.origin}/${track.user.username}/tracks/${track.slug}`}
          title={track.title}
          description={`Listen to ${track.title} by ${track.user.username} on Rauversion`}
        >
          <button className="p-2 text-muted-foreground hover:text-white">
            <Share2 className="w-5 h-5" />
          </button>
        </ShareDialog>

        {track.private && (
          <div className="bg-brand-500 text-white text-xs p-1 rounded-md inline-flex space-x-1 items-center">
            <Lock className="w-4 h-4" />
            <span>Private</span>
          </div>
        )}

        {isAuthenticated && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-2 text-muted-foreground hover:text-white">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {isAuthenticated && (
                <DropdownMenuItem onClick={() => setAddToPlaylistOpen(true)} className="flex items-center gap-2">
                  <ListMusic className="w-4 h-4" />
                  Add to Playlist
                </DropdownMenuItem>
              )}
              {canEdit && (
                <DropdownMenuItem onClick={() => setEditDialogOpen(true)} className="flex items-center gap-2">
                  <Pencil className="w-4 h-4" />
                  Edit
                </DropdownMenuItem>
              )}
              {isOwner && (
                <DropdownMenuItem onClick={handleDelete}
                  className="flex items-center gap-2 text-destructive">
                  <Trash2 className="w-4 h-4" />
                  Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {canEdit && <TrackEdit track={track} canDelete={isOwner} open={editDialogOpen} onOpenChange={setEditDialogOpen} onOk={onTrackUpdated} />}
      <AddToPlaylist track={track} open={addToPlaylistOpen} onOpenChange={setAddToPlaylistOpen} />
    </>
  )
}
