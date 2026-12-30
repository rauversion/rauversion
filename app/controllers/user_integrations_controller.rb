class UserIntegrationsController < ApplicationController
  before_action :authenticate_user!

  def destroy
    identity = current_user.identities.find_by(id: params[:id])
    return head :not_found unless identity

    removed = identity.destroy
    return head(removed ? :no_content : :unprocessable_entity) if request.format.json?

    flash.now[:notice] = "Integration removed" if removed
    @user = current_user
    @section = "integrations"
    render "user_settings/update"
  end
end
