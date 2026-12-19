module Kma
  class ArtistProfilesController < ApplicationController
    def index
      profiles = ArtistProfile.published.where(tenant: Current.tenant).order(:display_name)
      profiles = profiles.where(catalogue_tier: params[:tier]) if params[:tier].present? && ArtistProfile::CATALOGUE_TIERS.include?(params[:tier])
      profiles = profiles.where(life_status: params[:life_status]) if params[:life_status].present? && ArtistProfile::LIFE_STATUSES.include?(params[:life_status])
      profiles = profiles.where("display_name ILIKE :query OR biography ILIKE :query", query: "%#{params[:q].to_s.strip}%") if params[:q].present?

      page = profiles.page(params[:page]).per(24)
      respond_to do |format|
        format.html { render_blank }
        format.json do
          render json: {
            artists: page.map { |profile| profile_payload(profile) },
            pagination: {
              current_page: page.current_page,
              total_pages: page.total_pages,
              total_count: page.total_count
            }
          }
        end
      end
    end

    def show
      @artist = ArtistProfile.published.find_by!(tenant: Current.tenant, slug: params[:slug])
      @tracks = @artist.tracks.merge(Track.published)
        .includes(:kma_artist_profile_tracks, cover_attachment: :blob)
        .order("kma_artist_profile_tracks.position ASC, tracks.created_at DESC")

      set_meta_tags(
        title: "#{@artist.display_name} | KMA Artist Catalogue",
        description: @artist.biography.to_s.truncate(180)
      )

      respond_to do |format|
        format.html { render_blank }
        format.json do
          render json: {
            artist: profile_payload(@artist).merge(
              claimable: @artist.claim_status.in?(%w[unclaimed claim_pending]),
              claim_status: @artist.claim_status
            ),
            tracks: @tracks.map do |track|
              {
                id: track.id,
                title: track.title,
                slug: track.slug,
                description: track.description,
                genre: track.genre,
                cover_url: track.cover_url(:medium),
                role: track.kma_artist_profile_tracks.find_by(artist_profile_id: @artist.id)&.role
              }
            end
          }
        end
      end
    rescue ActiveRecord::RecordNotFound
      render status: :not_found, plain: "Artist profile not found"
    end

    private

    def profile_payload(profile)
      {
        id: profile.id,
        slug: profile.slug,
        display_name: profile.display_name,
        biography: profile.biography,
        country: profile.country,
        region: profile.region,
        life_status: profile.life_status,
        catalogue_tier: profile.catalogue_tier,
        published_at: profile.published_at
      }
    end
  end
end
