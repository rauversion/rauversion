require "rails_helper"

RSpec.describe NotificationsChannel, type: :channel do
  it "uses the signed-in user's inbox and general notification streams" do
    user = create(:user)
    other = create(:user)
    stub_connection current_user: user

    subscribe user_id: other.id

    expect(subscription).to be_confirmed
    expect(subscription).to have_stream_for(user)
    expect(subscription).not_to have_stream_for(other)
    expect(subscription).to have_stream_from("notifications_#{user.id}")
  end
end
