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

    private

    def set_submitted_at
      self.submitted_at ||= Time.current
    end

    def accepted_application_must_link_profile
      return unless status == "accepted" && artist_profile.blank?

      errors.add(:artist_profile, "must be linked before an application is accepted")
    end
  end
end
