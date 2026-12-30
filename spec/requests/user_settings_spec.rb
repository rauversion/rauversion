require "rails_helper"

RSpec.describe "UserSettings", type: :request do
  let(:user) do
    create(
      :user,
      confirmed_at: Time.current,
      username: "settings-user",
      display_name: "Settings Artist"
    )
  end

  before do
    sign_in user
  end

  describe "GET /:username/settings.json" do
    it "returns the current display_name" do
      get "/#{user.username}/settings.json"

      expect(response).to have_http_status(:ok)

      payload = JSON.parse(response.body)

      expect(payload.dig("user", "display_name")).to eq("Settings Artist")
      expect(payload.dig("user", "username")).to eq("settings-user")
      expect(payload.fetch("menu_items").pluck("namespace")).to include("radio")
    end

    it "only offers creator tools when available to this account" do
      get "/#{user.username}/settings.json"
      visible = response.parsed_body.fetch("menu_items").reject { |item| item["hidden"] }
      expect(visible.pluck("namespace")).to match_array(%w[profile email security])

      user.update!(role: :artist)
      get "/#{user.username}/settings.json"
      visible = response.parsed_body.fetch("menu_items").reject { |item| item["hidden"] }
      expect(visible.pluck("namespace")).to include("notifications", "podcast", "integrations", "stripe")
    end
  end

  it "changes one notification channel without overwriting the others" do
    user.update!(new_message_app: true, new_message_email: true)
    patch "/#{user.username}/settings/notifications.json", params: { user: { new_message_email: false } }, as: :json
    expect(response).to have_http_status(:ok)
    expect(user.reload.new_message_email).to be(false)
    expect(user.new_message_app).to be(true)
  end

  describe "PATCH /:username/settings/profile.json" do
    it "keeps profile edits when an image is changed and lets the user show their handle again" do
      path = "/#{user.username}/settings/profile.json"
      patch path, params: { user: { hide_username_from_profile: true, bio: "Live sets", city: "Valparaíso" } }, as: :json
      expect(response.parsed_body.dig("user", "hide_username_from_profile")).to be(true)

      avatar = File.open(file_fixture("sample.jpg")) do |file|
        ActiveStorage::Blob.create_and_upload!(io: file, filename: "profile.jpg", content_type: "image/jpeg")
      end
      patch path, params: { user: { avatar: avatar.signed_id } }, as: :json
      expect(user.reload.avatar.blob).to eq(avatar)
      expect(response.parsed_body.dig("user", "hide_username_from_profile")).to be(true)

      patch path, params: { user: { hide_username_from_profile: false } }, as: :json
      expect(response).to have_http_status(:ok)
      expect(user.reload.hide_username_from_profile).to be(false)
      expect(response.parsed_body.fetch("user")).to include("bio" => "Live sets", "city" => "Valparaíso")
    end

    it "returns the new handle for links after a rename and reports duplicates" do
      taken = create(:user, username: "taken-handle")
      patch "/#{user.username}/settings/profile.json", params: { user: { username: taken.username } }, as: :json
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body.dig("errors", "username")).to be_present

      patch "/#{user.username}/settings/profile.json", params: { user: { username: "fresh-handle" } }, as: :json
      expect(response.parsed_body.dig("user", "username")).to eq("fresh-handle")
      expect(user.tenant_profile_for.reload.username).to eq("fresh-handle")
    end

    it "updates the tenant display_name independently from the username" do
      patch "/#{user.username}/settings/profile.json",
        params: {
          user: {
            display_name: "Public Artist",
            username: user.username
          }
        },
        as: :json

      expect(response).to have_http_status(:ok)
      expect(user.reload.display_name).to eq("Settings Artist")
      expect(user.tenant_profile_for(Current.tenant).reload.display_name).to eq("Public Artist")
      expect(user.username).to eq("settings-user")
    end
  end


  describe "account changes through Devise" do
    it "keeps the original email until the new address is verified" do
      email = user.email
      put user_registration_path(format: :json),
        params: { user: { email: "new@example.test", current_password: user.password } }, as: :json
      expect(response).to have_http_status(:ok)

      get "/#{user.username}/settings.json"
      expect(response.parsed_body.fetch("user")).to include("email" => email, "unconfirmed_email" => "new@example.test")
    end

    it "requires the current password to change credentials and keeps the session active" do
      fields = { password: "changed-password", password_confirmation: "changed-password" }
      put user_registration_path(format: :json),
        params: { user: fields.merge(current_password: "wrong-password") }, as: :json
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body["errors"]).to be_present

      put user_registration_path(format: :json),
        params: { user: fields.merge(current_password: user.password) }, as: :json
      expect(response).to have_http_status(:ok)
      expect(user.reload.valid_password?(fields[:password])).to be(true)
      get "/#{user.username}/settings.json"
      expect(response).to have_http_status(:ok)
    end
  end

  describe "PATCH /:username/settings/radio.json" do
    it "connects an Icecast live stream without changing other profile data" do
      patch "/#{user.username}/settings/radio.json",
        params: {
          user: {
            radio_stream_url: "http://127.0.0.1:8000/live.mp3"
          }
        },
        as: :json

      expect(response).to have_http_status(:ok)
      expect(user.reload.radio_stream_url).to eq("http://127.0.0.1:8000/live.mp3")
      expect(JSON.parse(response.body).dig("user", "radio_stream_url")).to eq("http://127.0.0.1:8000/live.mp3")
    end

    it "returns validation errors for an unsupported stream URL" do
      patch "/#{user.username}/settings/radio.json",
        params: { user: { radio_stream_url: "javascript:alert(1)" } },
        as: :json

      expect(response).to have_http_status(:unprocessable_entity)
      expect(JSON.parse(response.body).dig("errors", "radio_stream_url")).to be_present
    end
  end
end
