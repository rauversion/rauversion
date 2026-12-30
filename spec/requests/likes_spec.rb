require "rails_helper"

RSpec.describe "Likes", type: :request do
  describe "POST /tracks/:track_id/likes" do
    let(:track) { create(:track, user: create(:user, role: :artist)) }
    let(:endpoint) { "/tracks/#{track.slug}/likes" }

    it "requires a signed-in listener" do
      post endpoint, as: :json
      expect(response).to have_http_status(:unauthorized)
    end

    it "adds a track to Saved and removes it from both Saved and the player on a second click" do
      sign_in create(:user, confirmed_at: Time.current)

      post endpoint, as: :json
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body.fetch("liked")).to be(true)

      get "/api/v1/me/liked_tracks"
      expect(response.parsed_body.dig("liked_playlist", "track_ids")).to eq([track.id])
      expect(response.parsed_body.fetch("collection").first).to include(
        "id" => track.id, "has_cover" => false, "preview_enabled" => false
      )

      get "/player.json", params: { id: track.id }
      expect(response.parsed_body.dig("track", "liked_by_current_user")).to be(true)

      post endpoint, as: :json
      expect(response.parsed_body.fetch("liked")).to be(false)
      get "/api/v1/me/liked_tracks"
      expect(response.parsed_body.dig("liked_playlist", "track_ids")).to eq([])
      get "/player.json", params: { id: track.id }
      expect(response.parsed_body.dig("track", "liked_by_current_user")).to be(false)
    end
  end
end
