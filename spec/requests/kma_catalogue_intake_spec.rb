require "rails_helper"

RSpec.describe "KMA public catalogue intake", type: :request do
  let(:tenant) { Tenant.central }

  describe "POST /artist-applications" do
    it "accepts a public application without publishing music or granting an artist account" do
      expect {
        post "/artist-applications", params: {
          artist_application: {
            artist_name: "New East African Artist",
            contact_name: "Artist Contact",
            email: "artist@example.com",
            country: "Uganda",
            biography: "Independent recording artist.",
            rights_declaration: "I control or am authorised to submit these recordings.",
            music_links: ["https://example.com/demo"]
          }
        }, as: :json
      }.to change(Kma::ArtistApplication, :count).by(1)

      expect(response).to have_http_status(:created)
      application = Kma::ArtistApplication.order(:id).last
      expect(application.status).to eq("submitted")
      expect(application.artist_profile).to be_nil
    end

    it "rejects an application without music references" do
      post "/artist-applications", params: {
        artist_application: {
          artist_name: "New Artist",
          contact_name: "Contact",
          email: "contact@example.com",
          music_links: []
        }
      }, as: :json

      expect(response).to have_http_status(:unprocessable_entity)
    end
  end

  describe "POST /legacy-artist-claims" do
    it "accepts claims only for published artist profiles and leaves them pending verification" do
      profile = create(:kma_artist_profile, tenant: tenant, published_at: Time.current)

      expect {
        post "/legacy-artist-claims", params: {
          artist_slug: profile.slug,
          claim: {
            claimant_name: "Family Representative",
            email: "family@example.com",
            relationship: "Daughter",
            authority_statement: "I am authorised to represent the estate."
          }
        }, as: :json
      }.to change(Kma::LegacyArtistClaim, :count).by(1)

      expect(response).to have_http_status(:created)
      expect(profile.reload.claim_status).to eq("claim_pending")
      expect(Kma::LegacyArtistClaim.last.status).to eq("submitted")
    end

    it "does not accept claims against unpublished profiles" do
      profile = create(:kma_artist_profile, tenant: tenant, published_at: nil)

      post "/legacy-artist-claims", params: {
        artist_slug: profile.slug,
        claim: {
          claimant_name: "Family Representative",
          email: "family@example.com",
          relationship: "Daughter",
          authority_statement: "I am authorised to represent the estate."
        }
      }, as: :json

      expect(response).to have_http_status(:not_found)
      expect(Kma::LegacyArtistClaim.count).to eq(0)
    end
  end
  describe "public track access" do
    it "does not expose a new track while it awaits editorial review" do
      artist = create(:user)
      track = create(
        :track,
        tenant: tenant,
        user: artist,
        private: false,
        editorial_status: "pending_review",
        rights_status: "unverified"
      )

      get track_path(track, format: :json)

      expect(response).to have_http_status(:not_found)
    end

    it "does not expose a rights-held track even when it has a signed private URL" do
      artist = create(:user)
      track = create(
        :track,
        tenant: tenant,
        user: artist,
        private: true,
        editorial_status: "rights_hold",
        rights_status: "disputed"
      )

      get private_track_path(track.signed_id, format: :json)

      expect(response).to have_http_status(:not_found)
    end
  end

  describe "GET /artists" do
    it "lists published KMA artist profiles and not unpublished drafts" do
      published = create(:kma_artist_profile, tenant: tenant, display_name: "Published Heritage Artist", published_at: Time.current)
      create(:kma_artist_profile, tenant: tenant, display_name: "Unpublished Draft", published_at: nil)

      get "/artists.json", as: :json

      expect(response).to have_http_status(:ok)
      names = response.parsed_body.fetch("artists").map { |artist| artist.fetch("display_name") }
      expect(names).to include(published.display_name)
      expect(names).not_to include("Unpublished Draft")
    end
  end

  describe "GET /artists/:slug" do
    it "shows only recordings cleared for the public catalogue" do
      profile = create(:kma_artist_profile, tenant: tenant, published_at: Time.current)
      uploader = create(:user)
      available = create(:track, tenant: tenant, user: uploader, editorial_status: "approved", rights_status: "cleared")
      pending = create(:track, tenant: tenant, user: uploader, editorial_status: "pending_review", rights_status: "unverified")
      create(:kma_artist_profile_track, tenant: tenant, artist_profile: profile, track: available)
      create(:kma_artist_profile_track, tenant: tenant, artist_profile: profile, track: pending)

      get "/artists/#{profile.slug}.json", as: :json

      expect(response).to have_http_status(:ok)
      titles = response.parsed_body.fetch("tracks").map { |track| track.fetch("title") }
      expect(titles).to include(available.title)
      expect(titles).not_to include(pending.title)
    end
  end

  describe "signed KMA track media" do
    let(:audio_file) { fixture_file_upload("spec/fixtures/audio.mp3", "audio/mpeg") }

    it "uses a short-lived signed media route for track playback" do
      artist = create(:user)
      track = create(
        :track,
        tenant: tenant,
        user: artist,
        private: false,
        editorial_status: "approved",
        rights_status: "cleared"
      )
      track.mp3_audio.attach(audio_file)
      media_url = MediaStreamUrl.for(track.playback_media)

      expect(media_url).to include("/tracks/media/")
      get media_url

      expect(response).to have_http_status(:redirect)
    end

    it "rejects signed media requests after a track enters rights hold" do
      artist = create(:user)
      track = create(
        :track,
        tenant: tenant,
        user: artist,
        private: false,
        editorial_status: "rights_hold",
        rights_status: "disputed"
      )
      track.mp3_audio.attach(audio_file)
      signed_id = track.signed_id(purpose: :track_media, expires_in: 15.minutes)

      get track_media_path(signed_id, :mp3_audio)

      expect(response).to have_http_status(:not_found)
    end
  end

end
