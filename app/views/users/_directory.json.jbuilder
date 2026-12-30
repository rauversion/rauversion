profiles = TenantProfile.for_tenant.where(user_id: artists.map(&:id)).index_by(&:user_id)
json.array! artists do |artist|
  profile = profiles[artist.id]
  json.extract! artist, :id, :role, :created_at, :featured, :label
  json.username profile&.username || artist.username
  json.name profile&.display_name
  json.initials profile&.display_name.to_s.split.map(&:first).join
  json.full_name [profile&.first_name, profile&.last_name].compact.join(" ")
  json.first_name profile&.first_name
  json.last_name profile&.last_name
  json.city profile&.city
  json.country profile&.country
  json.bio profile&.bio
  json.display_name profile&.display_name
  json.tracks_count artist[:tracks_count].to_i if artist.has_attribute?(:tracks_count)
  json.followers_count artist[:followers_count].to_i if artist.has_attribute?(:followers_count)
  json.avatar_url do
    json.small artist.avatar_url(:small)
    json.medium artist.avatar_url(:medium)
    json.large artist.avatar_url(:large)
  end
end
