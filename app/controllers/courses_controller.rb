class CoursesController < ApplicationController
  include CourseAccess
  include PageMetadata
  before_action :require_course_user!, only: [:create, :mine]
  before_action :set_course, except: [:index, :mine, :create]
  before_action :require_visible_course!, only: [:show, :show_lesson]
  before_action :require_course_content!, only: [:show_lesson]
  before_action :require_course_owner!, except: [:index, :mine, :create, :show, :show_lesson]

  def index
    set_page_metadata(
      title: I18n.t("courses.admin_page.courses"),
      description: I18n.t("gallery.courses.intro"),
      image: "#{request.base_url}/images/store/394bbc46-ea3c-4ea3-ac19-c6c1c5038c8a.png",
      url: courses_url(format: nil),
      type: "website"
    )
    respond_to do |format|
      format.json do
        if params[:catalog] == "true"
          load_catalog
          render :catalog
        else
          @courses = Course.published.page(params[:page]).per(10)
          render :index
        end
      end
      format.html { render_blank }
    end
  end

  def mine
    respond_to do |format|
      format.json { 
        @courses = current_user.courses.for_tenant.page(params[:page]).per(10)
        render :index 
      }
      format.html { render_blank }
    end
  end

  def show
    @catalog = params[:catalog] == "true"
    if (@catalog || params[:get_enrollment]) && current_user
      @course_enrollment = CourseEnrollment.find_by(
        user_id: current_user.id, 
        course_id: @course.id
      )
    end

    get_meta_tags if @course

    respond_to do |format|
      format.json { render :show }
      format.html { render_blank }
    end
  end

  def create
    @course = current_user.courses.build(course_params.except(:price))
    @course.product_price = course_params[:price] if course_params.key?(:price)
    if @course.save
      render :show, status: :created
    else
      render json: { errors: @course.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    if @course.destroy
      head :no_content
    else
      render json: { errors: @course.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def edit
    @course = current_user.courses.for_tenant.friendly.find(params[:id])
    respond_to do |format|
      format.json { render json: @course }
      format.html { render_blank }
    end
  end

  def update
    @course = current_user.courses.for_tenant.friendly.find(params[:id])
    @course.assign_attributes(course_params.except(:price))
    @course.product_price = course_params[:price] if course_params.key?(:price)
    if @course.save
      render :show, status: :ok
    else
      render json: { errors: @course.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def show_lesson
    @lesson = @course.lessons.find(params[:lesson_id])
    @course_module = @lesson.course_module

    respond_to do |format|
      format.json do
        @course_enrollment = @course.course_enrollments.find_by(user: current_user) if current_user
        render(params[:catalog] == "true" ? "lessons/catalog" : "lessons/show_lessons")
      end
      format.html do
        set_meta_tags(title: [@lesson.title, @course.title])
        render_blank
      end
    end
  end

  # GET /courses/:id/enrollments
  def enrollments
    @course = current_user.courses.for_tenant.friendly.find(params[:id])
    if @course
      @enrollments = @course.course_enrollments.includes(:user)
      respond_to do |format|
        format.json { render "course_enrollments/index" }
      end
    else
      render json: { error: "Course not found" }, status: :not_found
    end
  end

  # POST /courses/:id/invite
  def invite
    email = params[:email].to_s.strip.downcase
    if email.blank?
      return render json: { error: "Email is required" }, status: :unprocessable_entity
    end

    pass = SecureRandom.hex(16)
    username = email.split('@').first
    user = User.find_by(email: email) || User.create(email: email, password: pass, password_confirmation: pass, username: "#{username}-#{Time.now.to_i}" )
    
    return render json: { error: user.errors.full_messages }, status: :unprocessable_entity unless user.persisted?
    enrollment = @course.course_enrollments.find_by(user_id: user.id)

    if enrollment
      render json: { error: "User already enrolled" }, status: :unprocessable_entity
    else
      enrollment = @course.course_enrollments.create(user_id: user.id)
      if enrollment.persisted?
        render json: { success: true, enrollment: enrollment }, status: :created
      else
        render json: { error: enrollment.errors.full_messages }, status: :unprocessable_entity
      end
    end
  end

  private

  def load_catalog
    scope = Course.published
    if params[:term].present?
      term = "%#{Course.sanitize_sql_like(params[:term].to_s.strip)}%"
      authors = TenantProfile.for_tenant.where("username ILIKE :q OR display_name ILIKE :q", q: term)
      scope = scope.where("title ILIKE :q OR instructor ILIKE :q", q: term).or(scope.where(user_id: authors.select(:user_id)))
    end

    if %w[in_progress completed].include?(params[:status])
      @progress = CourseEnrollment.progress_by_course(current_user, scope)
      ids = @progress.filter_map do |id, percent|
        status = percent == 100 ? "completed" : "in_progress"
        id if status == params[:status]
      end
      scope = scope.where(id: ids)
    end

    @courses = scope.order(Arel.sql("featured IS TRUE DESC"), created_at: :desc, id: :desc)
      .preload(:course_product, :user).with_attached_thumbnail.page(params[:page]).per(12)
    ids = @courses.map(&:id)
    @progress ||= CourseEnrollment.progress_by_course(current_user, ids)
    @lesson_counts = Lesson.joins(:course_module).where(course_modules: { course_id: ids }).group("course_modules.course_id").count
  end

  def set_course
    @course = Course.for_tenant.friendly.find(params[:course_id] || params[:id])
  end

  def course_params
    params.require(:course).permit(
      :title, :description,
      :category, 
      :level, 
      :duration, 
      :price,
      :instructor, 
      :instructor_title, 
      :thumbnail,
      :cover_type,
      :intro_video,
      :youtube_url,
      :seo_title,
      :seo_description,
      :seo_keywords,
      :max_students,
      :enrollment_type,
      :certificate,
      :featured,
      :published,
      :slug
    )
  end

  def get_meta_tags
    description = @course.seo_description.presence || @course.description
    set_page_metadata(
      title: @course.seo_title.presence || @course.title,
      description: CGI.unescapeHTML(helpers.strip_tags(description).to_s).squish.truncate(180),
      image: @course.thumbnail.attached? ? url_for(@course.thumbnail) : "#{request.base_url}#{AlbumsHelper.default_image_sqr}",
      url: course_url(@course, format: nil),
      type: "website"
    )
    set_meta_tags(keywords: @course.seo_keywords.presence || @course.category)
  end
end
