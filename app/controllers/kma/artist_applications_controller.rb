module Kma
  class ArtistApplicationsController < ApplicationController
    def new
      render_blank
    end

    def create
      application = ArtistApplication.new(application_params)
      application.tenant = Current.tenant || Tenant.central
      application.applicant = current_user

      if application.save
        render json: {
          ok: true,
          message: "Your artist application has been received for editorial review.",
          application_id: application.id,
          status: application.status
        }, status: :created
      else
        render json: { ok: false, errors: application.errors.to_hash(true) }, status: :unprocessable_entity
      end
    end

    private

    def application_params
      params.require(:artist_application).permit(
        :artist_name,
        :contact_name,
        :email,
        :country,
        :biography,
        :rights_declaration,
        music_links: []
      )
    end
  end
end
