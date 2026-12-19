require "rails_helper"

RSpec.describe Track, type: :model do
  it { should belong_to(:user) }
  it { should have_many(:track_comments) }
  it { should have_many(:track_playlists) }
  it { should have_many(:playlists).through(:track_playlists) }
  it { should have_many(:track_masters).dependent(:destroy) }
  it { should have_many(:listening_events) }
  it { should have_many(:reposts) }
  it { should have_many(:purchased_items) }
  it { should have_many(:likes) }
  it { should have_many(:comments) }

  it { should have_one_attached(:cover) }
  it { should have_one_attached(:audio) }
  it { should have_one_attached(:video) }
  it { should have_one_attached(:video_web) }
  it { should have_one_attached(:mp3_audio) }
  it { should have_one_attached(:zip) }

  let!(:user) {
    FactoryBot.create(:user, username: "user", role: "user")
  }

  let(:audio_file) { fixture_file_upload("spec/fixtures/audio.mp3", "audio/mpeg") }

  describe "scopes" do
    before do
      @track1 = FactoryBot.create(:track, private: false, user: user, created_at: 1.day.ago)
      @track2 = FactoryBot.create(:track, private: true, user: user, created_at: 2.days.ago)
      @track3 = FactoryBot.create(:track, private: false, user: user, created_at: 3.days.ago)
    end

    describe ".published" do
      it "returns only published tracks" do
        expect(Track.published).to contain_exactly(@track1, @track3)
      end
    end

    describe ".latests" do
      it "returns tracks in descending order of creation" do
        expect(Track.latests.ids).to eq([@track3.id, @track2.id, @track1.id])
      end
    end
  end

  describe ".series_by_month" do
    let(:user) { FactoryBot.create(:user) }
    let(:track) { FactoryBot.create(:track, user: user) }

    before do
      # Create listening events for the track
      FactoryBot.create(:listening_event, resource_profile_id: user.id, track: track, created_at: 2.months.ago)
      FactoryBot.create(:listening_event, resource_profile_id: user.id, track: track, created_at: 1.month.ago)
      FactoryBot.create(:listening_event, resource_profile_id: user.id, track: track, created_at: Time.zone.now)
    end

    it "returns the correct count of listening events grouped by month" do
      result = Track.series_by_month(user.id)
      expect(result.find { |h| h[:day] == 2.months.ago.beginning_of_month.to_date }[:count]).to eq(1)
      expect(result.find { |h| h[:day] == 1.month.ago.beginning_of_month.to_date }[:count]).to eq(1)
      expect(result.find { |h| h[:day] == Time.zone.now.beginning_of_month.to_date }[:count]).to eq(1)
    end
  end

  describe ".top_countries" do
    let(:user) { FactoryBot.create(:user) }
    let(:track) { FactoryBot.create(:track, user: user) }

    before do
      # Create listening events for the track
      FactoryBot.create(:listening_event, resource_profile_id: user.id, track: track, country: "USA")
      FactoryBot.create(:listening_event, resource_profile_id: user.id, track: track, country: "USA")
      FactoryBot.create(:listening_event, resource_profile_id: user.id, track: track, country: "Canada")
    end

    it "returns the correct count of listening events grouped by country" do
      result = Track.top_countries(user.id)
      expect(result.find { |h| h.country == "USA" }.count).to eq(2)
      expect(result.find { |h| h.country == "Canada" }.count).to eq(1)
    end
  end

  describe ".top_listeners" do
    let(:profile) { FactoryBot.create(:user) }
    let(:user1) { FactoryBot.create(:user) }
    let(:user2) { FactoryBot.create(:user) }
    let(:user3) { FactoryBot.create(:user) }

    before do
      FactoryBot.create_list(:listening_event, 5, resource_profile_id: profile.id, user: user1)
      FactoryBot.create_list(:listening_event, 3, resource_profile_id: profile.id, user: user2)
      FactoryBot.create_list(:listening_event, 2, resource_profile_id: profile.id, user: user3)
    end

    it "returns the correct count of listening events grouped by user" do
      result = Track.top_listeners(profile.id)
      expect(result.find { |h| h.id == user1.id }.count).to eq(5)
      expect(result.find { |h| h.id == user2.id }.count).to eq(3)
      expect(result.find { |h| h.id == user3.id }.count).to eq(2)
    end
  end

  describe "state" do
    it "pending" do
      @track = FactoryBot.create(:track, private: false, user: user, created_at: 1.day.ago)
      expect(@track).to be_pending
    end
  end

  describe "tags" do
    it "create with tags" do
      @track = FactoryBot.create(:track, user: user, tags: ["Ambient", "Techno"])
      expect(@track.tags).to be == ["ambient", "techno"]
      expect(Track.get_tracks_by_tag("Ambient")).to be_any
      expect(Track.get_tracks_by_tag("ambient")).to be_any
    end
  end

  describe "dj set defaults" do
    it "disables monetization and direct downloads before validation" do
      track = FactoryBot.build(
        :track,
        user: user,
        dj_set: true,
        direct_download: true,
        price: 10,
        name_your_price: true
      )

      track.valid?

      expect(track.direct_download).to eq(false)
      expect(track.price).to be_nil
      expect(track.name_your_price).to eq(false)
    end

    it "accepts DJ set audio files up to 700 MB" do
      track = FactoryBot.build(:track, user: user, dj_set: true)
      track.audio.attach(
        ActiveStorage::Blob.create_before_direct_upload!(
          filename: "long-mix.wav",
          byte_size: 700.megabytes,
          checksum: "checksum",
          content_type: "audio/wav",
          metadata: { identified: true }
        )
      )

      track.valid?

      expect(track.errors[:audio]).to be_empty
    end

    it "rejects DJ set audio files larger than 700 MB" do
      track = FactoryBot.build(:track, user: user, dj_set: true)
      track.audio.attach(
        ActiveStorage::Blob.create_before_direct_upload!(
          filename: "oversized-mix.wav",
          byte_size: 700.megabytes + 1,
          checksum: "checksum",
          content_type: "audio/wav",
          metadata: { identified: true }
        )
      )

      track.valid?

      expect(track.errors.added?(:audio, :max_size_error, max_size: "700 MB")).to eq(true)
    end
  end

  describe "audio" do
    xit "can be created with an audio file" do
      audio = Rack::Test::UploadedFile.new(Rails.root.join("spec", "fixtures", "audio.mp3"), "audio/mp3")
      track = FactoryBot.create(:track, audio: audio, user: user)
      expect_any_instance_of(Track).to receive(:reprocess_async)
      expect(track).to be_persisted
      expect(track.audio).to be_persisted
    end
  end

  describe "#process_audio_peaks" do
    let(:peaks_processor) { instance_double(PeaksGenerator) }
    let(:track) { FactoryBot.create(:track, user: user) }

    before do
      track.audio.attach(audio_file)
      track.mp3_audio.attach(audio_file)
      allow(PeaksGenerator).to receive(:new).and_return(peaks_processor)
      allow(peaks_processor).to receive(:run).and_return([1, 2, 3, 4, 5])
    end

    it "processes the audio peaks" do
      expect(PeaksGenerator).to receive(:new).with(kind_of(String)) # we expect a file path here
      expect(peaks_processor).to receive(:run)

      peaks = track.process_audio_peaks

      expect(peaks).to eq([1, 2, 3, 4, 5])
    end

    it "processes the audio peaks update" do
      track.update(peaks: [1,4,4,4])
      expect(track.peaks).to be == [1,4,4,4]
      track.update(peaks: [1,2,3,4])
      expect(track.peaks).to be == [1,2,3,4]
    end
  end

  describe "#process_mp3" do
    let(:audio_file) { fixture_file_upload("spec/fixtures/audio.mp3", "audio/mpeg") }
    let(:track) { FactoryBot.create(:track, user: user) }

    before do
      track.audio.attach(audio_file)
    end

    describe "#update_mp3" do
      let(:mp3_converter) { instance_double(Mp3Converter) }
      let(:mp3_output_dir) { Dir.mktmpdir("track-spec-mp3") }
      let(:mp3_output_path) { File.join(mp3_output_dir, "converted.mp3") }

      before do
        File.binwrite(mp3_output_path, "fake-mp3")
        allow(Mp3Converter).to receive(:new).and_return(mp3_converter)
        allow(mp3_converter).to receive(:run).and_return(mp3_output_path)
      end

      after do
        FileUtils.remove_entry(mp3_output_dir) if Dir.exist?(mp3_output_dir)
      end

      it "converts the audio file to mp3" do
        expect(Mp3Converter).to receive(:new).with(kind_of(String)) # we expect an ActiveStorage attachment here
        expect(mp3_converter).to receive(:run)

        track.update_mp3

        expect(track.mp3_audio).to be_attached
      end
    end
  end

  describe "#reprocess! with video" do
    let(:track) { FactoryBot.create(:track, user: user) }
    let(:wav_converter) { instance_double(WavConverter, run: wav_output_path) }
    let(:video_web_converter) { instance_double(VideoWebConverter, run: video_web_output_path) }
    let(:mp3_converter) { instance_double(Mp3Converter, run: mp3_output_path) }
    let(:peaks_processor) { instance_double(PeaksGenerator, run: [0.1, 0.3, 0.6]) }
    let(:wav_output_dir) { Dir.mktmpdir("track-spec-wav") }
    let(:video_web_output_dir) { Dir.mktmpdir("track-spec-video-web") }
    let(:mp3_output_dir) { Dir.mktmpdir("track-spec-video-mp3") }
    let(:wav_output_path) { File.join(wav_output_dir, "converted.wav") }
    let(:video_web_output_path) { File.join(video_web_output_dir, "converted-web.mp4") }
    let(:mp3_output_path) { File.join(mp3_output_dir, "converted.mp3") }

    before do
      track.video.attach(
        io: StringIO.new("fake-video"),
        filename: "clip.mp4",
        content_type: "video/mp4"
      )

      File.binwrite(wav_output_path, "fake-wav")
      File.binwrite(video_web_output_path, "fake-video-web")
      File.binwrite(mp3_output_path, "fake-mp3")

      allow(WavConverter).to receive(:new).and_return(wav_converter)
      allow(VideoWebConverter).to receive(:new).and_return(video_web_converter)
      allow(Mp3Converter).to receive(:new).and_return(mp3_converter)
      allow(PeaksGenerator).to receive(:new).and_return(peaks_processor)
    end

    after do
      FileUtils.remove_entry(wav_output_dir) if Dir.exist?(wav_output_dir)
      FileUtils.remove_entry(video_web_output_dir) if Dir.exist?(video_web_output_dir)
      FileUtils.remove_entry(mp3_output_dir) if Dir.exist?(mp3_output_dir)
    end

    it "extracts wav, web video and mp3 assets and marks the track as processed" do
      progress_events = []

      track.reprocess!(
        on_progress: ->(step:, progress:) {
          progress_events << { step: step, progress: progress }
        }
      )

      expect(track.audio).to be_attached
      expect(track.video_web).to be_attached
      expect(track.mp3_audio).to be_attached
      expect(track.state).to eq("processed")
      expect(track.peaks).to eq([0.1, 0.3, 0.6])
      expect(track).to be_has_video
      expect(track.video_playback_media).to eq(track.video_web)
      expect(track.playback_media).to eq(track.mp3_audio)
      expect(track.downloadable_media).to eq(track.audio)
      expect(track.duration).to be_nil
      expect(progress_events).to eq(
        [
          { step: "extracting_audio", progress: 20 },
          { step: "optimizing_video", progress: 40 },
          { step: "transcoding_audio", progress: 65 },
          { step: "generating_waveform", progress: 85 }
        ]
      )
    end
  end

  describe "#duration" do
    let(:track) { FactoryBot.create(:track, user: user) }

    it "reads duration from the playback media metadata when present" do
      playback_media = instance_double("PlaybackMedia", attached?: true, metadata: { "duration" => 123.45 })
      allow(track).to receive(:playback_media).and_return(playback_media)

      expect(track.duration).to eq(123.45)
    end
  end

  describe "analysis metadata accessors" do
    let(:track) { build(:track, user: user) }

    it "stores structured analysis fields in metadata" do
      track.bpm = 124
      track.musical_key = "A minor"
      track.subgenres = ["Melodic Techno", "Melodic Techno", " Progressive House "]
      track.mood = ["Hypnotic", "Dark"]
      track.bpm_range = { min: 122, max: 126 }
      track.primary_instruments = ["Kick", "Pads"]
      track.reference_artists = ["Anyma", "ARTBAT"]
      track.production_traits = ["Wide pads"]
      track.confidence_breakdown = { genre: 0.9 }
      track.analysis_window = { start_seconds: 0.0, duration_seconds: 60.0 }
      track.analysis_source_metadata = { filename: "clip.mp3" }

      expect(track.bpm).to eq(124)
      expect(track.musical_key).to eq("A minor")
      expect(track.subgenres).to eq(["Melodic Techno", "Progressive House"])
      expect(track.mood).to eq(["Hypnotic", "Dark"])
      expect(track.bpm_range).to eq({ "min" => 122, "max" => 126 })
      expect(track.primary_instruments).to eq(["Kick", "Pads"])
      expect(track.reference_artists).to eq(["Anyma", "ARTBAT"])
      expect(track.production_traits).to eq(["Wide pads"])
      expect(track.confidence_breakdown).to eq({ "genre" => 0.9 })
      expect(track.analysis_window).to eq({ "start_seconds" => 0.0, "duration_seconds" => 60.0 })
      expect(track.analysis_source_metadata).to eq({ "filename" => "clip.mp3" })
    end
  end
  describe "KMA editorial and rights review" do
    let(:tenant) { create(:tenant) }
    let(:uploader) { create(:user) }
    let(:track) do
      create(
        :track,
        tenant: tenant,
        user: uploader,
        private: false,
        editorial_status: "pending_review",
        rights_status: "unverified"
      )
    end

    it "keeps new uploads pending editorial review by default" do
      new_track = Track.new(tenant: tenant, user: uploader, title: "New submission")

      expect(new_track.editorial_status).to eq("pending_review")
      expect(new_track.rights_status).to eq("unverified")
      expect(new_track).not_to be_publicly_available
    end

    it "requires documented rights clearance before editorial approval" do
      reviewer = create(:admin_user)

      expect {
        track.approve_for_publication!(reviewer: reviewer)
      }.to raise_error(ArgumentError, "Rights must be cleared before publication")

      track.clear_rights!(reviewer: reviewer, evidence_reference: "KMA-AGREEMENT-2026-001")
      track.approve_for_publication!(reviewer: reviewer, notes: "Editorial review complete.")

      expect(track.reload.editorial_status).to eq("approved")
      expect(track.rights_status).to eq("cleared")
      expect(track.rights_evidence_reference).to eq("KMA-AGREEMENT-2026-001")
      expect(track).to be_publicly_available
    end

    it "does not allow artist accounts to clear rights or approve tracks" do
      artist = create(:user, role: "artist")

      expect {
        track.clear_rights!(reviewer: artist, evidence_reference: "UNVERIFIED")
      }.to raise_error(ArgumentError, "A reviewer is required")
    end

    it "removes a track from public availability when placed on rights hold" do
      reviewer = create(:admin_user)
      track.update!(editorial_status: "legacy")

      track.place_on_rights_hold!(reviewer: reviewer, notes: "Rights dispute received.")

      expect(track.reload.editorial_status).to eq("rights_hold")
      expect(track.rights_status).to eq("disputed")
      expect(track).not_to be_publicly_available
    end
  end

end
