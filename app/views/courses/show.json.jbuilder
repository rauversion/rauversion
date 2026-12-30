can_access = @course.content_accessible_to?(current_user)
if @catalog
  json.seo @seo_metadata
  json.partial! "courses/program", course: @course, enrollment: @course_enrollment
  json.resources @course.course_documents.where(lesson_id: nil).order(:id), :id, :title, :name if can_access
end

json.course do
  json.id @course.id
  json.title @course.title
  if @catalog
    json.description sanitize(@course.description, tags: %w[p br b i strong em h2 h3 ul ol li blockquote a], attributes: %w[href])
    json.formatted_price formatted_product_price(@course.price, @course.currency) if @course.paid_enrollment?
  else
    json.description @course.description
  end
  json.category @course.category
  json.level @course.level
  json.duration @course.duration
  json.price @course.price.to_s
  json.currency @course.currency
  json.can_access_content can_access
  json.can_manage @course.owned_by?(current_user)
  json.stripe_ready @course.user.stripe_account_id.present?
  if @course.paid_enrollment?
    json.checkout_quote PaymentProviders::CourseStripeProvider.new(course: @course, user: current_user).quote
  end

  if @course.course_product
    json.course_product  do
      json.id @course.course_product.id
      json.price @course.price.to_f
      json.currency @course.currency
      json.formatted_price number_to_currency(@course.price, unit: "#{@course.currency.upcase} ")
    end
  end
  json.instructor @course.instructor
  json.instructor_title @course.instructor_title
  json.published @course.published
  json.created_at @course.created_at
  json.updated_at @course.updated_at
  json.cover_type @course.cover_type
  json.youtube_url @course.youtube_url if @course.cover_type == "youtube" || @course.owned_by?(current_user)
  if @course.intro_video.attached? && (@course.cover_type == "video" || @course.owned_by?(current_user))
    json.intro_video_url url_for(@course.intro_video)
  end


  json.seo_title @course.seo_title
  json.seo_description @course.seo_description
  json.seo_keywords @course.seo_keywords
  json.max_students @course.max_students
  json.enrollment_type @course.enrollment_type
  json.certificate @course.certificate
  json.featured @course.featured
  json.published @course.published
  json.slug @course.slug

  json.user do
    json.partial! 'users/user', locals: { user: @course.user }
  end

  json.thumbnail_url url_for(@course.thumbnail.variant(resize_to_limit: [1200, 1200])) if @course.thumbnail.attached?
end


if @course_enrollment.present? && !@catalog
  json.enrollment do
    json.partial! 'course_enrollments/enrollment', locals: { course_enrollment: @course_enrollment }
  end
end
