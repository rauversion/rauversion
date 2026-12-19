class MediaStreamUrl
  def self.for(attachment, only_path: true, proxy: false)
    return unless attachment&.attached?

    if attachment.respond_to?(:record) && attachment.record.is_a?(Track)
      signed_track_id = attachment.record.signed_id(purpose: :track_media, expires_in: 15.minutes)
      helper = Rails.application.routes.url_helpers
      route = only_path ? :track_media_path : :track_media_url
      return helper.public_send(route, signed_track_id, attachment.name)
    end

    blob = attachment.blob
    route = if proxy
      only_path ? :rails_storage_proxy_path : :rails_storage_proxy_url
    else
      only_path ? :rails_storage_redirect_path : :rails_storage_redirect_url
    end

    Rails.application.routes.url_helpers.public_send(
      route,
      blob,
      only_path: only_path,
      disposition: "inline"
    )
  end
end
