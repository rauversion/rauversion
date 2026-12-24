module Api
  module Admin
    class IpBlocksController < BaseController
      before_action :ensure_platform_admin!

      def index
        blocks = IpBlock.includes(:created_by).order(id: :desc)
        query = params[:query].to_s.strip
        if query.present?
          term = IpBlock.canonical_ip(query) || query
          blocks = blocks.where("ip_address ILIKE :term OR reason ILIKE :term",
            term: "%#{IpBlock.sanitize_sql_like(term)}%")
        end

        blocks = blocks.page(params[:page]).per(25)
        render json: {
          current_ip: IpBlock.canonical_ip(Current.ip_address),
          ip_blocks: blocks.map { |block| serialize(block) },
          total_count: blocks.total_count,
          total_pages: blocks.total_pages
        }
      end

      def create
        block = IpBlock.new(params.expect(ip_block: [:ip_address, :reason]))
        block.created_by = current_user

        if block.save
          render json: serialize(block), status: :created
        else
          render json: { errors: block.errors.to_hash }, status: :unprocessable_content
        end
      rescue ActiveRecord::RecordNotUnique
        block.errors.add(:ip_address, :taken)
        render json: { errors: block.errors.to_hash }, status: :conflict
      end

      def destroy
        IpBlock.find(params[:id]).destroy!
        head :no_content
      end

      private

      def ensure_platform_admin!
        return if platform_admin?

        render json: { error: "Forbidden" }, status: :forbidden
      end

      def serialize(block)
        {
          id: block.id,
          ip_address: block.ip_address,
          reason: block.reason,
          created_by: block.created_by&.username,
          created_at: block.created_at
        }
      end
    end
  end
end
