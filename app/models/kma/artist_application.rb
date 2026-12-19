module Kma
  class ArtistApplication < ApplicationRecord
    self.table_name = "kma_artist_applications"

    STATUSES = %w[submitted under_review needs_information accepted declined withdrawn].freeze

    belongs_to :tenant
    belongs_to :applicant, class_name: "User", optional: true
    belongs_to :reviewed_by, class_name: "User", optional: true
    belongs_to :artist_profile, class_name: "Kma::ArtistProfile", optional: true

    validates :artist_name, :contact_name, :email, presence: true
    validates :status, inclusion: { in: STATUSES }
    validates :music_links, presence: true
    validate :accepted_application_must_link_profile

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

    def accept!(reviewer:, artist_profile:)
      authorize_reviewer!(reviewer)
      raise ArgumentError, "Artist profile must belong to the same tenant" unless artist_profile&.tenant_id == tenant_id

      update!(
        status: "accepted",
        artist_profile: artist_profile,
        reviewed_by: reviewer,
        reviewed_at: Time.current
      )
    end

    def decline!(reviewer:, notes:)
      authorize_reviewer!(reviewer)
      raise ArgumentError, "A reason is required" if notes.to_s.strip.blank?

      update!(status: "declined", review_notes: notes, reviewed_by: reviewer, reviewed_at: Time.current)
    end

    private

    def authorize_reviewer!(reviewer)
      return if reviewer&.admin? || reviewer&.membership_for(tenant)&.role.to_s.in?(%w[editor admin owner])

      raise ArgumentError, "A KMA editor or administrator is required"
    end

    def set_submitted_at
      self.submitted_at ||= Time.current
    end

    def accepted_application_must_link_profile
      return unless status == "accepted" && artist_profile.blank?

      errors.add(:artist_profile, "must be linked before an application is accepted")
    end
  end
end
