lessons = course.lessons.select(:id, :title, :duration, :course_module_id)
  .order(:position, :id).group_by(&:course_module_id)
json.modules course.course_modules.order(:position, :id) do |mod|
  json.extract! mod, :id, :title
  json.lessons lessons.fetch(mod.id, []), :id, :title, :duration
end

if enrollment
  json.enrollment do
    json.extract! enrollment, :id, :started_lessons, :finished_lessons
  end
end
