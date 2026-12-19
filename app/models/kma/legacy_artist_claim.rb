module Kma
  class LegacyArtistClaim < ApplicationRecord
    self.table_name = "kma_legacy_artist_claims"

    STATUSES = %w[submitted under_review needs_information approved declined withdrawn].freeze

    belongs_to :tenant
    belongs_to :artist_profile, class_name: "Kma::ArtistProfile"
    belongs_to :claimant, class_name: "User", optional: true
    belongs_to :reviewed_by, class_name: "User", optional: true

    validates :claimant_name, :email, :relationship, :authority_statement, presence: true
    validates :status, inclusion: { in: STATUSES }
    validate :claim_profile_must_be_in_same_tenant

    before_validation :set_submitted_at, on: :create

    private

    def set_submitted_at
      self.submitted_at ||= Time.current
    end

    def claim_profile_must_be_in_same_tenant
      return if artist_profile.blank? || tenant_id == artist_profile.tenant_id

      errors.add(:artist_profile, "must belong to the same tenant")
    end
  end
end
