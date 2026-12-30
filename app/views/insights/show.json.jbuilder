json.period @period
json.stats do
  json.plays @series.values.sum
  json.listeners @events.distinct.count(:user_id)
  json.tracks @events.distinct.count(:track_id)
  json.countries @countries.distinct.count(:country)
end

json.chart_data @series.map { |day, count| { day: day, count: count } }

json.top_tracks Track.top_tracks(@user.id).merge(@events) do |track|
  json.extract! track, :id, :slug, :title, :count
  json.cover_url do
    json.small track.cover_url(:small)
    json.medium track.cover_url(:medium)
  end
end

json.top_listeners Track.top_listeners(@user.id).merge(@events) do |listener|
  json.extract! listener, :id, :username, :display_name, :count
  json.avatar_url do
    json.small listener.avatar_url(:small)
    json.medium listener.avatar_url(:medium)
  end
end

json.top_countries Track.top_countries(@user.id).merge(@countries) do |location|
  json.country location.country
  json.count location.count
  json.flag_url "https://flagcdn.com/w40/#{location.country.downcase}.png" if location.country.match?(/\A[a-z]{2}\z/i)
end
