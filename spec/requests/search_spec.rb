require "rails_helper"

RSpec.describe "Catalog search", type: :request do
  let(:artist) { create(:user, role: :artist, username: "acid-project", confirmed_at: Time.current) }

  def search(q, **options)
    post "/search", params: { q: q, **options }, as: :json
    expect(response).to have_http_status(:ok)
    response.parsed_body
  end

  it "keeps the three result groups empty for whitespace" do
    expect(search("  ")).to include("tracks" => [], "users" => [], "playlists" => [])
  end

  it "finds public music by the artist's local display name and returns directory data" do
    artist.tenant_profile_for.update!(display_name: "Acid Duo", city: "Santiago")
    track = create(:track, user: artist)
    hidden = create(:track, user: artist, private: true)
    album = create(:playlist, user: artist, private: false, playlist_type: "album")
    album.track_playlists.create!(track: track)
    album.track_playlists.create!(track: hidden)
    create(:playlist, user: artist, private: true)

    results = search("acid duo")
    expect(results.fetch("users").first).to include(
      "username" => artist.username, "display_name" => "Acid Duo", "city" => "Santiago",
      "tracks_count" => 1, "followers_count" => 0
    )
    expect(results.fetch("tracks").pluck("id")).to eq([track.id])
    expect(results.fetch("playlists").pluck("id")).to eq([album.id])
    expect(results.fetch("playlists").first).to include("playlist_type" => "album", "tracks_count" => 1)
    expect(results.dig("playlists", 0, "tracks").pluck("id")).to eq([track.id])
    expect(results.fetch("metadata").keys).to match_array(%w[users playlists tracks])
  end

  it "deduplicates tags and text while excluding private and other tenant results" do
    match = create(:track, title: "Solar wind", tags: ["solar"], user: artist)
    create(:track, private: true, tags: ["solar"], user: artist)
    create(:track, tenant: create(:tenant), title: "Solar", tags: ["solar"], user: artist)
    expect(search("solar").fetch("tracks").pluck("id")).to eq([match.id])
    expect(search("#solar").fetch("tracks").pluck("id")).to eq([match.id])
  end

  it "paginates a single result category independently" do
    tracks = create_list(:track, 13, genre: "breaks", user: artist)
    preview = search("breaks", per: 4)
    expect(preview.fetch("tracks").size).to eq(4)
    expect(preview.dig("metadata", "tracks", "total_count")).to eq(13)
    first = search("breaks", type: "tracks", per: 12)
    second = search("breaks", type: "tracks", per: 12, page: 2)
    expect(first.keys).to match_array(%w[tracks metadata])
    expect(first.dig("metadata", "tracks")).to include("total_count" => 13, "next_page" => 2)
    expect(first.fetch("tracks").pluck("id")).to eq(tracks.reverse.first(12).map(&:id))
    expect(second.fetch("tracks").pluck("id")).to eq([tracks.first.id])
    expect(second.dig("metadata", "tracks", "next_page")).to be_nil
  end
end
