json.playlist do
  json.id @playlist.id
  json.title @playlist.title
  json.description @playlist.description
  json.description_html sanitize(@playlist.description)
  json.slug @playlist.slug
  json.playlist_type @playlist.playlist_type
  json.private @playlist.private
  json.release_date @playlist.release_date
  json.editor_choice_position @playlist.editor_choice_position
  json.created_at @playlist.created_at
  json.updated_at @playlist.updated_at
  json.likes_count @playlist.likes.count
  json.like_id current_user.present? && @playlist.liked_by?(current_user)
  json.price @playlist.price
  json.name_your_price @playlist.name_your_price
  json.formatted_price number_to_currency(@playlist.price)

  # Release management is only exposed to the playlist owner. Public visitors
  # should not receive private release-management metadata.
  release = if current_user&.id == @playlist.user_id
    @playlist.releases.order(updated_at: :desc).first
  end

  json.release do
    json.id release.id
    json.slug release.slug
    json.title release.title
    json.urls do
      json.show release_path(release)
    end
  end if release

  json.label do
    json.partial! 'users/user', user: @playlist.label, show_full_name: true
  end if @playlist.label_id.present?

  json.user do
    json.partial! 'users/user', user: @playlist.user, show_full_name: true
  end

  json.cover_url do
    if @playlist.cover.attached?
      json.small @playlist.cover_url(:small)
      json.medium @playlist.cover_url(:medium)
      json.large @playlist.cover_url(:large)
      json.original @playlist.cover_url(:original)
      json.cropped_image url_for(@playlist.cropped_image)
    else
      json.small AlbumsHelper.default_image_sqr
      json.medium AlbumsHelper.default_image_sqr
      json.large AlbumsHelper.default_image_sqr
    end
  end


  json.tracks @visible_track_playlists do |track_playlist|
    track = track_playlist.track
    json.partial! 'tracks/track', track: track
    liked_by_current_user = @liked_track_ids&.include?(track.id)
    json.like_id liked_by_current_user
    json.liked_by_current_user liked_by_current_user
  end
end
