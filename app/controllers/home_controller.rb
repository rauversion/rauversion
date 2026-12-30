class HomeController < ApplicationController
  respond_to :html, :json

  def index
    set_meta_tags(
      title: "Rauversion",
      description: "Stream Rauversion.",
      image: helpers.image_url("gritt-zheng-uCUkq5H0_Y0-unsplash.jpg")
    )

    section = params[:section]

    case section
    when 'personalized'
      return render json: { error: "Authentication required" }, status: :unauthorized unless current_user

      render json: PersonalizedHomeQuery.new(user: current_user).call and return
    when 'artists'
      @artists = fetch_artists
      render "users/index" and return
    when 'posts'
      @articles = fetch_posts
      render "articles/index" and return
    when 'releases'
      @releases = fetch_releases
      render "releases/index" and return
    when 'albums'
      @playlists = fetch_albums
      render "playlists/index" and return
    when 'spotlight'
      @playlists = fetch_albums(curated_only: false).per(4)
      render "playlists/index" and return
    when 'gallery'
      @tracks = fetch_latest_releases.per(4)
      render "home/gallery" and return
    when 'playlists'
      @playlists = fetch_playlists
      render "playlists/index" and return
    when 'latest_releases'
      @tracks = fetch_latest_releases
      render "tracks/index" and return
    when 'podcasts'
      @tracks = fetch_podcasts
      render "tracks/index" and return
    when 'events'
      @events = fetch_events
      render "events/event_collection" and return
    else
      # fetch_all
    end

    if section
      respond_with(@data)
    else
      respond_to do |format|
        format.html { render "shared/blank" }
        format.json
      end
      # respond_with(@artists, @posts, @albums, @playlists, @latest_releases)
    end
  end

  private

  def fetch_all
    @artists = fetch_artists
    @posts = fetch_posts
    @releases = fetch_releases
    @albums = fetch_albums
    @playlists = fetch_playlists
    @latest_releases = fetch_latest_releases
  end

  def fetch_artists
    User.artists_for
      .with_attached_avatar
      .order("id desc")
      .page(params[:page])
      .per(12)
  end

  def fetch_posts
    Post.published.for_tenant
      .with_attached_cover
      .includes(:category, user: { avatar_attachment: :blob })
      .latests
      .page(params[:page])
      .per(5)
  end

  def fetch_releases
    Release.for_tenant
      .where(published: true)
      .order("id desc")
      .page(params[:page])
      .per(10)
  end

  def fetch_albums(curated_only: true)
    albums = Playlist.published.for_tenant
    albums = albums.latests.where.not(editor_choice_position: nil) if curated_only

    albums
      .where(playlist_type: ["ep", "album"])
      .with_attached_cover
        .includes(
          :releases,
          user: { avatar_attachment: :blob },
          track_playlists: {
            track: [
              { user: { avatar_attachment: :blob } },
              { artists: { avatar_attachment: :blob } },
              { cover_attachment: :blob },
              { mp3_audio_attachment: :blob }
            ]
          }
        )
      .order("editor_choice_position asc, release_date desc NULLS LAST, id desc")
      .page(params[:page])
      .per(10)
  end

  def fetch_playlists
    Playlist.published.for_tenant
      .latests
      .with_attached_cover
      .includes(
          :releases,
          user: { avatar_attachment: :blob },
          track_playlists: {
            track: [
              { user: { avatar_attachment: :blob } },
              { artists: { avatar_attachment: :blob } },
              { cover_attachment: :blob },
              { mp3_audio_attachment: :blob }
            ]
          }
      )
      .where(playlist_type: ["playlist"])
      .where.not(editor_choice_position: nil)
      .order("editor_choice_position asc, release_date desc, id desc")
      .page(params[:page])
      .per(10)
  end

  def fetch_podcasts
    Track.published.for_tenant
    .latests
    .with_attached_cover
    .where(podcast: true)
    .includes(user: { avatar_attachment: :blob })
    .page(params[:page])
    .per(10)
  end

  def fetch_latest_releases
    Track.published.for_tenant
      .latests
      .with_attached_cover
      .with_attached_mp3_audio
      .includes(
        user: { avatar_attachment: :blob },
        artists: { avatar_attachment: :blob }
      )
      .where(podcast: [false, nil], dj_set: [false, nil])
      .page(params[:page])
      .per(10)
  end

  def fetch_events
    Event.public_events.for_tenant
      .upcoming
      .includes(:user)
      .with_attached_cover
      .page(params[:page])
      .per(6)
  end
end
