json.seo @seo_metadata
json.product do
  json.partial! "store/product", product: @product
  rich_text = %w[p br ul ol li strong em b i h2 h3 blockquote a]
  json.description sanitize(@product.description, tags: rich_text, attributes: %w[href])
  json.photos @product.catalog_photos do |photo|
    json.id photo.id
    json.url photo.image_url(:store)
    json.thumbnail photo.image_url(:medium)
    json.original url_for(photo.image)
  end

  if @product.is_a?(Products::ServiceProduct)
    json.extract! @product, :performance_format, :home_city, :home_country, :available_countries
    json.max_participants @product.max_participants if @product.education? || @product.classes?
    %i[what_to_expect prerequisites cancellation_policy technical_rider hospitality_rider price_notes].each do |field|
      json.set! field, sanitize(@product.public_send(field), tags: rich_text, attributes: %w[href])
    end
    json.service_price_rules @product.service_price_rules.active.ordered do |rule|
      json.extract! rule, :id, :name, :rule_type, :duration_minutes, :location_scope, :min_notice_days
      json.formatted_price formatted_product_price(rule.amount, rule.currency)
    end
  else
    json.extract! @product, :condition, :brand, :model, :year, :allow_pickup, :shipping_days, :accept_barter,
                  :include_digital_album, :limited_edition, :limited_edition_count
    json.barter_description @product.barter_description if @product.accept_barter
    json.shipping_options @product.product_shippings do |shipping|
      json.extract! shipping, :id, :country
      json.base_cost_formatted formatted_product_price(shipping.base_cost, @product.currency)
      json.additional_cost_formatted formatted_product_price(shipping.additional_cost, @product.currency)
    end
    if @product.is_a?(Products::MusicProduct) && @product.album && !@product.album.private?
      json.album do
        json.partial! "playlists/playlist", playlist: @product.album, show_tracks: true
      end
    end
  end
end
json.related @related, partial: "store/product", as: :product
