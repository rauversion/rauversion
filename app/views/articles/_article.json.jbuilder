json.extract! article, :id, :slug, :title, :excerpt, :created_at, :updated_at, :state, :reading_time, :tags
json.teaser article_teaser(article)
json.reading_minutes article_minutes(article)
json.cover_url do
  if article.cover.attached?
    json.small article.cover_url(:small)
    json.medium article.cover_url(:medium)
    json.horizontal article.cover_url(:horizontal)
    json.large rails_storage_proxy_url(article.cover.variant(resize_to_limit: [1600, 1200]))
  else
    %i[small medium horizontal large].each { |size| json.set! size, AlbumsHelper.default_image_sqr }
  end
end
json.artwork_url article_lead_image(article) unless article.cover.attached?

if article.category
  json.category do
    json.extract! article.category, :id, :name, :slug, :section_key
  end
end
json.author do
  json.partial! "users/user", user: article.user, show_full_name: true
end
