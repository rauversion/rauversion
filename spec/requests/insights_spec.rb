require "rails_helper"

RSpec.describe "Artist insights", type: :request do
  include ActiveSupport::Testing::TimeHelpers

  let(:artist) { create(:user, confirmed_at: Time.current) }
  let(:listener) { create(:user) }
  let(:track) { create(:track, user: artist) }

  before { sign_in artist }

  it "renders the artist dashboard and the existing profile URL" do
    ["/insights", "/#{artist.username}/insights"].each do |path|
      get path
      expect(response).to be_successful
      expect(response.body).to include("react-root")
    end
  end

  it "keeps the daily totals, series and rankings on the same calendar days" do
    travel_to Time.zone.local(2026, 3, 15, 12) do
      attrs = { resource_profile_id: artist.id, track: track, user: listener, country: "CL" }
      create(:listening_event, **attrs, created_at: 29.days.ago.beginning_of_day)
      create(:listening_event, **attrs)
      create(:listening_event, resource_profile_id: artist.id, country: nil)
      create(:listening_event, **attrs, created_at: 30.days.ago, country: "BR")
      create(:listening_event, resource_profile_id: listener.id, country: "US")

      get "/insights.json", params: { period: "30d" }
      expect(response).to be_successful
      data = response.parsed_body
      expect(data.fetch("stats")).to eq("plays" => 3, "listeners" => 1, "tracks" => 1, "countries" => 1)
      expect(data.fetch("chart_data").length).to eq(30)
      expect(data.fetch("chart_data").first["count"]).to eq(1)
      expect(data.fetch("chart_data").last["count"]).to eq(2)
      expect(data.fetch("top_tracks").first).to include("slug" => track.slug, "count" => 2)
      expect(data.fetch("top_listeners").first).to include("username" => listener.username, "count" => 2)
      expect(data.fetch("top_countries").pluck("country", "count")).to eq([["CL", 2]])
    end
  end

  it "includes the current month and reports zeroes for periods with no events" do
    create(:listening_event, resource_profile_id: artist.id, created_at: 9.months.ago)
    create(:listening_event, resource_profile_id: artist.id, created_at: 12.months.ago)

    get "/#{artist.username}/insights.json", params: { period: "6m" }
    expect(response.parsed_body.fetch("chart_data").length).to eq(6)
    expect(response.parsed_body.dig("stats", "plays")).to be_zero
    expect(response.parsed_body.fetch("top_countries")).to be_empty

    get "/insights.json", params: { period: "unknown" }
    expect(response.parsed_body.fetch("chart_data").length).to eq(12)
    expect(response.parsed_body.dig("stats", "plays")).to eq(1)
  end

  it "requires a signed-in account" do
    sign_out artist
    get "/insights"
    expect(response).to redirect_to(new_user_session_path)
  end
end
