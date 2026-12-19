require "uri"

module Kma
  class LegacyArtistClaim < ApplicationRecord
    self.table_name = "kma_legacy_artist_claims"

    STATUSES = %w[submitted under_review needs_information approved declined withdrawn].freeze

    belongs_to :tenant
    belongs_to :artist_profile, class_name: "Kma::ArtistProfile"
    belongs_to :claimant, class_name: "User", optional: true
    belongs_to :reviewed_by, class_name: "User", optional: true

    validates :claimant_name, :email, :relationship, :authority_statement, presence: true
    validates :email, format: { with: URI::MailTo::EMAIL_REGEXP }
    validates :status, inclusion: { in: STATUSES }
    validate :claim_profile_must_be_in_same_tenant

    before_validation :set_submitted_at, on: :create

    def start_review!(reviewer:)
      authorize_reviewer!(reviewer)
      update!(status: "under_review", reviewed_by: reviewer, reviewed_at: Time.current)
    end

    def request_information!(reviewer:, notes:)
      authorize_reviewer!(reviewer)
      raise ArgumentError, "Review notes are required" if notes.to_s.strip.blank?

      update!(status: "needs_information", review_notes: notes, reviewed_by: reviewer, reviewed_at: Time.current)
    end

    def approve!(reviewer:, verification_reference:)
      authorize_reviewer!(reviewer)
      reference = verification_reference.to_s.strip
      raise ArgumentError, "A verification evidence reference is required" if reference.blank?

      claimant_user = claimant || User.find_by(email: email)
      raise ArgumentError, "The claimant must have a KMA account before access can be granted" if claimant_user.blank?
      if artist_profile.claim_status == "claimed" && !artist_profile.managers.exists?(id: claimant_user.id)
        raise ArgumentError, "This artist profile already has a verified representative"
      end

      transaction do
        manager = artist_profile.profile_managers.find_or_initialize_by(user: claimant_user)
        manager.relationship = relationship
        manager.permission_level = "profile"
        manager.verified_at = Time.current
        manager.verified_by = reviewer
        manager.save!

        update!(
          claimant: claimant_user,
          status: "approved",
          reviewed_by: reviewer,
          reviewed_at: Time.current,
          verification_reference: reference
        )
        artist_profile.update!(claim_status: "claimed", verified_at: Time.current)
      end
    end

    def decline!(reviewer:, notes:)
      authorize_reviewer!(reviewer)
      raise ArgumentError, "A reason is required" if notes.to_s.strip.blank?

      transaction do
        update!(status: "declined", review_notes: notes, reviewed_by: reviewer, reviewed_at: Time.current)
        if artist_profile.claim_status == "claim_pending" &&
            artist_profile.legacy_claims.where(status: %w[submitted under_review needs_information]).none?
          artist_profile.update!(claim_status: "unclaimed")
        end
      end
    end

    private

    def authorize_reviewer!(reviewer)
      return if reviewer&.admin? || reviewer&.membership_for(tenant)&.role.to_s.in?(%w[editor admin owner])

      raise ArgumentError, "A KMA editor or administrator is required"
    end

    def set_submitted_at
      self.submitted_at ||= Time.current
    end

    def claim_profile_must_be_in_same_tenant
      return if artist_profile.blank? || tenant_id == artist_profile.tenant_id

      errors.add(:artist_profile, "must belong to the same tenant")
    end
  end
end
