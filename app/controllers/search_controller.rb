class SearchController < ApplicationController
  PLAYBACK_MEDIA = { mp3_audio_attachment: :blob, audio_attachment: :blob, video_attachment: :blob }.freeze

  def create
    query = params[:q].to_s.strip
    return render json: { users: [], playlists: [], tracks: [] } if query.blank?

    @results = {}
    type = params[:type]
    if type.blank? || type == "users"
      @results[:users] = page(ArtistDirectoryQuery.call(term: query, catalog: Current.tenant.central?))
    end

    if type.blank? || type == "tracks"
      @results[:tracks] = page(matching(Track.published, query)).preload(
        PLAYBACK_MEDIA, cover_attachment: :blob,
        user: { avatar_attachment: :blob }, artists: { avatar_attachment: :blob }
      )
    end

    if type.blank? || type == "playlists"
      @results[:playlists] = page(matching(Playlist.published, query)).preload(
        cover_attachment: :blob, user: { avatar_attachment: :blob },
        track_playlists: { track: PLAYBACK_MEDIA }
      )
    end

    render :create
  end

  private

  def page(scope)
    size = params[:per].to_s.to_i
    scope.page(params[:page]).per([4, 12].include?(size) ? size : 10)
  end

  def matching(scope, query)
    pattern = "%#{ActiveRecord::Base.sanitize_sql_like(query)}%"
    artists = TenantProfile.for_tenant.where("username ILIKE :q OR display_name ILIKE :q", q: pattern.sub(/\A%@/, "%"))
    text = scope.where(
      "title ILIKE :q OR description ILIKE :q OR genre ILIKE :q OR metadata ->> 'genre' ILIKE :q",
      q: pattern
    )
    text.or(scope.where("? = ANY(tags)", query.delete_prefix("#")))
      .or(scope.where(user_id: artists.select(:user_id)))
      .order(id: :desc)
  end
end
