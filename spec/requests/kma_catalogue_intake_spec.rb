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
end
