require "rails_helper"

RSpec.describe "Public events catalog", type: :request do
  let(:organizer) { create(:user, role: :artist) }

  def publish(title, start, **attributes)
    create(:event, user: organizer, state: "published", visibility: "public",
      title: title, timezone: "America/Santiago", event_start: start, event_ends: start + 2.hours, **attributes)
  end

  def catalog(**filters)
    get events_path(format: :json), params: { catalog: true, **filters }
    expect(response).to have_http_status(:ok)
    response.parsed_body
  end

  it "serves filtered links directly and keeps the catalog title and canonical URL" do
    get events_path, params: { type: "past", q: "fiesta" }
    expect(response).to have_http_status(:ok)
    expect(catalog.fetch("seo")).to include("title" => I18n.t("menu.events"), "url" => events_url)
  end

  it "orders live and upcoming events before the archive and excludes nonpublic events" do
    last_week = publish("Last week", 7.days.ago)
    yesterday = publish("Yesterday", 1.day.ago)
    now = publish("In progress", 1.hour.ago)
    tomorrow = publish("Tomorrow", 1.day.from_now)
    later = publish("Next week", 7.days.from_now)
    publish("Invitation", 1.day.from_now, visibility: "private")
    publish("Hidden", 1.day.from_now, visibility: "unlisted")
    publish("Draft", 1.day.from_now, state: "draft")
    publish("Another site", 1.day.from_now, tenant: create(:tenant))

    expect(catalog.fetch("collection").pluck("id")).to eq([now, tomorrow, later, yesterday, last_week].map(&:id))
    expect(catalog(period: "upcoming").fetch("collection").pluck("id")).to eq([now, tomorrow, later].map(&:id))
    expect(catalog(period: "past").fetch("collection").pluck("id")).to eq([yesterday.id, last_week.id])
  end

  it "distinguishes the menu's event formats and combines them with period and search" do
    venue = publish("Venue", 1.day.from_now, online: nil)
    stream = publish("Stream", 1.day.from_now, online: true, streaming_service: { name: "zoom" })
    hybrid = publish("Dual", 1.day.from_now, online: false, streaming_service: { name: "mux" })
    publish("Dual", 1.day.ago, online: false, streaming_service: { name: "mux" })
    publish("Hidden", 1.day.from_now, visibility: "private", online: true)

    expect(catalog(mode: "physical").fetch("collection").pluck("id")).to eq([venue.id])
    expect(catalog(mode: "digital").fetch("collection").pluck("id")).to eq([stream.id])
    expect(catalog(mode: "hybrid", period: "upcoming", term: "Dual").fetch("collection").pluck("id")).to eq([hybrid.id])
    expect(catalog(mode: "hybrid", term: "Venue").fetch("collection")).to be_empty
  end

  it "searches public venues and cities and paginates the full archive" do
    events = 13.times.map { |i| publish("Set #{i}", (i + 1).days.ago, city: "Valdivia", venue: "Sala Norte") }
    first = catalog(term: "valdivia")
    expect(first.fetch("metadata")).to include("total_count" => 13, "next_page" => 2)
    expect(first.fetch("collection").pluck("id")).to eq(events.first(12).map(&:id))
    last = catalog(term: "sala", page: 2)
    expect(last.fetch("collection").pluck("id")).to eq([events.last.id])
    expect(last.fetch("metadata")).to include("next_page" => nil)
  end

  it "withholds hidden locations from the directory, home, search and detail" do
    event = publish("Private venue", 2.days.from_now, hide_location_until_purchase: true, venue: "Secret hall", city: "Temuco")
    expect(catalog(term: "temuco").fetch("collection")).to be_empty
    expect(catalog(term: "Secret hall").dig("metadata", "total_count")).to eq(0)
    items = [catalog.fetch("collection").first]
    get events_path(format: :json)
    items << response.parsed_body.fetch("events").first
    get "/home/events.json"
    items << response.parsed_body.fetch("collection").first
    get event_path(event, format: :json)
    items << response.parsed_body
    items.each do |item|
      expect(item).to include("location_hidden" => true, "event_zone" => "America/Santiago")
      expect(item.keys & %w[venue location street street_number city country postal province lat lng]).to be_empty
    end
    [events_path, event_path(event)].each do |path|
      get path, headers: { "Turbo-Frame" => "content" }
      expect(response).to have_http_status(:ok)
      expect(response.body).to include(event.title)
      expect(response.body).not_to include(event.venue)
      expect(response.body).not_to include(event.city)
    end
  end
end
