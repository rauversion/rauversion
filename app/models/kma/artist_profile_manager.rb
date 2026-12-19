module Kma
  class ArtistProfileManager < ApplicationRecord
    self.table_name = "kma_artist_profile_managers"

    belongs_to :artist_profile, class_name: "Kma::ArtistProfile"
    belongs_to :user
    belongs_to :verified_by, class_name: "User", optional: true

    validates :relationship, presence: true
    validates :permission_level, inclusion: { in: %w[profile catalogue] }
    validates :user_id, uniqueness: { scope: :artist_profile_id }
    validate :catalogue_permission_requires_verification

    private

    def catalogue_permission_requires_verification
      return unless permission_level == "catalogue" && verified_at.blank?

      errors.add(:permission_level, "requires verified authority")
    end
  end
end
