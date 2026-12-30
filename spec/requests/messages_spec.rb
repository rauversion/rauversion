require "rails_helper"

RSpec.describe "Messages", type: :request do
  include ActionCable::TestHelper

  let(:reader) { create(:user, confirmed_at: Time.current) }
  let(:sender) { create(:user) }
  let(:conversation) { create(:conversation, messageable: sender) }
  let(:path) { conversation_messages_path(conversation, format: :json) }

  before do
    conversation.add_participant(sender, "owner")
    conversation.add_participant(reader)
    sign_in reader
  end

  it "loads recent messages first, then earlier ones without skipping a concurrent arrival" do
    messages = create_list(:message, 4, conversation: conversation, user: sender)
    get path, params: { latest: true, per_page: 2 }
    expect(response.parsed_body["collection"].pluck("id")).to eq(messages.last(2).reverse.map(&:id))
    expect(response.parsed_body.fetch("collection").pluck("read")).to eq([true, true])
    expect(response.parsed_body.dig("metadata", "next_page")).to eq(2)
    expect(reader.unread_messages_count).to eq(2)

    fresh = create(:message, conversation: conversation, user: sender)
    get path, params: { latest: true, per_page: 2, before_id: messages[2].id }
    expect(response.parsed_body["collection"].pluck("id")).to eq(messages.first(2).reverse.map(&:id))
    expect(response.parsed_body.dig("metadata", "next_page")).to be_nil
    expect(reader.unread_messages_count).to eq(1)

    2.times { put mark_as_read_conversation_message_path(conversation, fresh, format: :json) }
    expect(reader.unread_messages_count).to eq(0)
    expect(fresh.message_reads.count).to eq(1)
  end

  it "identifies the thread on replies and never counts a reply as unread for its author" do
    events = capture_broadcasts(NotificationsChannel.broadcasting_for(sender)) do
      post path, params: { message: { body: "One\nTwo" } }, as: :json
    end
    expect(response).to have_http_status(:created)
    expect(response.parsed_body["message"]).to include("conversation_id" => conversation.id, "body" => "One\nTwo")
    expect(events.pluck("type")).to eq(["new_message"])
    expect(events.first.dig("message", "id")).to eq(response.parsed_body.dig("message", "id"))
    expect(sender.unread_messages_count).to eq(1)
    expect(reader.unread_messages_count).to be_zero
  end

  it "does not accept replies to archived or closed threads" do
    %w[archived closed].each do |status|
      conversation.update!(status: status)
      post path, params: { message: { body: "Test" } }, as: :json
      expect(response).to have_http_status(:conflict)
    end
    expect(conversation.messages).to be_empty
  end

  it "only lists and accepts messages for participants" do
    sign_in create(:user, confirmed_at: Time.current)
    get path
    expect(response).to have_http_status(:unauthorized)
    post path, params: { message: { body: "Test" } }, as: :json
    expect(response).to have_http_status(:unauthorized)
  end
end
