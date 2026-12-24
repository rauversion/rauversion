require "ipaddr"

class IpBlock < ApplicationRecord
  CACHE_KEY = "ip_blocks/addresses/v1".freeze
  SHARED_CACHE = SolidCache::Store.new
  LOCAL_CACHE = ActiveSupport::Cache::MemoryStore.new(coder: nil)

  belongs_to :created_by, class_name: "User", optional: true

  normalizes :ip_address, with: ->(value) { canonical_ip(value) }
  normalizes :reason, with: ->(value) { value.strip.presence }

  validates :ip_address, presence: true, uniqueness: true
  validates :reason, length: { maximum: 250 }
  validate :prevent_self_block

  after_commit do
    Rails.error.handle(ActiveRecord::ActiveRecordError) { SHARED_CACHE.delete(CACHE_KEY) }
    LOCAL_CACHE.delete(CACHE_KEY)
  end

  def self.canonical_ip(value)
    address = value.to_s.strip
    return unless address.match?(/\A[0-9a-fA-F:.]{2,45}\z/)

    ip = IPAddr.new(address)
    ip.ipv4_mapped? ? ip.native.to_s : ip.to_s
  rescue IPAddr::InvalidAddressError
    nil
  end

  def self.blocked?(ip)
    # Bound staleness to five seconds across both layers, even if invalidation fails.
    addresses = LOCAL_CACHE.fetch(CACHE_KEY, expires_in: 2.seconds) { shared_addresses.to_set.freeze }
    addresses.any? && addresses.include?(canonical_ip(ip))
  end

  def self.shared_addresses
    cached = Rails.error.handle(ActiveRecord::ActiveRecordError) { SHARED_CACHE.read(CACHE_KEY) }
    return cached if cached

    addresses = pluck(:ip_address)
    Rails.error.handle(ActiveRecord::ActiveRecordError) do
      SHARED_CACHE.write(CACHE_KEY, addresses, expires_in: 3.seconds)
    end
    addresses
  end
  private_class_method :shared_addresses

  private

  def prevent_self_block
    if ip_address.present? && ip_address == self.class.canonical_ip(Current.ip_address)
      errors.add(:ip_address, :own_address)
    end
  end
end
