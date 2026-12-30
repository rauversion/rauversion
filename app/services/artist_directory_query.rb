class ArtistDirectoryQuery
  def self.call(term: nil, category: nil, catalog: false)
    artists = User.artists_for
    if catalog
      # An active label can publish music while managing the site under a
      # different membership role. Only include labels with public profiles.
      labels = User.for_tenant.where(memberships: { role: Membership::CONTENT_ROLES })
        .where(label: true, role: %w[artist admin], id: Track.published.select(:user_id))
      artists = artists.or(labels).where(id: TenantProfile.for_tenant.where.not(username: nil).select(:user_id))
    end
    artists = artists.where(featured: true) if category == "featured"
    artists = artists.where(label: true) if category == "labels"

    if term.present?
      profiles = TenantProfile.for_tenant.where(
        "username ILIKE :q OR display_name ILIKE :q OR first_name ILIKE :q OR last_name ILIKE :q " \
        "OR bio ILIKE :q OR city ILIKE :q OR country ILIKE :q",
        q: "%#{User.sanitize_sql_like(term.strip.delete_prefix("@"))}%"
      )
      artists = artists.where(id: profiles.select(:user_id))
    end

    tracks = Track.published.where("tracks.user_id = users.id").select("COUNT(*)")
    followers = Follow.where(followable_type: "User", follower_type: "User")
      .where("follows.followable_id = users.id").select("COUNT(*)")
    artists = artists.with_attached_avatar.select(
      "users.*", "(#{tracks.to_sql}) AS tracks_count", "(#{followers.to_sql}) AS followers_count"
    )
    artists = artists.order("tracks_count DESC", "followers_count DESC") if catalog
    artists.order(id: :desc)
  end
end
