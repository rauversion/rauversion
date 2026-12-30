json.track do
  json.id @track.id
  json.title @track.title
  json.description @track.description
  json.description_html sanitize(@track.description)
  json.private @track.private
  json.can_edit @track.editable_by?(current_user)
  json.can_change_artist @track.publishing_artist_editable_by?(current_user)
  if @track.publishing_artist_editable_by?(current_user)
    json.label_artists current_user.upload_artists do |artist|
      json.extract! artist, :id, :username, :display_name
    end
  end
  json.slug @track.slug
  json.caption @track.caption
  json.notification_settings @track.notification_settings
  json.metadata @track.metadata
  json.likes_count @track.likes_count
  json.reposts_count @track.reposts_count
  json.reposted_by_current_user @track.respond_to?(:repost_id) && @track.repost_id.present?
  json.state @track.state
  json.processing_step @track.processing_step || (@track.processed? ? "completed" : "queued")
  json.processing_progress @track.processing_progress || (@track.processed? ? 100 : 0)
  json.genre @track.genre
  json.tags @track.tags
  json.podcast @track.podcast
  json.dj_set @track.dj_set
  json.preview_enabled @track.preview_enabled?
  json.preview_start_seconds @track.preview_start_seconds
  json.preview_duration_seconds @track.preview_duration_seconds
  json.original_duration @track.original_duration
  json.created_at @track.created_at
  json.updated_at @track.updated_at
  json.processed  @track.processed?
  json.likes_count @track.likes.count
  json.like_id @track.respond_to?(:like_id) && @track&.like_id.present?

  json.buy_link @track.buy_link
  json.price @track.price
  json.name_your_price @track.name_your_price
  json.formatted_price number_to_currency(@track.price)

  json.user do
    json.partial! 'users/user', user: @track.user, show_full_name: true, show_bio: true
  end

  if @track.label
    json.label do
      json.partial! 'users/user', user: @track.label, show_full_name: true
    end
  end

  json.has_cover @track.cover.attached?
  json.cover_url do
    json.small @track.cover_url(:small)
    json.medium @track.cover_url(:medium)
    json.large @track.cover_url(:large)
    json.original @track.cover_url(:original)
    json.cropped_image url_for(@track.cropped_image)
  end

  json.crop_data @track.crop_data

  if @track.audio.attached?
    json.audio_url MediaStreamUrl.for(@track.playback_media)
  end

  if @track.mp3_audio.attached?
    json.mp3_url MediaStreamUrl.for(@track.playback_media)
  end

  video_media = @track.video_playback_media
  if video_media&.attached?
    json.video_url MediaStreamUrl.for(video_media)
  end

  playback_media = @track.playback_media
  if playback_media&.attached?
    json.playback_url MediaStreamUrl.for(playback_media)
  end

  json.has_video @track.has_video?
  json.duration @track.duration if @track.duration.present?

  if @track.track_peak
    json.peaks @track.track_peak.data
    json.player_peaks @track.player_peaks
  end

  json.likes @track.likes_count || 0
  json.reposts @track.reposts_count || 0
  json.comments_count @track.comments.count

  json.comments @track.comments.includes(:user).order(created_at: :desc) do |comment|
    json.id comment.id
    json.body comment.body
    # json.track_minute comment.track_minute
    json.created_at comment.created_at
    json.user do
      json.partial! 'users/user', user: comment.user, show_full_name: true
    end
  end

  json.playlists @track.playlists.includes(:user).order(created_at: :desc) do |playlist|
    json.id playlist.id
    json.title playlist.title
    json.description playlist.description
    json.private playlist.private
    json.user do
      json.partial! 'users/user', user: playlist.user, show_full_name: true
    end
  end


  json.artists @track.artists do |artist|
    json.partial! 'users/user', user: artist
  end
end
