if @results[:users]
  json.users do
    json.partial! "users/directory", artists: @results[:users]
  end
end

if @results[:playlists]
  json.playlists @results[:playlists] do |playlist|
    json.partial! "playlists/playlist", playlist: playlist, show_details: true,
      show_large: true, show_tracks_count: true, show_queue: true
  end
end

if @results[:tracks]
  json.tracks @results[:tracks] do |track|
    json.partial! "tracks/track", track: track
  end
end

json.metadata do
  @results.each do |type, collection|
    json.set! type do
      json.partial! "shared/pagination_metadata", locals: { collection: collection }
    end
  end
end
