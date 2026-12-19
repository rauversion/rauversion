require "rails_helper"

RSpec.describe Kma::ArtistProfile, type: :model do
  let(:tenant) { create(:tenant) }

  it "supports a historical artist profile without a user account" do
    profile = create(
      :kma_artist_profile,
      tenant: tenant,
      display_name: "A Heritage Artist",
      life_status: "deceased"
    )

    expect(profile.slug).to eq("a-heritage-artist")
    expect(profile.life_status).to eq("deceased")
    expect(profile.managers).to be_empty
  end

  it "only includes explicitly published profiles in the public scope" do
    published = create(:kma_artist_profile, tenant: tenant, published_at: Time.current)
    create(:kma_artist_profile, tenant: tenant, published_at: nil)

    expect(described_class.published).to contain_exactly(published)
  end

  it "does not grant catalogue permissions to an unverified manager" do
    profile = create(:kma_artist_profile, tenant: tenant)
    manager = create(:user)

    link = build(
      :kma_artist_profile_manager,
      artist_profile: profile,
      user: manager,
      relationship: "family representative",
      permission_level: "catalogue"
    )

    expect(link).not_to be_valid
    expect(link.errors[:permission_level]).to include("requires verified authority")
  end

  it "requires an accepted application to link an artist profile" do
    application = build(
      :kma_artist_application,
      tenant: tenant,
      status: "accepted",
      artist_profile: nil
    )

    expect(application).not_to be_valid
    expect(application.errors[:artist_profile]).to include("must be linked before an application is accepted")
  end

  it "rejects a legacy claim against a profile in another tenant" do
    profile = create(:kma_artist_profile, tenant: tenant)
    other_tenant = create(:tenant)
    claim = build(
      :kma_legacy_artist_claim,
      tenant: other_tenant,
      artist_profile: profile
    )

    expect(claim).not_to be_valid
    expect(claim.errors[:artist_profile]).to include("must belong to the same tenant")
  end
end
