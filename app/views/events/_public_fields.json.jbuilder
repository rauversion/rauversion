json.extract! event, :id, :slug, :title, :state, :timezone, :event_start, :event_ends, :online
json.event_zone resolved_event_timezone(event.timezone).tzinfo.name
json.private event.private?
json.location_hidden !!event.hide_location_until_purchase
unless event.hide_location_until_purchase
  json.extract! event, :venue, :location, :street, :street_number, :lat, :lng, :country, :city, :province, :postal
end

json.extract! event, :age_requirement, :event_capacity, :event_capacity_limit, :eticket, :will_call
json.has_cover event.cover.attached?
json.cover_url do
  { small: 100, medium: 480, large: 1200 }.each do |size, width|
    json.set! size, event.cover.attached? ? url_for(event.cover.variant(resize_to_limit: [width, width])) : AlbumsHelper.default_image_sqr
  end
end

json.author do
  json.partial! "users/user", user: event.user, show_full_name: true
end
