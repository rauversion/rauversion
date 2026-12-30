class StoreController < ApplicationController
  include PageMetadata

  def index
    listing(Product.visibles.storefront)
  end

  def music
    listing(Products::MusicProduct.visibles)
  end

  def gear
    listing(Products::GearProduct.visibles)
  end

  def merch
    listing(Products::MerchProduct.visibles)
  end

  def accessories
    listing(Products::AccessoryProduct.visibles)
  end

  def services
    scope = Products::ServiceProduct.visibles
    scope = scope.where(service_kind: params[:kind]) if params[:kind].present?
    listing(scope)
  end

  def performers
    listing(Products::ServiceProduct.visibles.where(service_kind: "performance"))
  end

  def classes
    listing(Products::ServiceProduct.visibles.where(service_kind: "education"))
  end

  def feedback
    listing(Products::ServiceProduct.visibles.where(category: "feedback"))
  end

  private

  def listing(scope)
    set_page_metadata(
      title: I18n.t("menu.store"),
      description: I18n.t("store.index.store_subtitle"),
      image: "#{request.base_url}#{AlbumsHelper.default_image_sqr}",
      url: request.base_url + request.path.delete_suffix(".json"),
      type: "website"
    )
    respond_to do |format|
      format.html do
        if action_name == "index" && layout_by_resource != "react"
          render :index
        else
          render_blank
        end
      end
      format.json do
        @showcase = action_name == "index" && params[:showcase] == "true"
        if @showcase
          @products = showcase_products(scope)
        else
          scope = filter_products(scope)
          counts = scope.group(:category).count.transform_keys(&:to_s)
          @category_counts = counts.merge("all" => counts.values.sum)
          category = params[:category].presence || params[:subcategory].presence
          scope = scope.by_category(category) if category
          @products = scope.catalog_cards.page(params[:page]).per(12)
        end
        render :index
      end
    end
  end

  def showcase_products(scope)
    # Rank each shelf independently so a busy category can't displace the others.
    ranked = scope.select(<<~SQL)
      products.*, ROW_NUMBER() OVER (
        PARTITION BY products.type,
          CASE WHEN products.type = 'Products::ServiceProduct' AND products.service_kind = 'performance' THEN 1 ELSE 0 END
        ORDER BY products.created_at DESC, products.id DESC
      ) AS shelf_position
    SQL
    Product.from(ranked, :products).where("shelf_position <= 3").catalog_cards
  end

  def filter_products(scope)
    if params[:delivery].present? && scope.klass == Products::ServiceProduct
      methods = %w[hybrid both].include?(params[:delivery]) ? %w[hybrid both] : [params[:delivery]]
      scope = scope.where("products.data ->> 'delivery_method' IN (?)", methods)
    end
    return scope if params[:term].blank?

    term = "%#{Product.sanitize_sql_like(params[:term].to_s.strip)}%"
    sellers = TenantProfile.for_tenant.where("username ILIKE :q OR display_name ILIKE :q", q: term).select(:user_id)
    scope.where("products.title ILIKE :q OR products.brand ILIKE :q OR products.model ILIKE :q OR products.description ILIKE :q", q: term)
         .or(scope.where(user_id: sellers))
  end
end
