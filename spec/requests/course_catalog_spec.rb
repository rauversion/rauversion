require "rails_helper"

RSpec.describe "Course catalog", type: :request do
  let(:student) { create(:user, confirmed_at: Time.current) }
  let!(:course) { create(:course, title: "Armonía", instructor: "Marta", published: true) }
  let(:section) { create(:course_module, course: course) }
  let!(:lesson) { create(:lesson, course_module: section, description: "Private notes") }

  def catalog(**filters)
    get "/courses.json", params: { catalog: true, **filters }
    expect(response).to have_http_status(:ok)
    response.parsed_body.fetch("collection")
  end

  it "searches published courses, counting lessons without exposing student data" do
    create(:course, title: "Draft", instructor: "Marta", published: false)
    create(:course, title: "Other tenant", instructor: "Marta", tenant: create(:tenant), published: true)
    course.course_enrollments.create!(user: student).finish_lesson(lesson.id)
    expect(catalog(term: "mart").sole).to include("id" => course.id, "lesson_count" => 1, "progress" => nil)
    expect(catalog(term: "armon").sole["formatted_price"]).to include("USD")
    expect(catalog(term: "%")).to be_empty
    expect(catalog(status: "completed")).to be_empty
  end

  it "filters the student's progress against the current syllabus before pagination" do
    sign_in student
    enrollment = course.course_enrollments.create!(user: student)
    other = create(:course, title: "Bajo", published: true)
    other.course_enrollments.create!(user: student)
    11.times { |index| create(:course, title: "Taller #{index}", user: course.user, published: true) }
    expect(catalog.map { |item| item["id"] }).not_to include(course.id)
    expect(response.parsed_body.dig("metadata", "next_page")).to eq(2)
    expect(catalog(status: "completed")).to be_empty
    enrollment.finish_lesson(lesson.id)
    expect(catalog(status: "completed").sole).to include("id" => course.id, "progress" => 100)
    expect(response.parsed_body.dig("metadata", "total_count")).to eq(1)
    expect(catalog(status: "in_progress").sole).to include("id" => other.id, "progress" => 0)
    create(:lesson, course_module: section)
    expect(catalog(status: "in_progress", term: "Armon").sole["progress"]).to eq(50)
  end

  it "returns a safe outline and description to guests, adding resources only with access" do
    course.update!(description: '<p onclick="alert(1)">Intro</p>')
    resource = create(:course_document, course: course, name: "workbook.pdf")
    path = "/courses/#{course.slug}.json?catalog=true"
    get path
    expect(response.parsed_body.dig("course", "description")).to eq("<p>Intro</p>")
    expect(response.parsed_body.dig("modules", 0, "lessons", 0).keys).to match_array(%w[id title duration])
    expect(response.body).not_to include("Private notes", "workbook.pdf")
    expect(response.parsed_body.dig("seo", "url")).to end_with("/courses/#{course.slug}")

    sign_in student
    enrollment = course.course_enrollments.create!(user: student)
    enrollment.finish_lesson(lesson.id)
    get path
    expect(response.parsed_body.dig("resources", 0, "id")).to eq(resource.id)
    expect(response.parsed_body.dig("enrollment", "finished_lessons")).to eq([lesson.id])
  end

  it "shows only course-level resources for open courses and protects invitation-only courses" do
    create(:course_document, course: course, lesson: lesson, title: "Lesson notes")
    create(:course_document, course: course, title: "Course overview")
    path = "/courses/#{course.slug}.json?catalog=true"
    course.update!(enrollment_type: "public", price: 0)
    get path
    expect(response.parsed_body.dig("course", "can_access_content")).to be(true)
    expect(response.parsed_body.fetch("resources").sole["title"]).to eq("Course overview")

    course.update!(enrollment_type: "invite")
    get path
    expect(response.parsed_body.dig("course", "can_access_content")).to be(false)
    expect(response.parsed_body).not_to have_key("resources")
    course.update!(published: false)
    get path
    expect(response).to have_http_status(:not_found)
  end
end
