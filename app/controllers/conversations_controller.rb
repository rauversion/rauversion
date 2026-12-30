class ConversationsController < ApplicationController
  before_action :authenticate_user!
  before_action :set_conversation, only: [:show, :archived, :close, :activate]

  def index
    return render_blank if request.format.html?

    @conversations = current_user.conversations.order(updated_at: :desc).includes(participants: { user: { avatar_attachment: :blob } })
    ids = @conversations.map(&:id)
    latest = Message.where(conversation_id: ids).group(:conversation_id).select("MAX(messages.id)")
    @last_messages = Message.where(id: latest).includes(:message_reads, user: { avatar_attachment: :blob }).index_by(&:conversation_id)
    @unread_counts = current_user.unread_messages.group(:conversation_id).count(:id)
  end

  def new
    render_blank
  end

  def show
    return head :unauthorized unless @conversation.participant?(current_user)
    render_blank if request.format.html?
  end

  def create
    recipients = User.where(id: params[:participant_ids]).where.not(id: current_user.id).to_a
    if params.key?(:initial_message) && recipients.empty?
      return render json: { errors: { participant_ids: ["required"] } }, status: :unprocessable_entity
    end

    # Participant and message notifications run after the entire thread commits.
    Conversation.transaction do
      @conversation = Conversation.create!(
        subject: params.require(:conversation).permit(:subject)[:subject],
        messageable: current_user, status: "active"
      )
      @conversation.participants.create!(user: current_user, role: "owner")
      recipients.each { |user| @conversation.participants.create!(user: user, role: "member") }
      if params.key?(:initial_message)
        @conversation.messages.create!(user: current_user, message_type: "text", body: params[:initial_message])
      end
    end
    render :show, status: :created
  rescue ActiveRecord::RecordInvalid => e
    render json: { errors: e.record.errors }, status: :unprocessable_entity
  end

  def archived
    change_status("archived")
  end

  def close
    change_status("closed")
  end

  def activate
    change_status("active")
  end

  private

  def set_conversation
    @conversation = Conversation.find(params[:id])
  end

  def change_status(status)
    return head :unauthorized unless @conversation.participants.find_by(user: current_user)&.can_manage?

    @conversation.update!(status: status)
    @conversation.participants.includes(:user).each do |participant|
      NotificationsChannel.broadcast_to(
        participant.user,
        { type: "conversation_status_changed", conversation_id: @conversation.id, status: status }
      )
    end
    render :show
  end
end
