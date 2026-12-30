json.seo @seo_metadata
json.metadata do
  json.partial! "shared/pagination_metadata", collection: @courses
end
json.collection @courses do |course|
  json.extract! course, :id, :slug, :title, :category, :level, :duration, :instructor, :enrollment_type
  json.author course.user.display_name
  json.lesson_count @lesson_counts.fetch(course.id, 0)
  json.progress @progress[course.id]
  json.formatted_price formatted_product_price(course.price, course.currency) if course.paid_enrollment?
  json.thumbnail_url url_for(course.thumbnail.variant(resize_to_limit: [960, 960])) if course.thumbnail.attached?
end
