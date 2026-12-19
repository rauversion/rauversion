class CreateKmaCatalogueIntake < ActiveRecord::Migration[8.1]
  def change
    create_table :kma_artist_profiles do |t|
      t.references :tenant, null: false, foreign_key: true
      t.string :display_name, null: false
      t.string :slug, null: false
      t.text :biography
      t.string :country
      t.string :region
      t.string :life_status, null: false, default: "unknown"
      t.string :catalogue_tier, null: false, default: "heritage"
      t.string :claim_status, null: false, default: "unclaimed"
      t.datetime :verified_at
      t.datetime :published_at
      t.jsonb :metadata, null: false, default: {}
      t.timestamps
    end
    add_index :kma_artist_profiles, [:tenant_id, :slug], unique: true
    add_index :kma_artist_profiles, [:tenant_id, :published_at]

    create_table :kma_artist_profile_managers do |t|
      t.references :artist_profile, null: false, foreign_key: { to_table: :kma_artist_profiles }
      t.references :user, null: false, foreign_key: true
      t.string :relationship, null: false
      t.string :permission_level, null: false, default: "profile"
      t.datetime :verified_at
      t.references :verified_by, foreign_key: { to_table: :users }
      t.timestamps
    end
    add_index :kma_artist_profile_managers, [:artist_profile_id, :user_id], unique: true, name: "index_kma_profile_managers_on_profile_and_user"

    create_table :kma_artist_applications do |t|
      t.references :tenant, null: false, foreign_key: true
      t.references :applicant, foreign_key: { to_table: :users }
      t.references :reviewed_by, foreign_key: { to_table: :users }
      t.references :artist_profile, foreign_key: { to_table: :kma_artist_profiles }
      t.string :artist_name, null: false
      t.string :contact_name, null: false
      t.string :email, null: false
      t.string :country
      t.text :biography
      t.text :rights_declaration
      t.jsonb :music_links, null: false, default: []
      t.string :status, null: false, default: "submitted"
      t.text :review_notes
      t.datetime :submitted_at, null: false
      t.datetime :reviewed_at
      t.timestamps
    end
    add_index :kma_artist_applications, [:tenant_id, :status]
    add_index :kma_artist_applications, :email

    create_table :kma_legacy_artist_claims do |t|
      t.references :tenant, null: false, foreign_key: true
      t.references :artist_profile, null: false, foreign_key: { to_table: :kma_artist_profiles }
      t.references :claimant, foreign_key: { to_table: :users }
      t.references :reviewed_by, foreign_key: { to_table: :users }
      t.string :claimant_name, null: false
      t.string :email, null: false
      t.string :relationship, null: false
      t.text :authority_statement, null: false
      t.string :status, null: false, default: "submitted"
      t.text :review_notes
      t.datetime :submitted_at, null: false
      t.datetime :reviewed_at
      t.timestamps
    end
    add_index :kma_legacy_artist_claims, [:tenant_id, :status]
    add_index :kma_legacy_artist_claims, :artist_profile_id
  end
end
