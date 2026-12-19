FactoryBot.define do
  factory :kma_artist_profile, class: "Kma::ArtistProfile" do
    association :tenant
    sequence(:display_name) { |number| "KMA Artist #{number}" }
    life_status { "unknown" }
    catalogue_tier { "heritage" }
    claim_status { "unclaimed" }
    metadata { {} }
  end

  factory :kma_artist_profile_track, class: "Kma::ArtistProfileTrack" do
    association :tenant
    association :artist_profile, factory: :kma_artist_profile
    association :track
    role { "primary_artist" }
    position { 0 }
  end

  factory :kma_artist_profile_manager, class: "Kma::ArtistProfileManager" do
    association :artist_profile, factory: :kma_artist_profile
    association :user
    relationship { "artist representative" }
    permission_level { "profile" }
  end

  factory :kma_artist_application, class: "Kma::ArtistApplication" do
    association :tenant
    artist_name { "Applicant Artist" }
    contact_name { "Applicant Contact" }
    sequence(:email) { |number| "applicant-#{number}@example.com" }
    music_links { ["https://example.com/music"] }
    status { "submitted" }
  end

  factory :kma_legacy_artist_claim, class: "Kma::LegacyArtistClaim" do
    association :tenant
    association :artist_profile, factory: :kma_artist_profile
    claimant_name { "Family Representative" }
    sequence(:email) { |number| "claimant-#{number}@example.com" }
    relationship { "family representative" }
    authority_statement { "I am authorised to represent the artist's estate." }
    status { "submitted" }
  end
end
