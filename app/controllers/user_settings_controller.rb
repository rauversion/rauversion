class UserSettingsController < ApplicationController
  before_action :authenticate_user!
  before_action :disable_footer
  before_action :set_user

  def show
    @section = params[:section] || "profile"
    if @user.podcaster_info.blank? && params[:section] == "podcast"
      @user.build_podcaster_info
    end
    render_blank
  end

  def index
    @section = params[:section] || "profile"
    respond_to do |format|
      format.html { render_blank }
      format.json
    end
  end

  def update
    @section = params[:section]

    respond_to do |format|
      if update_user
        format.json { render :update }
      else
        format.json { render json: { errors: @user.errors.messages }, status: :unprocessable_entity }
      end
    end
  end

  def podcast
    respond_to do |format|
      if update_user
        format.json { render :update }
      else
        format.json { render json: { errors: @user.errors.messages }, status: :unprocessable_entity }
      end
    end
  end

  def social_links
    respond_to do |format|
      if update_user
        format.json { render :update }
      else
        format.json { render json: { errors: @user.errors.messages }, status: :unprocessable_entity }
      end
    end
  end

  private

  def set_user
    @user = current_user
    @tenant_profile = Current.tenant_profile
  end

  def update_user
    attrs = user_attributes
    profile_attrs = attrs.extract!(:display_name, :first_name, :last_name, :country, :city, :bio)
    updated = false

    User.transaction do
      raise ActiveRecord::Rollback unless @user.update(attrs)

      unless @tenant_profile.update(profile_attrs)
        @tenant_profile.errors.each do |error|
          @user.errors.add(error.attribute, error.message)
        end
        raise ActiveRecord::Rollback
      end

      updated = true
    end

    updated
  end

  def user_attributes
    attrs = params.require(:user).permit(
      :username,
      :display_name,
      :hide_username_from_profile,
      :email,
      :first_name,
      :last_name,
      :country,
      :city,
      :bio,
      :current_password,
      :avatar,
      :avatar_blob_id,
      :profile_header,
      :profile_header_blob_id,
      :page_title,
      :page_description,
      :google_analytics_id,
      :facebook_pixel,
      :mailing_list_subscription,
      :display_sensitive_content,
      :age_restriction,
      :new_follower_email,
      :new_follower_app,
      :repost_of_your_post_email,
      :repost_of_your_post_app,
      :new_post_by_followed_user_email,
      :new_post_by_followed_user_app,
      :like_and_plays_on_your_post_app,
      :comment_on_your_post_email,
      :comment_on_your_post_app,
      :suggested_content_email,
      :suggested_content_app,
      :new_message_email,
      :new_message_app,
      :like_and_plays_on_your_post_email,
      :email_sign_up,
      :google_analytics_id,
      :facebook_pixel_id,
      :social_title,
      :social_description,
      :sensitive_content,
      :age_restriction,
      :radio_stream_url,

      podcaster_info_attributes: [
        :id,
        :title, :about, :description, :avatar, :active,
        :spotify_url, :apple_podcasts_url, :google_podcasts_url, :stitcher_url, :overcast_url, :pocket_casts_url,
        podcaster_hosts_ids: []
      ]
    )

    if attrs[:current_password].present?
      attrs
    else
      attrs.except(:email, :current_password)
    end
  end

  def podcaster_info_params
    params.require(:podcaster_info).permit(
      :title, :description, :category, :language, :explicit,
      :owner_name, :owner_email, :author, :avatar,
      :spotify_url, :apple_podcasts_url, :google_podcasts_url,
      :stitcher_url, :overcast_url, :pocket_casts_url,
      podcaster_hosts_ids: []
    )
  end
end
