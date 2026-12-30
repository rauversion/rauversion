json.partial! "courses/program", course: @course, enrollment: @course_enrollment
json.course do
  json.extract! @course, :id, :title, :slug
  json.thumbnail_url url_for(@course.thumbnail.variant(resize_to_limit: [1200, 1200])) if @course.thumbnail.attached?
end

json.lesson do
  json.extract! @lesson, :id, :title, :duration, :course_module_id
  json.type @lesson.type.presence || @lesson.lesson_type
  json.description sanitize(@lesson.description, tags: %w[p br b i strong em s h2 h3 ul ol li blockquote a hr pre code], attributes: %w[href])
  if @lesson.youtube_url.present?
    json.youtube_url @lesson.youtube_url
  elsif @lesson.video.attached?
    json.video_url stream_course_course_module_lesson_path(@course, @course_module, @lesson, format: :json)
  end
end

json.resources @lesson.course_documents.where(course_id: @course.id).order(:id), :id, :title, :name
