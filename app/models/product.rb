# app/models/product.rb
class Product < ApplicationRecord
  extend FriendlyId
  friendly_id :title, use: :slugged
  acts_as_paranoid

  self.inheritance_column = 'type'

  belongs_to :tenant
  belongs_to :user
  belongs_to :album, class_name: 'Playlist', optional: true, foreign_key: :playlist_id
  belongs_to :coupon, optional: true
  belongs_to :deleted_by, class_name: 'User', optional: true

  has_many :product_variants
  has_many :product_options
  has_many :product_images
  has_many :purchased_items, as: :purchased_item
  has_many :product_shippings
  has_many :product_purchase_items
  has_many :product_purchases, through: :product_purchase_items

  validates :title, presence: true
  validates :description, presence: true
  validates :currency, presence: true
  # validates :price, presence: true, numericality: { greater_than_or_equal_to: 0 }
  # validates :stock_quantity, presence: true, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  # validates :sku, presence: true, uniqueness: true
  validates :category, presence: true
  validates :status, presence: true
  validate :type_cannot_change, on: :update
  validate :album_belongs_to_tenant

  before_validation -> { self.tenant ||= Current.tenant }, on: :create

  attribute :visibility, :string
  attribute :name_your_price, :boolean
  attribute :quantity, :integer

  before_validation :normalize_currency

  enum :status, { 
    active: 'active', 
    inactive: 'inactive' 
    # sold_out: 'sold_out' 
  }, default: :inactive

  enum :condition, {
    new: 'new',
    like_new: 'like_new',
    excellent: 'excellent',
    very_good: 'very_good',
    good: 'good',
    fair: 'fair',
    poor: 'poor'
  }, prefix: true

  scope :for_tenant, ->(tenant = Current.tenant) { tenant.present? ? where(tenant_id: tenant.id) : none }
  scope :visibles, -> { for_tenant.where(status: 'active') }
  scope :active, -> { for_tenant.where(status: 'active') }
  scope :by_category, ->(category) { where(category: category) }
  # Courses have their own catalog. Filter before STI instantiates retired types.
  scope :storefront, -> {
    where(type: [nil, "Products::GearProduct", "Products::MusicProduct", "Products::MerchProduct",
                 "Products::AccessoryProduct", "Products::ServiceProduct"])
  }
  scope :catalog_cards, -> {
    includes(user: { avatar_attachment: :blob }, product_images: { image_attachment: :blob })
      .order(created_at: :desc, id: :desc)
  }

  accepts_nested_attributes_for :product_variants, allow_destroy: true
  accepts_nested_attributes_for :product_options, allow_destroy: true
  accepts_nested_attributes_for :product_images, allow_destroy: true
  accepts_nested_attributes_for :product_shippings, allow_destroy: true #, reject_if: :all_blank

  def edit_path(user)
    case type
    when "Products::MusicProduct"
      Rails.application.routes.url_helpers.edit_user_products_music_path(user.username, self)
    when "Products::GearProduct"
      Rails.application.routes.url_helpers.edit_user_products_gear_path(user.username, self)
    when "Products::MerchProduct"
      Rails.application.routes.url_helpers.edit_user_products_merch_path(user.username, self)
    when "Products::AccessoryProduct"
      Rails.application.routes.url_helpers.edit_user_products_accessory_path(user.username, self)
    when "Products::ServiceProduct"
      Rails.application.routes.url_helpers.edit_user_products_service_path(user.username, self)
    else
      Rails.application.routes.url_helpers.edit_user_product_path(user.username, self)
    end
  end

  def show_path(user = nil)
    case type
    when "Products::MusicProduct"
      Rails.application.routes.url_helpers.user_products_music_path(self.user.username, self)
    when "Products::GearProduct"
      Rails.application.routes.url_helpers.user_products_gear_path(self.user.username, self)
    when "Products::MerchProduct"
      Rails.application.routes.url_helpers.user_products_merch_path(self.user.username, self)
    when "Products::AccessoryProduct"
      Rails.application.routes.url_helpers.user_products_accessory_path(self.user.username, self)
    when "Products::ServiceProduct"
      Rails.application.routes.url_helpers.user_products_service_path(self.user.username, self)
    else
      Rails.application.routes.url_helpers.user_product_path(self.user.username, self)
    end
  end

  def self.ransackable_associations(auth_object = nil)
    ["album", "coupon", "product_images", "product_options", "product_purchase_items", "product_purchases", "product_shippings", "product_variants", "purchased_items", "user"]
  end

  def self.ransackable_attributes(auth_object = nil)
    ["category", "created_at", "currency", "description", "id", "id_value", "include_digital_album",
     "limited_edition", "limited_edition_count", "name_your_price", "playlist_id", 
     "price", "quantity", "shipping_begins_on", "shipping_days", 
     "shipping_within_country_price", "shipping_worldwide_price", "sku", "status", 
     "stock_quantity", "title", "updated_at", "user_id", "visibility",
     "service_kind", "booking_mode",
     "condition", "brand", "model", "year", "accept_barter"]
  end

  def main_image
    product_images.first
  end

  def catalog_photos
    product_images.select { |photo| photo.image.attached? && photo.image.variable? }
  end

  def available?
    active? && stock_quantity.to_i > 0
  end

  def normalized_currency
    currency.presence || "usd"
  end

  def destroy_with_audit!(actor:, reason: nil)
    update_columns(
      deleted_by_id: actor&.id,
      deletion_reason: reason.presence,
      updated_at: Time.current
    )
    destroy
  end

  def decrease_quantity(amount)
    return unless amount.positive?

    with_lock do
      new_quantity = stock_quantity - amount
      #if new_quantity >= 0
        update_column(:stock_quantity, new_quantity) if new_quantity >= 0
        update_column(:status, :sold_out) if new_quantity == 0
      #else
      #  raise ActiveRecord::RecordInvalid.new(self)
      # end
    end
  end

  private

  def normalize_currency
    self.currency = currency.to_s.downcase.presence || "usd"
  end

  def type_cannot_change
    return unless will_save_change_to_type?

    errors.add(:type, :immutable)
  end

  private

  def album_belongs_to_tenant
    return if album.blank? || album.tenant_id == tenant_id

    errors.add(:album, "must belong to the same tenant")
  end
end
