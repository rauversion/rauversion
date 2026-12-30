json.collection @messages do |message|
  json.id message.id
  json.conversation_id message.conversation_id
  json.body message.body
  json.message_type message.message_type
  json.created_at message.created_at
  json.read message.user_id == current_user.id || message.read_by?(@participant)
  json.user do
    json.partial! 'users/user', user: message.user, show_full_name: true
  end
end

json.metadata do
  json.conversation_id @conversation.id
  json.timestamp Time.current
  json.partial! 'shared/pagination_metadata', collection: @messages
end
