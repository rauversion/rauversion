class TracksController < ApplicationController
  before_action :authenticate_user!, except: [:index, :by_id, :dj_sets, :show, :private_access, :appears_on]
  before_action :check_activated_account, only: [:new, :create, :update, :delete]
  before_action :load_editable_track, only: [:edit, :update, :source_metadata]

  layout :layout_by_resource

  def by_id
    ids = params[:ids].to_s.split(",")
    scope = Track.published
    if current_user.present?
      scope = scope
        .or(Track.for_tenant.where(user_id: current_user.id))
        .or(Track.for_tenant.where(label_id: current_user.id))
    end

    @tracks = scope
      .where(id: ids)
      .with_attached_cover
      .includes(
        user: { avatar_attachment: :blob },
        artists: { avatar_attachment: :blob },
        kma_artist_profiles: []
      )

    respond_to do |format|
      format.json
    end
  end

  def index
    load_discovery(scope: Track.published.without_dj_sets)

    respond_to do |format|
      format.html {render_blank}
      format.turbo_stream
      format.json
    end
  end

  def dj_sets
    load_discovery(scope: Track.published.dj_sets)

    respond_to do |format|
      format.html { render_blank }
      format.json { render :index }
    end
  end

  def new
    # @track = current_user.tracks.new
    # @track.step = "upload"
    @track_form = TrackBulkCreator.new
    @track_form.step = "upload"
    @track_form.private = true
    @upload_artists = current_user.upload_artists
  end

  def create
    @track_form = TrackBulkCreator.new
    @track_form.user = current_user
    @track_form.artist_id = track_bulk_params[:artist_id]
    @track_form.step = track_bulk_params[:step]

    if @track_form.step == "upload"
      audios = track_bulk_params["audio"].select { |o| o.is_a?(String) }.reject(&:empty?)
      # @track = current_user.tracks.new(track_params)
      @track_form.tracks_attributes = audios.map { |o| 
        {
          private: ActiveRecord::Type::Boolean.new.cast(track_bulk_params[:private]),
          audio: o
        } 
      }
      @track_form.step = "info"
    else
      @track_form.tracks_attributes_objects = track_bulk_params[:tracks_attributes]
      @track_form.make_playlist = track_bulk_params[:make_playlist]
      @track_form.playlist_title = track_bulk_params[:playlist_title]
      @track_form.playlist_type = track_bulk_params[:playlist_type]
      @track_form.playlist_private = track_bulk_params[:playlist_private]
      @track_form.save
      if @track_form.errors.blank?
        @track_form.step = "share"
        
        respond_to do |format|
          format.html { redirect_to track_path(@track_form.tracks.first) }
          format.json
        end
      else
        respond_to do |format|
          format.html {render_blank}
          format.json
        end
      end
    end
  end

  def edit
    @tab = params[:tab] || "basic-info-tab"
    @track.tab = @tab
  end

  # Resolve legacy/missing source metadata only for users who can edit the
  # track. Public serializers never download or analyze the original.
  def source_metadata
    track = @track
    response.headers["Cache-Control"] = "private, no-store"

    begin
      if track.original_duration.blank?
        source = track.video.attached? ? track.video : track.audio
        source.blob.analyze if source.attached?
        track.reload
      end

      if track.original_duration.present?
        render json: { original_duration: track.original_duration }
      else
        render json: { error: I18n.t("tracks.preview.duration_error") }, status: :unprocessable_entity
      end
    rescue StandardError => error
      Rails.logger.warn("Track source metadata failed track_id=#{track.id} error=#{error.class}")
      render json: { error: I18n.t("tracks.preview.duration_error") }, status: :unprocessable_entity
    end
  end

  def update
    @tab = params[:track][:tab] || "basic-info-tab"
    @track.tab = @tab
    attributes = track_params
    artist_id = attributes.delete(:artist_id)
    artist_ids = attributes.delete(:artist_ids)

    if params[:track].key?(:artist_id) && !assign_publishing_artist(artist_id)
      flash.now[:error] = @track.errors.full_messages
      response.status = :unprocessable_entity if request.format.json?
      return
    end

    @track.assign_attributes(attributes)
    if params[:nonpersist]
      @track.valid?
    else
      @track.label_id = label_user.id if !label_user.blank? && @track.enable_label
      Track.transaction do
        if @track.save
          @track.artist_ids = artist_ids.reject(&:blank?) unless artist_ids.nil?
          flash.now[:notice] = "Track was successfully updated."
        else
          flash.now[:error] = @track.errors.full_messages
        end
      end
    end
    response.status = :unprocessable_entity if @track.errors.any? && request.format.json?
  end

  def private_access
    @track = Track.find_signed(params[:id])
    raise ActiveRecord::RecordNotFound unless @track&.tenant_id == Current.tenant.id && !@track.playback_blocked?
    get_meta_tags
    render "show"
  end

  def show
    load_track_for_show
    get_meta_tags

    respond_to do |format|
      format.html {render_blank}
      format.json
    end
  end

  def appears_on
    load_track_for_show
    @playlists = visible_playlists_for(@track)

    respond_to do |format|
      format.json
    end
  end

  def destroy
    @track = current_user.tracks.for_tenant.friendly.find(params[:id])
    @track.destroy
    head :no_content
  end

  def get_meta_tags
    @supporters = []
    set_meta_tags(
      # title: @track.title,
      # description: @track.description,
      keywords: @track.tags.join(", "),
      # url: Routes.articles_show_url(socket, :show, track.id),
      title: "#{@track.title} on KMA",
      description: "Listen to #{@track.title} by #{@track.user.username} on KMA.",
      image: @track&.cover_url(:small),
      "twitter:player": track_embed_url(@track),
      twitter: {
        card: "player",
        player: {
          stream: @track.playback_media&.url,
          "stream:content_type": "audio/mpeg",
          width: 290,
          height: 58
        }
      }
    )

    @oembed_json = !@track.private? ?
      oembed_show_url(track_id: @track, format: :json)
      :  private_oembed_track_url(track_id: @track.signed_id, format: :json)


  end

  private

  def load_editable_track
    @track = Track.for_tenant.friendly.find(params[:id])
    raise ActiveRecord::RecordNotFound unless @track.editable_by?(current_user)
  end

  def assign_publishing_artist(artist_id)
    unless @track.publishing_artist_editable_by?(current_user)
      @track.errors.add(:base, I18n.t("tracks.edit.messages.artist_assignment_forbidden"))
      return false
    end

    return true if artist_id.present? && artist_id.to_s == @track.user_id.to_s

    artist = current_user.upload_artists.find_by(id: artist_id) if artist_id.present?
    unless artist
      @track.errors.add(:base, I18n.t("tracks.edit.messages.invalid_label_artist"))
      return false
    end

    @track.user = artist
    @track.label = current_user
    true
  end

  def load_discovery(scope:)
    discovery = TracksDiscoveryQuery.new(
      scope: scope,
      params: discovery_params
    ).call

    @tracks = discovery[:tracks]
    @facets = discovery[:facets]
    @discovery_sections = discovery[:discovery_sections]
    @active_filters = discovery[:active_filters]
    @meta = discovery[:meta]
    @popular_tags = @facets[:tags]

    @labels = User.for_tenant.where(label: true).order("users.id desc").limit(10)

    @artists = User.artists_for.where(featured: true).limit(5)

    @highlighted_playlist = Playlist.published
      .includes(:releases)
      .where(playlist_type: ["ep", "album"])
      .order("editor_choice_position asc, release_date desc")
      .first
  end

  def load_track_for_show
    track = Track.for_tenant.friendly.find(params[:id])
    raise ActiveRecord::RecordNotFound if track.playback_blocked?
    raise ActiveRecord::RecordNotFound unless track.publicly_available? || track.editable_by?(current_user)

    @user = track.user
    @track = User.track_preloaded_by_user(
      current_user_id: current_user&.id,
      user: @user
    ).for_tenant.friendly.find(params[:id])
  end

  def visible_playlists_for(track)
    playlists = track.playlists
      .for_tenant
      .includes(:user, :track_playlists, cover_attachment: :blob)

    playlists = if current_user.present?
      playlists.where(
        "playlists.private = ? OR playlists.private IS NULL OR playlists.user_id = ?",
        false,
        current_user.id
      )
    else
      playlists.where(private: [false, nil])
    end

    release_types = %w[album ep single compilation]

    playlists.to_a
      .uniq(&:id)
      .sort_by do |playlist|
        [
          release_types.include?(playlist.playlist_type.to_s) ? 0 : 1,
          playlist.release_date.present? ? -playlist.release_date.to_date.jd : Float::INFINITY,
          -playlist.created_at.to_i
        ]
      end
  end

  def track_params
    params.require(:track).permit(
      :private,
      :enable_label,
      :audio, :title, :step, :description,
      :tab, :genre, :contains_music, :artist, :artist_id, :publisher, :isrc,
      :composer, :release_title, :buy_link, :album_title,
      :record_label, :release_date, :barcode,
      :iswc, :p_line,
      :price, :name_your_price,
      :direct_download, :display_embed, :enable_comments,
      :display_comments, :display_stats, :include_in_rss,
      :offline_listening, :enable_app_playblack,
      :cover, :video,
      :podcast,
      :dj_set,
      :preview_enabled, :preview_start_seconds, :preview_duration_seconds, :confirm_full_length,
      :copyright, :attribution, :noncommercial, :copies,
      crop_data: [:x, :y, :width, :height],
      tags: [],
      artist_ids: []
    )
  end

  def check_activated_account
    redirect_to( root_path, notice: t("not_activated_account")) and return unless current_user.is_creator?
  end

  def track_bulk_params
    params.require(:track_form).permit(
      :make_playlist, 
      :playlist_title,
      :playlist_type,
      :playlist_private,
      :private,
      :enable_label,
      :step,
      :artist_id,
      audio: [], 
      tracks_attributes: [
        :audio, :cover, :title, :description, :private, :podcast, :dj_set, tags: []
      ]
    )
  end

  def discovery_params
    params.permit(
      :q,
      :tag,
      :genre,
      :mood,
      :subgenre,
      :language,
      :vocal_mode,
      :tempo_band,
      :min_bpm,
      :max_bpm,
      :sort,
      :seed,
      :page,
      :per_page
    )
  end
end
