module Kma
  class ArtistProfile < ApplicationRecord
    self.table_name = "kma_artist_profiles"

    LIFE_STATUSES = %w[living deceased unknown].freeze
    CATALOGUE_TIERS = %w[heritage established emerging].freeze
    CLAIM_STATUSES = %w[unclaimed claim_pending claimed disputed].freeze

    belongs_to :tenant
    has_many :profile_tracks, class_name: "Kma::ArtistProfileTrack", foreign_key: :artist_profile_id, dependent: :destroy
    has_many :tracks, through: :profile_tracks
    has_many :profile_managers,
      class_name: "Kma::ArtistProfileManager",
      foreign_key: :artist_profile_id,
      dependent: :destroy
    has_many :managers, through: :profile_managers, source: :user
    has_many :legacy_claims,
      class_name: "Kma::LegacyArtistClaim",
      foreign_key: :artist_profile_id,
      dependent: :restrict_with_exception
    has_many :applications,
      class_name: "Kma::ArtistApplication",
      foreign_key: :artist_profile_id,
      dependent: :nullify

    normalizes :slug, with: ->(value) { value.to_s.parameterize }
    validates :display_name, presence: true, length: { maximum: 160 }
    validates :slug, presence: true, uniqueness: { scope: :tenant_id }
    validates :life_status, inclusion: { in: LIFE_STATUSES }
    validates :catalogue_tier, inclusion: { in: CATALOGUE_TIERS }
    validates :claim_status, inclusion: { in: CLAIM_STATUSES }

    scope :published, -> { where.not(published_at: nil) }
    scope :heritage, -> { where(catalogue_tier: "heritage") }
    scope :living, -> { where(life_status: "living") }
    scope :deceased, -> { where(life_status: "deceased") }

    before_validation -> { self.tenant ||= Current.tenant }, on: :create
    before_validation :set_slug, if: -> { slug.blank? && display_name.present? }

    def published?
      published_at.present?
    end

    private

    def set_slug
      self.slug = display_name.parameterize
    end
  end
end
