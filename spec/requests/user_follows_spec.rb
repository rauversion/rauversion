require "rails_helper"

RSpec.describe "UserFollows", type: :request do
  describe "POST /:username/follows.json" do
    let(:artist) { create(:user, role: :artist, username: "panel-artist", confirmed_at: Time.current) }
    let(:endpoint) { "/#{artist.username}/follows.json" }

    it "requires a signed-in listener" do
      post endpoint, as: :json
      expect(response).to redirect_to(new_user_session_path(format: :json))
    end

    it "keeps the track panel's follower count and the listener's library in sync" do
      sign_in create(:user, confirmed_at: Time.current)

      post endpoint, as: :json
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to include("is_following" => true, "following_count" => 1)

      get "/api/v1/me/music_library", params: { filter: "artists" }
      expect(response.parsed_body.fetch("collection").pluck("entity_id")).to eq([artist.id])

      post endpoint, as: :json
      expect(response.parsed_body).to include("is_following" => false, "following_count" => 0)

      get "/api/v1/me/music_library", params: { filter: "artists" }
      expect(response.parsed_body.fetch("collection")).to be_empty
    end
  end
end
