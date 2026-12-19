class TrackMediaController < ApplicationController
  ALLOWED_ATTACHMENTS = %w[audio mp3_audio video video_web].freeze

  def show
    track = Track.find_signed!(params[:signed_track_id], purpose: :track_media)
    raise ActiveRecord::RecordNotFound unless track.tenant_id == Current.tenant.id
    raise ActiveRecord::RecordNotFound if track.playback_blocked?

    attachment_name = params[:attachment_name].to_s
    raise ActiveRecord::RecordNotFound unless ALLOWED_ATTACHMENTS.include?(attachment_name)

    attachment = track.public_send(attachment_name)
    raise ActiveRecord::RecordNotFound unless attachment.attached?

    response.headers["Cache-Control"] = "private, no-store"
    redirect_to attachment.blob.url(expires_in: 2.minutes, disposition: :inline), allow_other_host: true
  rescue ActiveRecord::RecordNotFound, ActiveSupport::MessageVerifier::InvalidSignature
    head :not_found
  end
end
