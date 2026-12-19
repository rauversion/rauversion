module Kma
  class LegacyArtistClaimsController < ApplicationController
    def create
      profile = ArtistProfile.published.find_by(
        tenant: Current.tenant || Tenant.central,
        slug: params.require(:artist_slug).to_s.parameterize
      )

      unless profile
        return render json: {
          ok: false,
          error: "This artist profile is not available for claims."
        }, status: :not_found
      end

      claim = profile.legacy_claims.new(claim_params)
      claim.tenant = profile.tenant
      claim.claimant = current_user

      if claim.save
        profile.update!(claim_status: "claim_pending") if profile.claim_status == "unclaimed"

        render json: {
          ok: true,
          message: "Your claim has been received. KMA will verify your identity and authority before granting account access.",
          claim_id: claim.id,
          status: claim.status
        }, status: :created
      else
        render json: { ok: false, errors: claim.errors.to_hash(true) }, status: :unprocessable_entity
      end
    end

    private

    def claim_params
      params.require(:claim).permit(
        :claimant_name,
        :email,
        :relationship,
        :authority_statement
      )
    end
  end
end
