module Kma
  class ArtistProfileTrack < ApplicationRecord
    self.table_name = "kma_artist_profile_tracks"

    ROLES = %w[primary_artist featured_artist contributor].freeze

    belongs_to :tenant
    belongs_to :artist_profile, class_name: "Kma::ArtistProfile"
    belongs_to :track

    validates :role, inclusion: { in: ROLES }
    validates :track_id, uniqueness: { scope: :artist_profile_id }
    validate :linked_records_belong_to_same_tenant

    private

    def linked_records_belong_to_same_tenant
      errors.add(:artist_profile, "must belong to the same tenant") if artist_profile.present? && artist_profile.tenant_id != tenant_id
      errors.add(:track, "must belong to the same tenant") if track.present? && track.tenant_id != tenant_id
    end
  end
end
