require "rails_helper"

RSpec.describe "Homes", type: :request do
  describe "GET /" do
    it "sets the locale based on the locale parameter" do
      get root_path(locale: :es)
      expect(I18n.locale).to eq(:es)
    end

    it "sets the locale based on the locale cookie if no parameter is passed" do
      cookies[:locale] = :es
      get root_path
      expect(I18n.locale).to eq(:es)
    end

    it "sets the locale to the default locale if no parameter or cookie is present" do
      get root_path
      expect(I18n.locale).to eq(I18n.default_locale)
    end

    it "bootstraps the tenant theme for the global React shell" do
      get root_path

      expect(response.body).to include("TENANT_THEME")
      expect(response.body).to include("registry:theme")
      expect(response.body).to include("rauversion-gallery")
    end

    it "stores the locale in a cookie if a parameter is passed" do
      get root_path(locale: :es)
      expect(cookies[:locale]).to eq("es")
    end
  end

  describe "GET /home.json" do
    it "returns the tenant storefront template and shadcn theme" do
      get "/home.json"

      expect(response).to have_http_status(:success)
      tenant = JSON.parse(response.body).fetch("tenant")

      expect(tenant).to include("name" => "Rauversion", "central" => true)
      expect(tenant.dig("settings", "template")).to eq("amplifier")
      expect(tenant.dig("settings", "theme_schema", "type")).to eq("registry:theme")
      expect(tenant.dig("settings", "theme_schema", "name")).to eq("rauversion-gallery")
    end
  end

  describe "GET /home/gallery.json" do
    it "includes pagination even when there are no releases" do
      get "/home/gallery.json"
      expect(response.parsed_body.fetch("tracks")).to eq([])
      expect(response.parsed_body.fetch("metadata")).to include("total_count" => 0, "next_page" => nil)
    end

    it "pages the latest four public songs without mixing in other storefronts or formats" do
      artist = create(:user, role: :artist)
      tracks = create_list(:track, 5, user: artist)
      create(:track, user: artist, private: true)
      create(:track, user: artist, podcast: true)
      create(:track, user: artist, dj_set: true)
      create(:track, user: artist, tenant: create(:tenant))

      get "/home/gallery.json"
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body.fetch("tracks").pluck("id")).to eq(tracks.reverse.take(4).map(&:id))
      expect(response.parsed_body.fetch("tracks").first).to include("has_cover" => false)
      expect(response.parsed_body.fetch("metadata")).to include("next_page" => 2, "total_count" => 5)

      get "/home/gallery.json", params: { page: 2 }
      expect(response.parsed_body.fetch("tracks").pluck("id")).to eq([tracks.first.id])
    end
  end

  describe "GET /home/spotlight.json" do
    it "prioritizes curated records and fills open slots with public albums and EPs" do
      featured = create(:playlist, playlist_type: "album", editor_choice_position: 1)
      recent = create(:playlist, playlist_type: "ep")
      create(:playlist, playlist_type: "album", private: true)
      create(:playlist, playlist_type: "album", tenant: create(:tenant))
      create(:playlist, playlist_type: "playlist")

      get "/home/spotlight.json"
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body.fetch("collection").pluck("id")).to eq([featured.id, recent.id])
    end
  end

  describe "GET /home/artists.json" do
    it "returns artist names without unqueried track and follower counts" do
      artist = create(:user, role: :artist, username: "synth-hero", first_name: "Synth", last_name: "Hero")

      get "/home/artists.json"

      expect(response).to have_http_status(:ok)
      card = response.parsed_body.fetch("collection").find { |item| item["id"] == artist.id }
      expect(card).to include("username" => "synth-hero", "display_name" => "synth-hero", "full_name" => "Synth Hero")
      expect(card).not_to have_key("tracks_count")
      expect(card).not_to have_key("followers_count")
    end
  end

  describe "GET /home/events.json" do
    let!(:user) { create(:user) }
    let!(:published_event) { create(:event, user: user, state: 'published', event_start: 1.day.from_now) }
    let!(:draft_event) { create(:event, user: user, state: 'draft', event_start: 1.day.from_now) }
    let!(:past_event) { create(:event, user: user, state: 'published', event_start: 1.day.ago) }
    let!(:other_tenant_event) do
      create(
        :event,
        tenant: create(:tenant),
        user: user,
        state: 'published',
        event_start: 2.days.from_now
      )
    end

    it "returns published and upcoming events" do
      get "/home/events.json"
      expect(response).to have_http_status(:success)
      json_response = JSON.parse(response.body)
      expect(json_response["collection"]).to be_present
      expect(json_response["collection"].length).to eq(1)
      expect(json_response["collection"].first["id"]).to eq(published_event.id)
      expect(json_response["collection"].map { |event| event["id"] }).not_to include(other_tenant_event.id)
    end
  end
end
