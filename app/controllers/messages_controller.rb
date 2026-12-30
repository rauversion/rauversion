class MessagesController < ApplicationController
  before_action :authenticate_user!
  before_action :set_conversation
  before_action :ensure_participant

  def create
    return head :conflict unless @conversation.status == "active"

    @message = @conversation.messages.build(message_params)
    @message.user = current_user
    @message.message_type = 'text'

    if @message.save
      render :create, status: :created
    else
      render json: { errors: @message.errors }, status: :unprocessable_entity
    end
  end

  def index
    page = (params[:page] || 1).to_i
    per_page = (params[:per_page] || 20).to_i.clamp(1, 100)
    scope = @conversation.messages.includes(:message_reads, user: { avatar_attachment: :blob })
    # Older pages keep their place even when a new message arrives mid-scroll.
    scope = scope.where("messages.id < ?", params[:before_id].to_i) if params[:before_id].present?
    @messages = scope.order(id: params[:latest] == "true" ? :desc : :asc).page(page).per(per_page)
    @messages.each do |message|
      next if message.user_id == current_user.id || message.read_by?(@participant)
      message.mark_as_read_by(@participant)
    end
  end

  def mark_as_read
    message = @conversation.messages.find(params[:id])

    message.mark_as_read_by(@participant) unless message.user_id == current_user.id
    render json: { success: true }
  end

  private

  def set_conversation
    @conversation = Conversation.find(params[:conversation_id])
  end

  def ensure_participant
    @participant = @conversation.participants.find_by(user: current_user)
    unless @participant
      render json: { error: "Not authorized" }, status: :unauthorized
    end
  end

  def message_params
    params.require(:message).permit(:body)
  end
end
