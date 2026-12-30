json.seo @seo_metadata if @seo_metadata
json.collection @products, partial: "store/product", as: :product
json.metadata do
  if @showcase
    json.next_page nil
  else
    json.partial! "shared/pagination_metadata", collection: @products
  end
  json.category_counts @category_counts if @category_counts.present?
end
