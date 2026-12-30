json.seo @seo_metadata if @seo_metadata
json.collection @articles, partial: "articles/article", as: :article

json.metadata do
  json.partial! "shared/pagination_metadata", collection: @articles
end

json.section @current_category.section_key if @current_category
json.categories (@categories || []).group_by(&:section_key).values do |categories|
  json.extract! categories.first, :id, :name, :slug, :section_key
  json.posts_count categories.sum(&:posts_count)
end

json.popular_tags @popular_tags || [] do |tag|
  json.tag tag.tag
  json.count tag.count
end
