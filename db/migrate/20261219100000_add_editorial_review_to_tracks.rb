class AddEditorialReviewToTracks < ActiveRecord::Migration[8.1]
  def up
    add_column :tracks, :editorial_status, :string, null: false, default: "pending_review"
    add_column :tracks, :rights_status, :string, null: false, default: "unverified"
    add_column :tracks, :editorial_notes, :text
    add_column :tracks, :editorial_reviewed_at, :datetime
    add_reference :tracks, :editorial_reviewed_by, foreign_key: { to_table: :users }

    # Preserve the existing public catalogue during the transition. Only new
    # uploads enter pending_review; legacy tracks remain visible until audited.
    execute "UPDATE tracks SET editorial_status = 'legacy'"

    add_index :tracks, [:tenant_id, :editorial_status]
    add_index :tracks, [:tenant_id, :rights_status]
  end

  def down
    remove_index :tracks, column: [:tenant_id, :rights_status]
    remove_index :tracks, column: [:tenant_id, :editorial_status]
    remove_reference :tracks, :editorial_reviewed_by, foreign_key: true
    remove_column :tracks, :editorial_reviewed_at
    remove_column :tracks, :editorial_notes
    remove_column :tracks, :rights_status
    remove_column :tracks, :editorial_status
  end
end
