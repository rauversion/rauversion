class ArticlesController < ApplicationController
  include PageMetadata

  before_action :authenticate_user!, except: [:index, :show, :categories, :tags]

  def index
    category = params[:category].presence || params[:id].presence
    @categories = published_categories
    if category
      # Older links use a FriendlyId slug. The menu uses a section name, which
      # may have been seeded more than once with different FriendlyId suffixes.
      @current_category = @categories.find { |item| item.slug == category || item.id.to_s == category } ||
        @categories.find { |item| item.section_key == category }
    end

    set_magazine_metadata
    return render_blank if request.format.html? && layout_by_resource == "react"

    @articles = public_articles.order(created_at: :desc, id: :desc)
    if category
      ids = @categories.select { |item| item.section_key == @current_category&.section_key }.map(&:id)
      @articles = @articles.where(category_id: ids)
    end
    if params[:tag].present?
      @articles = @articles.where("tags @> ARRAY[?]::varchar[]", [params[:tag].to_s.downcase])
    end
    if params[:term].present?
      term = "%#{Post.sanitize_sql_like(params[:term].to_s.strip)}%"
      @articles = @articles.where("posts.title ILIKE :term OR posts.excerpt ILIKE :term", term: term)
    end

    @articles = @articles.page(params[:page]).per(params[:catalog] == "true" ? 10 : 1)
    @popular_tags = popular_tags

    respond_to do |format|
      format.html
      format.json
      format.turbo_stream
    end
  end

  def new
    @article = current_user.posts.for_tenant.new
  end

  def show
    @post = Post.published.friendly.find(params[:id])

    set_page_metadata(
      title: @post.title,
      description: helpers.article_teaser(@post).presence || @post.title,
      image: @post.cover.attached? ? rails_blob_url(@post.cover) : default_article_image,
      image_alt: @post.title,
      url: article_url(@post, format: nil),
      type: "article"
    )
    return render_blank if request.format.html? && layout_by_resource == "react"

    if request.format.json? && params[:catalog] == "true"
      @related = public_articles.where.not(id: @post.id)
        .in_order_of(:category_id, [@post.category_id], filter: false)
        .order(created_at: :desc, id: :desc).limit(3)
    end

    respond_to do |format|
      format.html
      format.json
    end
  end

  def preview
    @post = Post.find_signed(params[:id])
    raise ActiveRecord::RecordNotFound unless @post&.tenant_id == Current.tenant.id
    return render_blank if request.format.html? && layout_by_resource == "react"

    render "show"
  end

  def create
    @article = current_user.posts.for_tenant.new(article_params)

    respond_to do |format|
      if @article.save
        format.html { redirect_to article_url(@article), notice: "Article was successfully created." }
        format.json { render json: { article: { id: @article.id, slug: @article.slug } }, status: :created }
      else
        format.html { render :new, status: :unprocessable_entity }
        format.json { render_validation_errors(@article) }
      end
    end
  end

  def edit
    @article = current_user.posts.for_tenant.friendly.find(params[:id])
  end

  def update
    @article = current_user.posts.for_tenant.friendly.find(params[:id])
    
    # Handle cover attachment if blob_id is present
    if params.dig(:post, :cover_blob_id).present?
      @article.cover.attach(params[:post][:cover_blob_id])
      
      # Handle crop data if present
      if params.dig(:post, :crop_data).present?
        @article.update(crop_data: params[:post][:crop_data])
      end
    end

    if @article.update(article_params)
      render json: {
        article: serialized_article(@article)
      }
    else
      render_validation_errors(@article)
    end
  end

  def destroy
    @article = current_user.posts.for_tenant.find(params[:id])
    @article.destroy

    respond_to do |format|
      format.html { redirect_to articles_url, notice: "Article was successfully destroyed." }
      format.json { render json: { article: { id: @article.id, slug: @article.slug } }, status: :ok }
    end
  end

  def mine
    @tab = params[:tab] || "all"
    @posts = case @tab
    when "published"
      current_user.posts.published
    when "draft"
      current_user.posts.draft
    else
      current_user.posts.for_tenant
    end

    @posts = @posts
    .latests
    .page(params[:page]).per(10)
  end

  def categories
    @categories = published_categories
    respond_to { |format| format.json }
  end

  def tags
    @popular_tags = popular_tags
    respond_to { |format| format.json }
  end

  private

  def public_articles
    Post.published.with_attached_cover
      .includes(:category, user: { avatar_attachment: :blob })
  end

  def published_categories
    Category.joins(:posts).merge(Post.published)
      .select("categories.*, COUNT(posts.id) as posts_count")
      .group("categories.id")
      .order("posts_count DESC, categories.id ASC")
  end

  def popular_tags
    Post.published.where.not(tags: [])
      .select("unnest(tags) as tag, count(*) as count")
      .group("unnest(tags)")
      .order("count DESC, tag ASC")
      .limit(10)
  end

  def default_article_image
    "#{request.base_url}#{AlbumsHelper.default_image_sqr}"
  end

  def set_magazine_metadata
    section = @current_category&.section_key
    title = I18n.t("menu.magazine")
    if section
      label = I18n.t("menu_main.magazine.#{section}.title", default: @current_category.name)
      title = "#{label} · #{title}"
    end
    set_page_metadata(
      title: title,
      description: I18n.t("articles.selected_articles"),
      image: default_article_image,
      url: section ? "#{articles_url(format: nil)}/c/#{section}" : articles_url(format: nil),
      type: "website"
    )
  end

  def article_params
    params.require(:post).permit(
      :title, 
      :crop_data,
      :excerpt, 
      :private, 
      :state, 
      :category_id,
      tags: [],
      body: {}
    )
  end

  def render_validation_errors(record)
    render json: {
      errors: record.errors.to_hash,
      full_errors: record.errors.full_messages
    }, status: :unprocessable_entity
  end

  def serialized_article(record)
    record.as_json(
      only: [:id, :title, :body, :state, :private, :excerpt, :tags, :slug]
    ).merge(
      "signed_id" => record.signed_id,
      "cover_url" => record.cover.attached? ? url_for(record.cover) : nil,
      "category" => record.category&.as_json(only: [:id, :name])
    )
  end
end
