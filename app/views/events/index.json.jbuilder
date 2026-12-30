json.events @events do |event|
  json.partial! "events/event_card", event: event
end

json.past_events @past_events do |event|
  json.partial! "events/event_card", event: event
end

json.total_count @events.total_count
json.current_page @events.current_page
json.total_pages @events.total_pages
