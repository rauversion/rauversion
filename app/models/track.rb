class Track < ApplicationRecord
  STANDARD_MEDIA_MAX_SIZE = 400.megabytes
  DJ_SET_MEDIA_MAX_SIZE = 700.megabytes

  extend FriendlyId
  include Croppable
  include Notifiable

  friendly_id :title, use: :slugged

  belongs_to :tenant
  belongs_to :user
  belongs_to :editorial_reviewed_by, class_name: "User", optional: true
  belongs_to :rights_verified_by, class_name: "User", optional: true
  has_many :track_artists, dependent: :destroy
  has_many :artists, through: :track_artists, source: :user
  has_many :kma_artist_profile_tracks, class_name: "Kma::ArtistProfileTrack", dependent: :destroy
  has_many :kma_artist_profiles, through: :kma_artist_profile_tracks, source: :artist_profile

  has_many :track_comments
  has_many :track_playlists, dependent: :destroy
  has_many :playlists, through: :track_playlists
  has_many :track_masters, dependent: :destroy
  has_many :listening_events
  has_many :reposts, dependent: :destroy
  has_many :purchased_items, as: :purchased_item
  has_many :likes, as: :likeable, dependent: :destroy
  has_many :comments, as: :commentable, dependent: :destroy
  has_one :track_peak, dependent: :destroy
  has_many :spotlights, as: :spotlightable, dependent: :destroy
  # has_many :spotlighted_tracks, through: :spotlight_tracks

  belongs_to :label, class_name: "User", optional: true
  attr_accessor :enable_label
  before_save :check_label
  before_validation :apply_dj_set_defaults
  before_validation -> { self.tenant ||= Current.tenant }, on: :create

  def check_label
   self.label_id = Current.label_user.id if enable_label && Current.label_user 
  end

  def editable_by?(user)
    return false if user.blank? || Current.tenant.blank? || tenant_id != Current.tenant.id

    user_id == user.id || (user.label? && label_id == user.id)
  end

  def publishing_artist_editable_by?(user)
    user.present? && user.label? && editable_by?(user)
  end

  has_one_attached :cover
  has_one_attached :audio
  has_one_attached :video
  has_one_attached :video_web
  has_one_attached :mp3_audio
  has_one_attached :zip

  validates :cover, presence: false, blob: {content_type: :web_image} # supported options: :web_image, :image, :audio, :video, :text

  validates :audio, presence: false, blob: {content_type: :audio, size_range: 1..STANDARD_MEDIA_MAX_SIZE}, unless: -> { video.attached? || dj_set? } # supported options: :web_image, :image, :audio, :video, :text
  validates :audio, presence: false, blob: {content_type: :audio, size_range: 1..DJ_SET_MEDIA_MAX_SIZE}, if: -> { !video.attached? && dj_set? }
  validates :video, presence: false, blob: {content_type: :video, size_range: 1..STANDARD_MEDIA_MAX_SIZE}, unless: :dj_set?
  validates :video, presence: false, blob: {content_type: :video, size_range: 1..DJ_SET_MEDIA_MAX_SIZE}, if: :dj_set?

  acts_as_likeable

  attr_accessor :step, :tab

  scope :for_tenant, ->(tenant = Current.tenant) { tenant.present? ? where(tenant_id: tenant.id) : none }
  scope :published, -> { for_tenant.where(private: false, editorial_status: %w[approved legacy]).where.not(rights_status: %w[disputed restricted]) }
  # scope :private, -> { where.not(:private => true)}
  scope :latests, -> { order("id desc") }

  scope :podcasts, -> {where(podcast: true)}
  scope :dj_sets, -> { where(dj_set: true) }
  scope :without_dj_sets, -> { where(dj_set: [false, nil]) }

  # store_attribute :metadata, :ratio, :integer, limit: 1
  # store_attribute :metadata, :login_at, :datetime
  # #store_attribute :metadata, :active, :boolean
  # store_attribute :metadata, :color, :string, default: "red"
  # store_attribute :metadata, :colors, :json, default: ["red", "blue"]
  # store_attribute :metadata, :data, :datetime, default: -> { Time.now }

  # store_attribute :metadata, :peaks, :json, default: []
  store_attribute :metadata, :contains_music, :boolean
  store_attribute :metadata, :artist, :string
  store_attribute :metadata, :publisher, :string
  store_attribute :metadata, :isrc, :string
  store_attribute :metadata, :composer, :string
  store_attribute :metadata, :release_title, :string
  store_attribute :metadata, :buy_link, :string
  store_attribute :metadata, :buy_link_title, :string
  store_attribute :metadata, :buy, :boolean
  store_attribute :metadata, :album_title, :string
  store_attribute :metadata, :record_label, :string
  store_attribute :metadata, :release_date, :date
  store_attribute :metadata, :barcode, :string
  store_attribute :metadata, :iswc, :string
  store_attribute :metadata, :p_line, :string
  store_attribute :metadata, :contains_explicit_content, :boolean
  store_attribute :metadata, :copyright, :string
  store_attribute :metadata, :genre, :string
  store_attribute :metadata, :bpm, :integer
  store_attribute :metadata, :musical_key, :string
  store_attribute :metadata, :energy, :float
  store_attribute :metadata, :danceability, :float
  store_attribute :metadata, :instrumental, :boolean
  store_attribute :metadata, :vocal_presence, :float
  store_attribute :metadata, :language, :string
  store_attribute :metadata, :analysis_accuracy, :float
  store_attribute :metadata, :analysis_notes, :string
  store_attribute :metadata, :analysis_model, :string
  store_attribute :metadata, :analyzed_at, :datetime
  store_attribute :metadata, :direct_download, :boolean
  store_attribute :metadata, :display_embed, :boolean
  store_attribute :metadata, :enable_comments, :boolean, default: true
  store_attribute :metadata, :display_comments, :boolean, default: true
  store_attribute :metadata, :display_stats, :boolean
  store_attribute :metadata, :include_in_rss, :boolean
  store_attribute :metadata, :offline_listening, :boolean
  store_attribute :metadata, :enable_app_playblack, :boolean
  store_attribute :metadata, :attribution, :boolean
  store_attribute :metadata, :noncommercial, :boolean
  store_attribute :metadata, :non_derivative_works, :boolean
  store_attribute :metadata, :share_alike, :boolean
  store_attribute :metadata, :copies, :string
  store_attribute :metadata, :price, :decimal
  store_attribute :metadata, :name_your_price, :boolean
  store_attribute :metadata, :transcription, :string

  include AASM

  include TrackPreview

  aasm column: :state do
    state :pending, initial: true
    state :processed

    event :run do
      transitions from: :pending, to: :processed
    end

    event :sleep do
      transitions from: :running, to: :sleeping
    end
  end

  store_accessor :metadata, :crop_data, :json, default: {}
  store_attribute :metadata, :processing_step, :string
  store_attribute :metadata, :processing_progress, :integer
  # store_accessor :settings, :tags, :json, default: []

  # Example method to call cropped_image with specific attributes
  def cropped_image(fallback: :horizontal)
    return cover_url(:large) unless cover.attached?

    cropped_image_setup(attached_attribute: :cover, crop_data_attribute: :crop_data, fallback: fallback)
  end

  def peaks
    self.track_peak&.data || []
  end

  def peaks=(peaks)
    if self.track_peak.blank?
      self.build_track_peak(data: peaks) 
    else
      self.track_peak.update(data: peaks) 
    end
  end

  def presicion_for_currency
    0
  end

  def subgenres
    read_metadata_array(:subgenres)
  end

  def subgenres=(value)
    write_metadata_value(:subgenres, normalize_metadata_array(value))
  end

  def mood
    read_metadata_array(:mood)
  end

  def mood=(value)
    write_metadata_value(:mood, normalize_metadata_array(value))
  end

  def bpm_range
    read_metadata_hash(:bpm_range)
  end

  def bpm_range=(value)
    write_metadata_value(:bpm_range, normalize_metadata_hash(value))
  end

  def primary_instruments
    read_metadata_array(:primary_instruments)
  end

  def primary_instruments=(value)
    write_metadata_value(:primary_instruments, normalize_metadata_array(value))
  end

  def reference_artists
    read_metadata_array(:reference_artists)
  end

  def reference_artists=(value)
    write_metadata_value(:reference_artists, normalize_metadata_array(value))
  end

  def production_traits
    read_metadata_array(:production_traits)
  end

  def production_traits=(value)
    write_metadata_value(:production_traits, normalize_metadata_array(value))
  end

  def confidence_breakdown
    read_metadata_hash(:confidence_breakdown)
  end

  def confidence_breakdown=(value)
    write_metadata_value(:confidence_breakdown, normalize_metadata_hash(value))
  end

  def analysis_window
    read_metadata_hash(:analysis_window)
  end

  def analysis_window=(value)
    write_metadata_value(:analysis_window, normalize_metadata_hash(value))
  end

  def analysis_source_metadata
    read_metadata_hash(:analysis_source_metadata)
  end

  def analysis_source_metadata=(value)
    write_metadata_value(:analysis_source_metadata, normalize_metadata_hash(value))
  end

  def cover_url(size = nil)
    return user.avatar_url(size == :original ? :large : size) unless cover.attached?

    url = case size
    when :medium
      cover.variant(resize_to_limit: [200, 200])

    when :large
      cover.variant(resize_to_limit: [1000, 1000])

    when :small
      cover.variant(resize_to_limit: [50, 50])
    
    when :original
      cover

    else
      cover.variant(resize_to_limit: [200, 200])
    end

    return Rails.application.routes.url_helpers.rails_storage_proxy_url(url) if url.present?

    url || AlbumsHelper.default_image_sqr
  end

  EDITORIAL_STATUSES = %w[pending_review approved rejected rights_hold legacy].freeze
  RIGHTS_STATUSES = %w[unverified submitted cleared disputed restricted].freeze

  validates :editorial_status, inclusion: { in: EDITORIAL_STATUSES }
  validates :rights_status, inclusion: { in: RIGHTS_STATUSES }

  scope :awaiting_editorial_review, -> { where(editorial_status: "pending_review") }
  scope :rights_attention_required, -> { where(rights_status: %w[unverified submitted disputed restricted]) }

  def playback_blocked?
    rights_status.in?(%w[disputed restricted]) || editorial_status == "rights_hold"
  end

  def publicly_available?
    !private? && !playback_blocked? && %w[approved legacy].include?(editorial_status)
  end

  def clear_rights!(reviewer:, evidence_reference:)
    raise ArgumentError, "A reviewer is required" unless authorized_editor?(reviewer)
    raise ArgumentError, "A rights evidence reference is required" if evidence_reference.to_s.strip.blank?

    update!(
      rights_status: "cleared",
      rights_evidence_reference: evidence_reference.to_s.strip,
      rights_verified_by: reviewer,
      rights_verified_at: Time.current
    )
  end

  def approve_for_publication!(reviewer:, notes: nil)
    raise ArgumentError, "Rights must be cleared before publication" unless rights_status == "cleared"
    raise ArgumentError, "A reviewer is required" unless authorized_editor?(reviewer)

    update!(
      editorial_status: "approved",
      editorial_reviewed_by: reviewer,
      editorial_reviewed_at: Time.current,
      editorial_notes: notes
    )
  end

  def place_on_rights_hold!(reviewer:, notes:)
    raise ArgumentError, "A reviewer is required" unless authorized_editor?(reviewer)
    raise ArgumentError, "A reason is required" if notes.to_s.strip.blank?

    update!(
      editorial_status: "rights_hold",
      rights_status: "disputed",
      editorial_reviewed_by: reviewer,
      editorial_reviewed_at: Time.current,
      editorial_notes: notes
    )
  end

  def authorized_editor?(reviewer)
    return false if reviewer.blank?
    return true if reviewer.admin?

    reviewer.membership_for(tenant)&.role.to_s.in?(%w[editor admin owner])
  end

  def self.permission_definitions
    [
      {
        name: :direct_download,
        wrapper_class: "sm:col-span-2",
        type: :checkbox,
        checked_hint:
          "This track will be available for direct download in the original format it was uploaded.",
        unchecked_hint:
          "This track will not be available for direct download in the original format it was uploaded."
      },
      {
        name: :display_embed,
        wrapper_class: "sm:col-span-2",
        type: :checkbox,
        checked_hint: "This track’s embedded-player code will be displayed publicly.",
        unchecked_hint: "This track’s embedded-player code will only be displayed to you."
      },
      {
        name: :enable_comments,
        wrapper_class: "sm:col-span-2",
        type: :checkbox,
        checked_hint: "Enable comments",
        unchecked_hint: "Comments disabled."
      },
      {
        name: :display_comments,
        wrapper_class: "sm:col-span-2",
        type: :checkbox,
        checked_hint: "Display comments",
        unchecked_hint: "Don't display public comments."
      },
      {
        name: :display_stats,
        wrapper_class: "sm:col-span-2",
        type: :checkbox,
        checked_hint: "Display public stats",
        unchecked_hint: "Don't display public stats."
      },
      {
        name: :include_in_rss,
        wrapper_class: "sm:col-span-2",
        type: :checkbox,
        checked_hint: "This track will be included in your RSS feed if it is public.",
        unchecked_hint: "This track will not be included in your RSS feed."
      },
      {
        name: :offline_listening,
        wrapper_class: "sm:col-span-2",
        type: :checkbox,
        checked_hint: "This track can be played on devices without an internet connection.",
        unchecked_hint:
          "Playing this track will not be possible on devices without an internet connection."
      },
      {
        name: :enable_app_playblack,
        field_type: :text_fiel,
        wrapper_class: "sm:col-span-2",
        type: :checkbox,
        checked_hint: "This track will be playable outside of Rauversion and its apps.",
        unchecked_hint: "This track will not be playable outside of Rauversion and its apps."
      }
    ]
  end

  def update_peaks
    peaks = process_audio_peaks

    with_current_processing { update!(peaks: peaks, state: "processed") }
  end

  def reprocess_async
    return false unless audio.attached? || video.attached?

    update_processing_status!(step: "queued", progress: 0, state: "pending")
    TrackProcessorJob.perform_later(id)
  end

  def reprocess!(on_progress: nil)
    @processing_signature = playback_signature
    if video.attached?
      video.open do |file|
        report_processing_progress(on_progress, step: "extracting_audio", progress: 20)
        update_audio_from_video(file)

        report_processing_progress(on_progress, step: "optimizing_video", progress: 40)
        update_video_web(file)

        report_processing_progress(on_progress, step: "transcoding_audio", progress: 65)
        update_mp3(file)
      end
    else
      return false if audio.blob.blank?

      report_processing_progress(on_progress, step: "transcoding_audio", progress: 45)
      update_mp3
    end

    report_processing_progress(on_progress, step: "generating_waveform", progress: 85)
    update_peaks
    true
  ensure
    @processing_signature = nil
  end

  def update_processing_status!(step:, progress:, state: nil)
    with_current_processing do
      next_metadata = (metadata || {}).merge(
        "processing_step" => step,
        "processing_progress" => progress
      )

      attributes = {
        metadata: next_metadata,
        updated_at: Time.current
      }
      attributes[:state] = state if state.present?

      update_columns(attributes)
    end
  end

  def has_video?
    video.attached?
  end

  def video_playback_media
    return if preview_enabled?

    return video_web if video_web.attached?
    return video if video.attached?

    nil
  end

  def playback_media
    mp3_audio if current_playback?
  end

  def downloadable_media
    return audio if audio.attached?
    return video if video.attached?
    return mp3_audio if mp3_audio.attached?
  end

  def analyzable_audio_media
    return audio if audio.attached?
    return mp3_audio if mp3_audio.attached?
  end

  def process_with_mp3
    temp_file = Tempfile.new(["audio", ".mp3"], binmode: true)
    begin
      # Download the blob to the temp file in chunks
      mp3_audio.download do |chunk|
        temp_file.write(chunk)
      end
      temp_file.rewind
      update_peaks
    ensure
      temp_file.close
      temp_file.unlink
    end
  end

  def update_mp3(source_file = nil)
    signature = @processing_signature || playback_signature
    with_file_path(source_file, fallback_attachment: audio) do |path|
      options = preview_enabled? ? { start_seconds: preview_start_seconds, duration_seconds: preview_duration_seconds } : {}
      mp3_path = Mp3Converter.new(path, **options).run

      begin
        attach_generated_media(
          attachment_name: :mp3_audio,
          path: mp3_path,
          filename: "#{source_media_basename}.mp3",
          content_type: "audio/mpeg",
          metadata: { playback_signature: signature },
          expected_signature: signature
        )
      ensure
        cleanup_generated_path(mp3_path)
      end
    end
  end

  def update_audio_from_video(source_file = nil)
    with_file_path(source_file, fallback_attachment: video) do |path|
      wav_path = WavConverter.new(path).run

      begin
        attach_generated_media(
          attachment_name: :audio,
          path: wav_path,
          filename: "#{source_media_basename}.wav",
          content_type: "audio/wav"
        )
      ensure
        cleanup_generated_path(wav_path)
      end
    end
  end

  def update_video_web(source_file = nil)
    with_file_path(source_file, fallback_attachment: video) do |path|
      video_web_path = VideoWebConverter.new(path).run

      begin
        attach_generated_media(
          attachment_name: :video_web,
          path: video_web_path,
          filename: "#{source_media_basename}-web.mp4",
          content_type: "video/mp4"
        )
      ensure
        cleanup_generated_path(video_web_path)
      end
    end
  end

  def process_audio_peaks(source_file = nil)
    with_file_path(source_file, fallback_attachment: playback_media) do |path|
      return PeaksGenerator.new(path).run
    end

    []
  end

  def self.top_tracks(profile_id)
    Track.joins(:listening_events)
      .where(listening_events: {resource_profile_id: profile_id})
      .group(:id)
      .limit(10)
      .select("tracks.*, COUNT(listening_events.id) as count")
      .order("count DESC")
      .includes(:cover_blob, user: :avatar_blob)
  end

  def self.top_listeners(profile_id)
    User.joins(:listening_events)
      .where(listening_events: {resource_profile_id: profile_id})
      .group(:id)
      .limit(10)
      .select("users.*, COUNT(listening_events.id) as count")
      .order("count DESC")
      .includes(:avatar_blob)
  end

  def self.top_countries(profile_id)
    ListeningEvent.where(resource_profile_id: profile_id)
      .group(:country)
      .limit(10)
      .select("country, COUNT(country) as count")
      .order("count DESC")
  end

  def self.series_by_month(profile_id, range: 12)
    ListeningEvent.where(resource_profile_id: profile_id)
      .group_by_month(:created_at, range: range.months.ago.midnight..Time.now).count
      .map { |k, v|
      {count: v, day: k}
    }
  end

  def tags=(list)
    self[:tags] = list.map(&:downcase).reject { |item| item.empty? }
  end

  def iframe_code_string(url)
    <<-HTML
    <iframe width="100%" height="100%" scrolling="no" frameborder="no" allow="autoplay" src="#{url}"></iframe>
    <div 
      style="font-size: 10px; color: #cccccc;line-break: anywhere;word-break: normal;overflow: hidden;white-space: nowrap;text-overflow: ellipsis; font-family: Interstate,Lucida Grande,Lucida Sans Unicode,Lucida Sans,Garuda,Verdana,Tahoma,sans-serif;font-weight: 100;">
      <a href="#{user.username}" title="#{user.username}" 
        target="_blank" 
        style="color: #cccccc; text-decoration: none;">
        #{user.username}
      </a> · 
      <a href="#{url}" title="#{title}" target="_blank" style="color: #cccccc; text-decoration: none;">
        #{title}
      </a>
    </div>
    HTML
  end

  def self.get_tracks_by_tag(tag)
    tag = tag.downcase
    includes(:user).where("? = ANY (tags)", tag)
  end

  def duration
    playback_media&.metadata&.fetch("duration", nil)
  end

  def podcast_summarizer
    # use downloaded mp3 instead of path_for
    return unless mp3_audio&.attached?

    file_temp = Tempfile.new
    file_temp.binmode
    begin
      # Stream download to tempfile to avoid loading into memory
      mp3_audio.download do |chunk|
        file_temp.write(chunk)
      end
      file_temp.rewind
      file_path = file_temp.path

      summarizer = AudioSummarizer.new(file_path)
      data = summarizer.summarize
      self.update(
        description: data[:summary],
        transcription: data[:transcription]
      )
    ensure
      file_temp.close
      file_temp.unlink
    end
  end

  def self.ransackable_attributes(auth_object = nil)
    ["title", "description", "created_at", "genre"]
  end

  def self.ransackable_associations(auth_object = nil)
    ["user"]
  end

  def some_action
    # Send user-specific notification
    broadcast_notification(user.id, {
      type: 'success',
      title: 'Track Uploaded',
      message: 'Your track was successfully uploaded'
    })

    # Or send global notification
    broadcast_global({
      type: 'info',
      title: 'New Release',
      message: 'Check out the latest release!'
    })
  end

  private

  def report_processing_progress(callback, step:, progress:)
    callback&.call(step: step, progress: progress)
  end

  def apply_dj_set_defaults
    return unless dj_set?

    self.direct_download = false
    self.price = nil
    self.name_your_price = false
  end

  def read_metadata_array(key)
    value = metadata&.[](key.to_s)
    value.is_a?(Array) ? value : []
  end

  def read_metadata_hash(key)
    value = metadata&.[](key.to_s)
    value.is_a?(Hash) ? value : {}
  end

  def write_metadata_value(key, value)
    next_metadata = (metadata || {}).deep_dup
    next_metadata[key.to_s] = value
    self.metadata = next_metadata
  end

  def normalize_metadata_array(value)
    Array(value)
      .map { |item| item.to_s.strip }
      .reject(&:blank?)
      .uniq
  end

  def normalize_metadata_hash(value)
    case value
    when Hash
      value.deep_stringify_keys
    else
      {}
    end
  end

  def with_file_path(source_file = nil, fallback_attachment:)
    if source_file.present?
      path = source_file.respond_to?(:path) ? source_file.path : source_file.to_s
      return yield(path)
    end

    return unless fallback_attachment&.attached?

    fallback_attachment.open do |file|
      yield(file.path)
    end
  end

  def attach_generated_media(attachment_name:, path:, filename:, content_type:, metadata: {}, expected_signature: @processing_signature || playback_signature)
    # Upload and analyze before locking the track so saving settings does not
    # have to wait for a large transfer. Only a matching result is published.
    blob = File.open(path, "rb") do |file|
      ActiveStorage::Blob.create_and_upload!(
        io: file,
        filename: filename,
        content_type: content_type,
        metadata: metadata
      )
    end
    blob.analyze if attachment_name == :mp3_audio
    with_current_processing(expected_signature: expected_signature) do
      @writing_generated_media = true
      public_send(attachment_name).attach(blob)
    ensure
      @writing_generated_media = false
    end
  rescue StandardError
    blob.purge if blob && !blob.attachments.exists?
    raise
  end

  def cleanup_generated_path(path)
    return if path.blank?

    dir = File.dirname(path)
    FileUtils.remove_entry(dir) if dir.start_with?(Dir.tmpdir) && Dir.exist?(dir)
  end

  def source_media_basename
    attachment = if video.attached?
      video
    elsif audio.attached?
      audio
    else
      nil
    end

    return "track-#{id}" unless attachment&.attached?

    File.basename(attachment.filename.to_s, File.extname(attachment.filename.to_s))
  end
end
