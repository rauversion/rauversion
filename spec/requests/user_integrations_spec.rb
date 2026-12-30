require "rails_helper"

RSpec.describe "UserIntegrations", type: :request do
  let(:user) { create(:user, confirmed_at: Time.current) }

  before { sign_in user }

  it "exposes the connected account identifier and removes the selected integration" do
    identity = user.identities.create!(provider: "discord", uid: "demo-user")
    get "/#{user.username}/settings.json"
    expect(response.parsed_body.dig("user", "oauth_credentials")).to eq([
      { "id" => identity.id, "provider" => "discord", "uid" => "demo-user" }
    ])

    expect {
      delete user_integration_path(user.username, identity, format: :json)
    }.to change { user.identities.count }.by(-1)
    expect(response).to have_http_status(:no_content)
  end

  it "leaves a different user's integrations untouched" do
    other = create(:user)
    identity = other.identities.create!(provider: "discord", uid: "another-demo-user")
    expect {
      delete user_integration_path(user.username, identity, format: :json)
    }.not_to change { other.identities.count }
    expect(response).to have_http_status(:not_found)
  end
end
