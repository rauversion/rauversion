require "rails_helper"

RSpec.describe "Reposts", type: :request do
  it "returns the new state and shows the listener's repost on the track" do
    track = create(:track, private: false)
    listener = create(:user, confirmed_at: Time.current)
    sign_in listener

    [true, false].each do |expected|
      post track_reposts_path(track), as: :json
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body.fetch("reposted")).to eq(expected)
      get track_path(track, format: :json)
      expect(response.parsed_body.dig("track", "reposted_by_current_user")).to eq(expected)
    end
  end
end
