json.id track.id
json.title track.title
json.slug track.slug
json.description track.description
json.price track.price
json.price number_to_currency(track.price) unless track.price.nil?
json.private track.private
json.can_edit track.editable_by?(current_user)
json.can_change_artist track.publishing_artist_editable_by?(current_user)
json.duration track.duration
json.original_duration track.original_duration
json.preview_enabled track.preview_enabled?
json.preview_start_seconds track.preview_start_seconds
json.preview_duration_seconds track.preview_duration_seconds

if track.mp3_audio.attached?
  json.mp3_audio_url MediaStreamUrl.for(track.playback_media)
  json.audio_url MediaStreamUrl.for(track.playback_media)
end

json.metadata track.metadata
json.likes_count track.likes_count.to_i
json.like_id track.respond_to?(:like_id) && track&.like_id.present?
json.reposts_count track.reposts_count
json.state track.state
json.genre track.genre
json.bpm track.bpm
json.musical_key track.musical_key
json.subgenres track.subgenres
json.mood track.mood
json.energy track.energy
json.danceability track.danceability
json.instrumental track.instrumental
json.vocal_presence track.vocal_presence
json.language track.language
json.reference_artists track.reference_artists
json.analysis_accuracy track.analysis_accuracy
json.tags track.tags
json.podcast track.podcast
json.dj_set track.dj_set
json.created_at track.created_at
json.updated_at track.updated_at
json.processed  track.processed?

json.buy_link track.buy_link
json.price track.price
json.formatted_price number_to_currency(track.price)
json.name_your_price track.name_your_price



json.cover_url do
  if track.cover.attached?
    json.medium track.cover_url(:medium)
    json.small track.cover_url(:small)
    json.large track.cover_url(:large)
    json.cropped_image url_for(track.cropped_image)
  else
    json.medium track.user.avatar_url(:medium)
    json.small track.user.avatar_url(:small)
    json.large track.cover_url(:large)
    json.cropped_image track.user.avatar_url(:medium)
  end
end
json.user do
  json.partial! 'users/user', user: track.user
end

json.artists track.artists do |artist|
  json.partial! 'users/user', user: artist
end

json.kma_artist_profiles track.kma_artist_profiles.published do |profile|
  json.id profile.id
  json.slug profile.slug
  json.display_name profile.display_name
  json.catalogue_tier profile.catalogue_tier
end
