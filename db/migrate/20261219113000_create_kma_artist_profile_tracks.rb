class CreateKmaArtistProfileTracks < ActiveRecord::Migration[8.1]
  def change
    create_table :kma_artist_profile_tracks do |t|
      t.references :tenant, null: false, foreign_key: true
      t.references :artist_profile, null: false, foreign_key: { to_table: :kma_artist_profiles }
      t.references :track, null: false, foreign_key: true
      t.string :role, null: false, default: "primary_artist"
      t.integer :position, null: false, default: 0
      t.timestamps
    end

    add_index :kma_artist_profile_tracks, [:artist_profile_id, :track_id], unique: true, name: "index_kma_profile_tracks_on_profile_and_track"
    add_index :kma_artist_profile_tracks, [:tenant_id, :artist_profile_id, :position], name: "index_kma_profile_tracks_for_catalogue"
  end
end
