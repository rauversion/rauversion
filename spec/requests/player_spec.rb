require "rails_helper"

RSpec.describe "Players", type: :request do
  describe "GET /player/tracklist.json" do
    it "returns queue rows in playback order, skipping unavailable tracks" do
      artist = create(:user, role: :artist)
      first = create(:track, user: artist, private: false, title: "First")
      second = create(:track, user: artist, private: false, title: "Second")
      second.mp3_audio.attach(
        io: StringIO.new("queue audio"), filename: "second.mp3", content_type: "audio/mpeg",
        metadata: { playback_signature: second.playback_signature, duration: 205, analyzed: true }
      )

      get "/player/tracklist.json", params: { ids: [second.id, -1, first.id] }

      expect(response).to have_http_status(:ok)
      rows = response.parsed_body.fetch("tracks")
      expect(rows.pluck("id")).to eq([second.id, first.id])
      expect(rows.first).to include("title" => "Second", "duration" => 205, "has_cover" => false)
      expect(rows.first.dig("user", "username")).to eq(artist.username)
    end
  end

  describe "GET /player.json" do
    let(:artist) { create(:user, confirmed_at: Time.current, role: :artist) }
    let(:listener) { create(:user, confirmed_at: Time.current) }
    let!(:track) { create(:track, user: artist, private: false, title: "Player Track") }
    let!(:like) do
      Like.create!(
        liker_type: "User",
        liker_id: listener.id,
        likeable_type: "Track",
        likeable_id: track.id
      )
    end

    before do
      track.video.attach(
        io: StringIO.new("fake-video"),
        filename: "player-clip.mp4",
        content_type: "video/mp4"
      )
      track.video_web.attach(
        io: StringIO.new("fake-video-web"),
        filename: "player-clip-web.mp4",
        content_type: "video/mp4"
      )
    end

    it "returns public player metadata for guests without user like state" do
      get "/player.json", params: { id: track.id }

      expect(response).to have_http_status(:ok)

      json = JSON.parse(response.body)

      expect(json.fetch("track")).to include(
        "id" => track.id,
        "slug" => track.slug,
        "has_cover" => false,
        "peaks" => [],
        "likes_count" => 1,
        "like_id" => false,
        "liked_by_current_user" => false
      )
      expect(json.dig("track", "video_url")).to include("player-clip-web.mp4")
    end

    it "sends a bounded waveform with the largest amplitude of each interval" do
      create(:track_peak, track: track, data: [-0.9876, 0.1] + Array.new(286, 0.5))
      get "/player.json", params: { id: track.id }
      expect(response.parsed_body.dig("track", "peaks")).to eq([0.988] + Array.new(143, 0.5))
    end

    it "returns player metadata with the current user's like state" do
      sign_in listener

      get "/player.json", params: { id: track.id }

      expect(response).to have_http_status(:ok)

      json = JSON.parse(response.body)

      expect(json.fetch("track")).to include(
        "id" => track.id,
        "slug" => track.slug,
        "likes_count" => 1,
        "like_id" => true,
        "liked_by_current_user" => true
      )
    end

    it "provides a same-origin fallback for analysing audio when storage blocks CORS" do
      track.mp3_audio.attach(
        io: File.open(Rails.root.join("spec/fixtures/audio.mp3")),
        filename: "player-audio.mp3",
        content_type: "audio/mpeg"
      )

      get "/player.json", params: { id: track.id }

      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body).fetch("track")
      expect(json.fetch("audio_url")).to include("/rails/active_storage/blobs/redirect/")
      expect(json.fetch("audio_proxy_url")).to start_with("/rails/active_storage/blobs/proxy/")
      expect(json.fetch("audio_proxy_url")).to include("player-audio.mp3")

      get json.fetch("audio_proxy_url"), headers: { "Range" => "bytes=0-15" }
      expect(response).to have_http_status(:partial_content)
      expect(response.body.bytesize).to eq(16)
    end
  end
end
