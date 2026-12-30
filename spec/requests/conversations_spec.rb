require "rails_helper"

RSpec.describe "Conversations", type: :request do
  let(:owner) { create(:user, confirmed_at: Time.current) }
  let(:artist) { create(:user, confirmed_at: Time.current) }
  let(:conversation) { create(:conversation, messageable: owner) }

  before { sign_in owner }

  it "opens the inbox and permalink directly and restricts the thread to participants" do
    conversation.add_participant(owner, "owner")
    [conversations_path, conversation_path(conversation)].each do |path|
      get path
      expect(response).to be_successful
      expect(response.body).to include("react-root")
    end
    sign_in artist
    get conversation_path(conversation, format: :json)
    expect(response).to have_http_status(:unauthorized)
    get conversations_path(format: :json)
    expect(response.parsed_body).to eq([])
  end

  it "serves the composer on direct navigation" do
    get new_conversation_path
    expect(response).to be_successful
    expect(response.body).to include("react-root")
  end

  it "creates the first message and group in one request without duplicating the sender" do
    other = create(:user)
    post conversations_path(format: :json), params: {
      conversation: { subject: "Lineup" }, initial_message: "Sound check",
      participant_ids: [artist.id, other.id, owner.id, artist.id]
    }, as: :json
    expect(response).to have_http_status(:created)
    thread = response.parsed_body.fetch("conversation")
    expect(thread.dig("last_message", "body")).to eq("Sound check")
    expect(thread["participants"].map { |p| p.dig("user", "id") }).to match_array([owner.id, artist.id, other.id])
    expect(Conversation.find(thread["id"]).owner).to eq(owner)
  end

  it "does not leave empty conversations when the first message or recipients are missing" do
    expect {
      [[[], "Hello"], [[owner.id], "Hello"], [[artist.id], "  "]].each do |ids, text|
        post conversations_path(format: :json), params: {
          conversation: { subject: "Lineup" }, initial_message: text, participant_ids: ids
        }, as: :json
        expect(response).to have_http_status(:unprocessable_entity)
      end
    }.not_to change(Conversation, :count)
  end

  it "returns the last preview and a personal unread count, including in group threads" do
    me = conversation.add_participant(owner, "owner")
    them = conversation.add_participant(artist)
    conversation.add_participant(create(:user))
    read = create(:message, conversation: conversation, user: artist)
    read.mark_as_read_by(me)
    create(:message, conversation: conversation, user: artist).mark_as_read_by(them)
    sent = create(:message, conversation: conversation, user: owner, body: "See you")
    create(:conversation, messageable: artist)

    get conversations_path(format: :json)
    expect(response.parsed_body.length).to eq(1)
    thread = response.parsed_body.first
    expect(thread["unread_messages_count"]).to eq(1)
    expect(thread.dig("last_message", "id")).to eq(sent.id)
    expect(thread.dig("last_message", "read")).to be(true)
    expect(owner.unread_messages_count).to eq(1)
  end

  it "keeps status controls exclusive to the owner and supports reopening" do
    conversation.add_participant(owner, "owner")
    conversation.add_participant(artist)
    post archived_conversation_path(conversation, format: :json)
    expect(response.parsed_body.dig("conversation", "status")).to eq("archived")
    post close_conversation_path(conversation, format: :json)
    expect(response.parsed_body.dig("conversation", "status")).to eq("closed")
    sign_in artist
    post activate_conversation_path(conversation, format: :json)
    expect(response).to have_http_status(:unauthorized)
    sign_in owner
    post activate_conversation_path(conversation, format: :json)
    expect(response.parsed_body.dig("conversation", "status")).to eq("active")
  end
end
