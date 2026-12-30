json.extract! product, :id, :slug, :title, :status, :price, :currency, :type, :category, :stock_quantity, :created_at, :updated_at
json.description sanitize(product.description, tags: %w[strong em])
json.formatted_price formatted_product_price(product.price, product.currency)
json.path user_product_path(product.user.username, product)
if product.is_a?(Products::ServiceProduct)
  json.extract! product, :service_kind, :booking_mode, :delivery_method, :duration_minutes
end

image = product.catalog_photos.first
json.has_cover image.present?
json.cover_url do
  if image
    json.small image.image_url(:small)
    json.medium image.image_url(:medium)
    json.large image.image_url(:large)
    json.store image.image_url(:store)
  end
end
json.user do
  json.partial! "users/user", user: product.user, show_full_name: true
end
