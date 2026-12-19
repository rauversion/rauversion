require "uri"

class User < ApplicationRecord
  NEWSLETTER_BROADCAST_RECIPIENT_LIMIT_DEFAULT = 1_000

  # Include default devise modules. Others available are:
  # :confirmable, :lockable, :timeoutable, :trackable and :omniauthable
  enum :role, { user: 'user', admin: 'admin', artist: 'artist' }
  
  validates :email, nondisposable: true
  
  devise :invitable, :database_authenticatable, :registerable,
    :recoverable, :rememberable, :validatable, :confirmable,
    :invitable, :omniauthable, :trackable, :lockable

  has_many :memberships, dependent: :destroy
  has_many :tenants, through: :memberships
  has_many :tenant_profiles, dependent: :destroy
  has_many :billed_tenant_subscriptions,
    class_name: "TenantSubscription",
    foreign_key: :subscriber_id,
    dependent: :restrict_with_exception

  after_create :create_initial_membership
  after_update :sync_legacy_role_to_central_membership,
    if: -> { saved_change_to_role? || saved_change_to_editor? }
  after_update :sync_username_to_tenant_profiles, if: :saved_change_to_username?

  has_many :participants
  has_many :conversations, through: :participants
  has_many :tracks
  has_many :kma_artist_profile_managers, class_name: "Kma::ArtistProfileManager", dependent: :destroy
  has_many :kma_artist_profiles, through: :kma_artist_profile_managers, source: :artist_profile
  has_many :kma_artist_applications, class_name: "Kma::ArtistApplication", foreign_key: :applicant_id, dependent: :nullify
  has_many :kma_legacy_artist_claims, class_name: "Kma::LegacyArtistClaim", foreign_key: :claimant_id, dependent: :nullify
  has_many :track_artists, dependent: :destroy
  has_many :featured_tracks, through: :track_artists, source: :track
  has_many :playlists
  has_many :editor_templates, dependent: :destroy
  has_many :email_templates, dependent: :destroy
  has_many :newsletter_contact_lists, class_name: "Newsletter::ContactList", dependent: :destroy
  has_many :newsletter_audiences, class_name: "Newsletter::Audience", dependent: :destroy
  has_many :newsletter_broadcasts, class_name: "Newsletter::Broadcast", dependent: :destroy
  has_many :releases
  has_many :reposts
  has_many :reposted_tracks, through: :reposts, source: :track
  has_many :track_comments
  has_many :posts
  has_many :photos
  has_many :listening_events
  has_many :invitations, class_name: to_s, as: :invited_by
  has_many :oauth_credentials
  has_one :mercado_pago_credentials, -> { where(provider: "mercado_pago") }, class_name: "OauthCredential"
  has_many :events
  has_many :event_hosts
  has_many :hosted_events, through: :event_hosts

  has_many :podcaster_hosts
  has_many :hosted_podcasts, through: :podcaster_hosts
  has_many :purchases
  has_many :comments
  has_one :podcaster_info
  has_many :products
  has_many :provider_service_bookings, class_name: 'ServiceBooking', foreign_key: :provider_id
  has_many :customer_service_bookings, class_name: 'ServiceBooking', foreign_key: :customer_id
  has_many :sent_service_booking_proposals, class_name: 'ServiceBookingProposal', foreign_key: :booker_id
  has_many :received_service_booking_proposals, class_name: 'ServiceBookingProposal', foreign_key: :artist_id
  has_many :coupons
  has_many :interest_alerts
  has_many :product_purchases
  
  has_many :courses
  has_one :press_kit, dependent: :destroy

  
  has_many :connected_accounts, foreign_key: :parent_id

  has_many :child_accounts, through: :connected_accounts, source: :user

  has_many :spotlights, autosave: true
  # has_many :spotlighted_tracks, through: :spotlight_tracks, source: :spotlight_tracks
  has_one_attached :profile_header
  has_one_attached :avatar

  has_many :user_links, dependent: :destroy
  accepts_nested_attributes_for :user_links, allow_destroy: true

  acts_as_followable
  acts_as_follower
  acts_as_liker
  acts_as_mentionable

  normalizes :username, with: -> username { username.parameterize }
  normalizes :display_name, with: -> display_name { display_name&.strip }
  normalizes :radio_stream_url, with: -> url { url&.strip }
  validates :username, uniqueness: { message: "Username already exists" }

  validates_presence_of :username, on: :update, message: "can't be blank"

  before_validation :sync_display_name_from_username

  include User::OmniAuthExtension

  store_attribute :notification_settings, :new_follower_email, :boolean, default: ->{true}
  store_attribute :notification_settings, :new_follower_app, :boolean, default: ->{true}
  store_attribute :notification_settings, :repost_of_your_post_email, :boolean, default: ->{true}
  store_attribute :notification_settings, :repost_of_your_post_app, :boolean, default: ->{true}
  store_attribute :notification_settings, :new_post_by_followed_user_email, :boolean
  store_attribute :notification_settings, :new_post_by_followed_user_app, :boolean
  store_attribute :notification_settings, :like_and_plays_on_your_post_app, :boolean, default: ->{true}
  store_attribute :notification_settings, :like_and_plays_on_your_post_email, :boolean, default: ->{true}
  store_attribute :notification_settings, :comment_on_your_post_email, :boolean, default: ->{true}
  store_attribute :notification_settings, :comment_on_your_post_app, :boolean, default: ->{true}
  store_attribute :notification_settings, :suggested_content_email, :boolean, default: ->{true}
  store_attribute :notification_settings, :suggested_content_app, :boolean, default: ->{true}
  store_attribute :notification_settings, :new_message_email, :boolean, default: ->{true}
  store_attribute :notification_settings, :new_message_app, :boolean, default: ->{true}

  store_attribute :settings, :hide_username_from_profile, :boolean
  store_attribute :settings, :pst_enabled, :boolean
  store_attribute :settings, :tbk_commerce_code, :string
  store_attribute :settings, :tbk_test_mode, :boolean
  store_attribute :settings, :can_send_newsletter, :boolean, default: false
  store_attribute :settings, :newsletter_broadcast_recipient_limit, :integer, default: NEWSLETTER_BROADCAST_RECIPIENT_LIMIT_DEFAULT
  store_attribute :settings, :mastering_allowed, :boolean, default: false
  store_attribute :settings, :radio_stream_url, :string


  store_attribute :social_links_settings, :email_sign_up, :boolean
 
  store_attribute :social_links_settings, :google_analytics_id, :string
  store_attribute :social_links_settings, :facebook_pixel_id, :string

  store_attribute :social_links_settings, :social_title, :string
  store_attribute :social_links_settings, :social_description, :text

  store_attribute :social_links_settings, :sensitive_content, :boolean, default: false
  store_attribute :social_links_settings, :age_restriction, :string

  accepts_nested_attributes_for :photos, allow_destroy: true
  accepts_nested_attributes_for :podcaster_info, allow_destroy: true

  validates :newsletter_broadcast_recipient_limit,
    numericality: { only_integer: true, greater_than: 0 },
    if: :can_send_newsletter
  validate :radio_stream_url_must_be_http

  scope :artists, -> { where(role: "artist").where.not(username: nil) }

  def self.for_tenant(tenant = Current.tenant)
    return none if tenant.blank?

    joins(:memberships).where(memberships: { tenant_id: tenant.id }).distinct
  end

  def self.artists_for(tenant = Current.tenant)
    for_tenant(tenant)
      .where(memberships: { role: "artist" })
      .where.not(username: nil)
  end

  def membership_for(tenant = Current.tenant)
    return if tenant.blank?

    memberships.find_by(tenant: tenant)
  end

  def role_for(tenant = Current.tenant)
    membership_for(tenant)&.role
  end

  def tenant_profile_for(tenant = Current.tenant)
    return if tenant.blank?

    tenant_profiles.find_by(tenant: tenant)
  end

  def create_initial_membership
    tenant = Current.tenant || Tenant.central

    memberships.find_or_create_by!(tenant: tenant) do |membership|
      membership.role = Membership.role_for_user(self)
    end
  end

  def sync_legacy_role_to_central_membership
    membership = memberships.joins(:tenant).find_by(tenants: { central: true })
    membership&.update!(role: Membership.role_for_user(self))
  end

  def sync_username_to_tenant_profiles
    tenant_profiles.update_all(username: username, updated_at: Time.current)
  end
  
  
  def full_name
    [first_name, last_name].compact.join(" ").strip
  end

  def radio_configured?
    radio_stream_url.present?
  end

  def display_name
    self[:display_name].presence || username.presence || full_name.presence
  end
  # Ex:- scope :active, -> {where(:active => true)}
  def has_invitations_left?
    true
  end

  def avatar_url(size = :medium)
    url = case size
    when :medium
      avatar.variant(resize_to_fill: [200, 200]) # &.processed&.url

    when :large
      avatar.variant(resize_to_fill: [500, 500]) # &.processed&.url

    when :small
      avatar.variant(resize_to_fill: [50, 50]) # &.processed&.url

    else
      avatar.variant(resize_to_fill: [200, 200]) # &.processed&.url
    end

    return Rails.application.routes.url_helpers.rails_storage_proxy_url(url) if url.present?

    AlbumsHelper.default_image_sqr
  end

  def self.track_preloaded_by_user(current_user_id:, user: )
    # Track.left_outer_joins(:reposts, :likes)
    # .where("reposts.user_id = :id OR likes.liker_id = :id OR reposts.user_id IS NULL OR likes.liker_id IS NULL", id: id)
    # .includes(:audio_blob, :cover_blob, user: :avatar_attachment)
    # user = User.find(id)
    tracks = Track.arel_table
    users = User.arel_table
    reposts_alias = Repost.arel_table.alias("r")
    likes_alias = Like.arel_table.alias("l")

    reposts_join = tracks
      .join(reposts_alias, Arel::Nodes::OuterJoin)
      .on(reposts_alias[:track_id].eq(tracks[:id])
      .and(reposts_alias[:user_id].eq(current_user_id)))
      .join_sources

    likes_join = tracks
      .join(likes_alias, Arel::Nodes::OuterJoin)
      .on(likes_alias[:likeable_id].eq(tracks[:id])
      .and(likes_alias[:likeable_type].eq("Track"))
      .and(likes_alias[:liker_id].eq(current_user_id))
      .and(likes_alias[:liker_type].eq("User")))
      .join_sources

    if !user.label
      result = Track
        .includes(:audio_blob, :cover_blob, :track_peak, artists: { avatar_attachment: :blob }, user: { avatar_attachment: :blob })
        .with_attached_mp3_audio
        .with_attached_video
        .left_outer_joins(:track_artists)
        .left_outer_joins(:likes)
        .joins(reposts_join, likes_join)
        .where("tracks.user_id = :id OR track_artists.user_id = :id", id: user.id)
        .distinct
        .select("tracks.*, COUNT(likes.id) OVER (PARTITION BY tracks.id) AS likes_count, r.id as repost_id, l.id as like_id")
        .references(:r, :l)
      return result
    else

      # Gather child account IDs
      # child_ids = User.find(id).child_accounts.pluck(:id)

      # Adjust where clause to include tracks from child accounts
      result = Track
                    .includes(:audio_blob, :cover_blob, :track_peak, artists: { avatar_attachment: :blob }, user: { avatar_attachment: :blob })
                    .with_attached_mp3_audio
                    .with_attached_video
                    .left_outer_joins(:likes)
                    .joins(reposts_join, likes_join)
                    .where(tracks[:user_id].eq(user.id).or(tracks[:label_id].in(user.id)))
                    .distinct
                    .select("tracks.*, COUNT(likes.id) OVER (PARTITION BY tracks.id) AS likes_count, r.id as repost_id, l.id as like_id")
                    .references(:r, :l)
    end

  end

  def self.track_preloaded_by_user_n(user:)
    tracks = Track.arel_table
    users = User.arel_table

    if !user.label
      result = Track
        .includes(:audio_blob, :cover_blob, :track_peak, artists: { avatar_attachment: :blob }, user: { avatar_attachment: :blob })
        .with_attached_mp3_audio
        .with_attached_video
        .left_outer_joins(:likes)
        .distinct
        .select('tracks.*, COUNT(likes.id) OVER (PARTITION BY tracks.id) AS likes_count')
        .where(tracks[:user_id].in(user.id))
      return result
    else
      # Gather child account IDs
      # Adjust where clause to include tracks from child accounts
      result = Track
        .includes(:audio_blob, :cover_blob, :track_peak, artists: { avatar_attachment: :blob }, user: { avatar_attachment: :blob })
        .with_attached_mp3_audio
        .with_attached_video
        .left_outer_joins(:likes)
        .distinct
        .select('tracks.*, COUNT(likes.id) OVER (PARTITION BY tracks.id) AS likes_count')
        .where(tracks[:user_id].in(user.id).or(tracks[:label_id].in(user.id)))
    end

  end

  def reposts_preloaded(current_user: nil)
    tracks = current_user.blank? ?
    User.track_preloaded_by_user_n(user: self) :
    User.track_preloaded_by_user(current_user_id: current_user, user: self)
    tracks.joins(:reposts).where("reposts.user_id =?", id)
  end

  def is_publisher?
    is_admin?
  end

  def can_access_newsletter?
    can_send_newsletter
  end

  def can_access_mastering?
    admin? || mastering_allowed?
  end

  def is_admin?
    role == "admin"
  end

  def profile_header_url(size)
    url = case size
    when :medium
      profile_header.variant(resize_to_fill: [600, 200])&.processed&.url

    when :large
      profile_header.variant(resize_to_fill: [1200, 500])&.processed&.url

    when :small
      profile_header.variant(resize_to_fill: [300, 100])&.processed&.url

    else
      profile_header.variant(resize_to_fill: [300, 100])&.processed&.url
    end

    url || AlbumsHelper.default_image_sqr
  end

  def is_creator?
    username.present? && role == "artist" || role == "admin"
  end

  def seller_account_ids
    if label?
      [id] + child_accounts.pluck(:id)
    else
      [id]
    end
  end

  def can_sell_products?
    seller? || label? || admin?
  end

  def stripe_account_connected?
    stripe_account_id.present?
  end

  def can_create_products?
    can_sell_products? && stripe_account_connected?
  end

  def user_sales_for(kind = "Track")
    case kind
    when "Product"
      ProductPurchase.for_seller(self)
                                .order(created_at: :desc)
    when "Album"
      PurchasedItem.joins(
        "INNER JOIN playlists ON purchased_items.purchased_item_id = playlists.id AND purchased_items.purchased_item_type = 'Playlist'"
      )
        .where(playlists: { user_id: seller_account_ids, playlist_type: "album" })
        .order(created_at: :desc)
    when "Track"
      PurchasedItem.joins(
        "INNER JOIN tracks ON purchased_items.purchased_item_id = tracks.id AND purchased_items.purchased_item_type = 'Track'"
      )
        .where(tracks: { user_id: seller_account_ids })
        .order(created_at: :desc)
    else
      PurchasedItem.none
    end
  end


  def active_connected_accounts(user)
    ConnectedAccount.where(parent_id: user.id, state: 'active').includes(:user)
  end

  def is_child_of?(child_user_id)
    ConnectedAccount.exists?(parent_id: self.id, state: 'active', user_id: child_user_id)
  end

  def upload_artists(tenant = Current.tenant)
    return User.none unless label?

    child_accounts.merge(User.artists_for(tenant))
      .where(connected_accounts: { state: "active" })
      .order(:display_name, :username)
  end

  def to_combobox_display
    display_name
  end

  def find_artists_excluding_children(q = nil)
    # Get IDs of all child accounts for the current user
    child_account_ids = self.child_accounts.pluck(:id)
  
    # Base query adjusted to exclude child account IDs
    artists = User.where(role: "artist")
                  .where.not(username: nil)
                  #.where.not(label: true)
                  .where.not(id: child_account_ids)
  
    # Apply search filter if 'q' is provided
    if q.present?
      artists = artists.where("username ILIKE :q OR display_name ILIKE :q OR email ILIKE :q", q: "%#{q}%")
    end
  
    artists
  end

  def self.ransackable_attributes(auth_object = nil)
    ["username", "display_name", "first_name", "last_name", "bio", "city", "country"]
  end

  scope :featured_artists, -> { 
    where(role: "artist", featured: true)
      .where.not(username: nil)
      .order(created_at: :desc)
  }

  def self.ransackable_associations(auth_object = nil)
    ["avatar_attachment", "avatar_blob", "child_accounts", "comments", "connected_accounts", "event_hosts", "events", "hosted_events", "identities", "invitations", "invited_by", "listening_events", "oauth_credentials", "photos", "playlists", "podcaster_info", "posts", "product_purchases", "products", "profile_header_attachment", "profile_header_blob", "purchases", "reposted_tracks", "reposts", "spotlights", "track_comments", "tracks", "user_links"]
  end

  validates :google_analytics_id, format: { 
    with: /\A(UA-\d{4,10}-\d{1,4}|G-[A-Z0-9]{10,})\z/,
    message: "must be a valid Google Analytics ID",
    allow_blank: true 
  }
  
  validates :facebook_pixel_id, format: { 
    with: /\A\d{15,16}\z/,
    message: "must be a valid Facebook Pixel ID",
    allow_blank: true 
  }
  
  validates :age_restriction, inclusion: { 
    in: ['all', '13', '14', '16', '18', '21'],
    message: "must be one of: 14+, 18+, or 21+"
  }, allow_blank: true

  def mailing_list_providers
    [
      ['Select Provider', ''],
      ['Mailchimp', 'mailchimp'],
      ['ConvertKit', 'convertkit'],
      ['MailerLite', 'mailerlite']
    ]
  end

  def age_restriction_options
    [
      ['No age restriction', ''],
      ['14+ Content', '14'],
      ['18+ Content', '18'],
      ['21+ Content', '21']
    ]
  end

  def unread_messages_count
    # Get all unread messages from conversations this user is part of
    # Excludes messages sent by this user and messages already marked as read
    Message
      .joins(:conversation)
      .joins("INNER JOIN participants ON participants.conversation_id = conversations.id")
      .where(participants: { user_id: id })
      .where.not(user_id: id)
      .where.not(
        id: MessageRead
          .joins(:participant)
          .where(participants: { user_id: id })
          .select(:message_id)
      )
      .distinct
      .count
  end

  private

  def radio_stream_url_must_be_http
    return if radio_stream_url.blank?

    uri = URI.parse(radio_stream_url)
    valid_url = uri.is_a?(URI::HTTP) && uri.host.present? && uri.userinfo.blank?

    errors.add(:radio_stream_url, :invalid) unless valid_url
  rescue URI::InvalidURIError
    errors.add(:radio_stream_url, :invalid)
  end

  def sync_display_name_from_username
    return if username.blank?

    raw_display_name = self[:display_name]
    previous_username = username_in_database

    if raw_display_name.blank? || (will_save_change_to_username? && raw_display_name == previous_username)
      self[:display_name] = username
    end
  end
end
