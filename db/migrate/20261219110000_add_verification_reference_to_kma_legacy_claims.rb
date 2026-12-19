class AddVerificationReferenceToKmaLegacyClaims < ActiveRecord::Migration[8.1]
  def change
    add_column :kma_legacy_artist_claims, :verification_reference, :string
  end
end
