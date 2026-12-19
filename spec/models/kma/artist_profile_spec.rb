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
  it "verifies a legacy representative but grants profile access only" do
    profile = create(:kma_artist_profile, tenant: tenant)
    claimant = create(:user)
    reviewer = create(:admin_user)
    claim = create(
      :kma_legacy_artist_claim,
      tenant: tenant,
      artist_profile: profile,
      claimant: claimant,
      email: claimant.email
    )

    claim.approve!(reviewer: reviewer, verification_reference: "ESTATE-VERIFICATION-2026-004")

    manager = profile.profile_managers.find_by!(user: claimant)
    expect(manager.permission_level).to eq("profile")
    expect(manager.verified_at).to be_present
    expect(manager.verified_by).to eq(reviewer)
    expect(profile.reload.claim_status).to eq("claimed")
    expect(claim.reload.status).to eq("approved")
    expect(claim.verification_reference).to eq("ESTATE-VERIFICATION-2026-004")
  end

  it "connects a recording to an artist identity without requiring an artist user account" do
    profile = create(:kma_artist_profile, tenant: tenant, life_status: "deceased")
    uploader = create(:user)
    track = create(:track, tenant: tenant, user: uploader, editorial_status: "approved", rights_status: "cleared")
    create(:kma_artist_profile_track, tenant: tenant, artist_profile: profile, track: track)

    expect(profile.reload.tracks).to contain_exactly(track)
    expect(track.reload.kma_artist_profiles).to contain_exactly(profile)
  end

  it "rejects recording credits that cross tenant boundaries" do
    profile = create(:kma_artist_profile, tenant: tenant)
    other_tenant = create(:tenant)
    uploader = create(:user)
    track = create(:track, tenant: other_tenant, user: uploader)

    credit = build(:kma_artist_profile_track, tenant: tenant, artist_profile: profile, track: track)

    expect(credit).not_to be_valid
    expect(credit.errors[:track]).to include("must belong to the same tenant")
  end

end
