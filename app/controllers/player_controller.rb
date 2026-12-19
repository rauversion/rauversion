class PlayerController < ApplicationController
  def update
    @tracks = visible_tracks_scope.where(id: params[:player][:ids])
      .with_attached_cover
      .includes(user: {avatar_attachment: :blob})
  end

  def show
    @track = load_track_for_player

    render status: :ok and return if @track.blank? 

    respond_to do |format|
      format.json
      format.html do
        if params[:t]
          render turbo_stream: [
            turbo_stream.update(
              "player-frame",
              partial: "player",
              locals: {track: @track}
            )
          ]
        end
      end
    end
  end

  def tracklist
    if params[:ids].present?
      # Find tracks by IDs and maintain the order they were sent in
      track_ids = params[:ids]
      @tracks = visible_tracks_scope.where(id: track_ids)
                    .with_attached_cover
                    .includes(user: {avatar_attachment: :blob})
      
      # Order tracks based on the original IDs array order
      @tracks = @tracks.index_by(&:id).values_at(*track_ids.map(&:to_i)).compact
    else
      @tracks = []
    end
    
    respond_to do |format|
      format.json
    end
  end

  def next_track(id)
    Track.published.where("id > ?", id).order(id: :asc).first
      .with_attached_cover
      .includes(user: {avatar_attachment: :blob})
  end

  def previous(id)
    Track.published.where("id < ?", id).order(id: :desc).first
      .with_attached_cover
      .includes(user: {avatar_attachment: :blob})
  end

  private

  def visible_tracks_scope
    eligible = Track.for_tenant.where.not(rights_status: %w[disputed restricted])
    public_tracks = eligible.where(private: false, editorial_status: %w[approved legacy])
    return public_tracks if current_user.blank?

    public_tracks
      .or(eligible.where(user_id: current_user.id))
      .or(eligible.where(label_id: current_user.id))
  end

  def load_track_for_player
    base_track = visible_tracks_scope
      .friendly
      .with_attached_cover
      .includes(:artists, :playlists, :kma_artist_profiles, user: { avatar_attachment: :blob })
      .find(params[:id])

    if current_user.present?
      User.track_preloaded_by_user(
        current_user_id: current_user.id,
        user: base_track.user
      ).for_tenant.find(base_track.id)
    else
      User.track_preloaded_by_user_n(user: base_track.user).for_tenant.find(base_track.id)
    end
  end
end
