json.seo @seo_metadata if @seo_metadata
json.collection @events do |event|
  json.partial! "events/event_card", event: event
end

json.metadata do
  json.partial! "shared/pagination_metadata", locals: { collection: @events }
end

json.total_count @events.total_count
json.current_page @events.current_page
json.total_pages @events.total_pages
