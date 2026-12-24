class CreateIpBlocks < ActiveRecord::Migration[8.1]
  def change
    create_table :ip_blocks do |t|
      t.string :ip_address, null: false, limit: 45
      t.string :reason, limit: 250
      t.references :created_by, foreign_key: { to_table: :users, on_delete: :nullify }
      t.timestamps
    end

    add_index :ip_blocks, :ip_address, unique: true
  end
end
