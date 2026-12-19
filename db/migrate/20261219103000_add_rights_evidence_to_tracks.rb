class AddRightsEvidenceToTracks < ActiveRecord::Migration[8.1]
  def change
    add_column :tracks, :rights_evidence_reference, :string
    add_column :tracks, :rights_verified_at, :datetime
    add_reference :tracks, :rights_verified_by, foreign_key: { to_table: :users }
  end
end
