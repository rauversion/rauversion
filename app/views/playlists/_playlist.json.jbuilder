visible_track_playlists = playlist.visible_track_playlist_records_for(current_user)
first_tp = visible_track_playlists.first
first_track = first_tp&.track

json.id playlist.id
json.title playlist.title
json.slug playlist.slug
json.description playlist.description if defined?(show_description) && show_description
json.playlist_type playlist.playlist_type if defined?(show_details) && show_details
json.private playlist.private if defined?(show_details) && show_details
json.release_date playlist.release_date if defined?(show_details) && show_details
json.editor_choice_position playlist.editor_choice_position if defined?(show_details) && show_details
json.created_at playlist.created_at if defined?(show_details) && show_details
json.updated_at playlist.updated_at if defined?(show_details) && show_details

unless playlist.price.nil?
  json.formatted_price number_to_currency(playlist.price)
  json.price playlist.price 
end
json.name_your_price playlist.name_your_price


json.mp3_audio_url MediaStreamUrl.for(first_track.playback_media) if first_track&.mp3_audio&.attached?
json.url playlist_path(playlist)

json.cover_url do
  if playlist.cover.attached?
    json.small playlist.cover_url(:small)
    json.medium playlist.cover_url(:medium)
    json.large playlist.cover_url(:large) if defined?(show_large) && show_large
    json.cropped_image url_for(playlist.cropped_image)
  else
    json.small AlbumsHelper.default_image_sqr
    json.medium AlbumsHelper.default_image_sqr
    json.large AlbumsHelper.default_image_sqr if defined?(show_large) && show_large
    json.cropped_image AlbumsHelper.default_image_sqr
  end
end

json.tracks_count visible_track_playlists.size if defined?(show_tracks_count) && show_tracks_count

if defined?(show_queue) && show_queue
  json.tracks visible_track_playlists do |entry|
    json.id entry.track.id
    json.playable entry.track.current_playback?
    json.preview_enabled entry.track.preview_enabled?
  end
elsif defined?(show_tracks) && show_tracks
  json.tracks visible_track_playlists do |track_playlist|
    track = track_playlist.track
    json.partial! 'tracks/track', track: track
  end
end

json.user do
  json.partial! 'users/user', user: playlist.user, show_bio: defined?(show_user_bio) && show_user_bio
end
