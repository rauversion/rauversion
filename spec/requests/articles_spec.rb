require "rails_helper"

RSpec.describe "Articles", type: :request do
  describe "public magazine" do
    let(:author) { create(:user, role: :artist, confirmed_at: Time.current) }
    let(:category) { create(:category, name: "Interviews", slug: "interviews-copy") }

    def publish(**attributes)
      create(:post, :published, user: author, category: category, **attributes)
    end

    def catalog(**filters)
      get articles_path(format: :json), params: { catalog: true, **filters }
      expect(response).to have_http_status(:ok)
      response.parsed_body
    end

    it "supports section links, old slugs, tag and text filters without counting hidden posts" do
      interview = publish(title: "100% live", tags: %w[Live Jazz])
      other = create(:category, name: "Interviews", slug: "interviews")
      publish(title: "1000 tracks", category: other, tags: %w[live])
      publish(state: "draft", tags: %w[hidden])
      publish(private: true, tags: %w[hidden])
      publish(tenant: create(:tenant), tags: %w[other])

      page = catalog(category: "interviews")
      expect(page.dig("metadata", "total_count")).to eq(2)
      expect(page.fetch("categories").sole).to include("section_key" => "interviews", "posts_count" => 2)
      expect(page.fetch("popular_tags")).to eq([{ "tag" => "live", "count" => 2 }, { "tag" => "jazz", "count" => 1 }])
      expect(catalog(category: category.slug, tag: "Jazz").fetch("collection").sole["id"]).to eq(interview.id)
      expect(catalog(term: "100%").fetch("collection").sole["id"]).to eq(interview.id)
      expect(catalog(category: "releases").fetch("collection")).to be_empty
      get "/articles/c/interviews"
      expect(response).to have_http_status(:ok)
      expect(response.body).to include(page.dig("seo", "document_title"))
    end

    it "paginates newest first, including posts without a category or cover" do
      articles = Array.new(11) { publish(category: nil, body: nil, excerpt: nil) }
      first = catalog
      expect(first.fetch("collection").pluck("id")).to eq(articles.reverse.first(10).map(&:id))
      expect(first.fetch("metadata")).to include("total_count" => 11, "next_page" => 2)
      expect(catalog(page: 2).fetch("collection").sole["id"]).to eq(articles.first.id)
      get "/#{author.username}/articles.json", params: { catalog: true }
      expect(response.parsed_body.fetch("collection").first).to include("id" => articles.last.id, "author" => include("username" => author.username))
    end

    it "preserves the rich text and prioritizes public articles in the same section for further reading" do
      body = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Opening paragraph" }] }] }
      lead = publish(excerpt: nil, body: body)
      related = publish
      recent = publish(category: nil)
      publish(private: true)
      publish(tenant: create(:tenant))
      publish(state: "draft")
      get article_path(lead, format: :json), params: { catalog: true }
      payload = response.parsed_body
      expect(payload).to include("body" => lead.reload.body, "teaser" => "Opening paragraph", "reading_minutes" => 1)
      expect(payload.fetch("related").pluck("id")).to eq([related.id, recent.id])
      expect(payload.fetch("seo")).to include("title" => lead.title, "url" => article_url(lead), "description" => "Opening paragraph")
      get article_path(lead)
      expect(response.body).to include(payload.dig("seo", "document_title"))
    end

    it "keeps draft previews separate from published articles and recommendations" do
      sign_in author
      draft = publish(state: "draft", body: nil)
      publish
      get preview_article_path(draft.signed_id, format: :json), params: { catalog: true }
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to include("state" => "draft", "body" => nil)
      expect(response.parsed_body).not_to have_key("related")
      expect(catalog.fetch("collection").pluck("id")).not_to include(draft.id)
    end
  end

  describe "GET /articles/:id.json" do
    let(:article) { create(:post, :published, settings: nil) }

    it "renders even when settings is nil" do
      get "/articles/#{article.slug}.json"

      expect(response).to have_http_status(:ok)

      payload = JSON.parse(response.body)

      expect(payload).to include(
        "id" => article.id,
        "slug" => article.slug,
        "reading_time" => nil
      )
    end
  end

  describe "PUT /articles/:id.json" do
    let(:user) { create(:user, confirmed_at: Time.current) }
    let(:article) { create(:post, user: user) }
    let!(:category) { create(:category, name: "News") }

    before do
      sign_in user
    end

    it "returns signed_id and category data on success" do
      put "/articles/#{article.slug}.json", params: {
        post: {
          title: "Updated title",
          excerpt: "Updated excerpt",
          state: "draft",
          category_id: category.id
        }
      }

      expect(response).to have_http_status(:ok)

      payload = JSON.parse(response.body).fetch("article")

      expect(payload).to include(
        "title" => "Updated title",
        "signed_id" => article.reload.signed_id
      )
      expect(payload.fetch("category")).to include(
        "id" => category.id,
        "name" => "News"
      )
    end

    it "preserves both uploaded gallery images from the editor through to the reader" do
      urls = { "url1" => "/rails/active_storage/blobs/first/photo.jpg", "url2" => "/rails/active_storage/blobs/second/photo.jpg" }
      body = { type: "doc", content: [{ type: "ScrollGalleryBlock", attrs: urls }] }
      put article_path(article, format: :json), params: { post: { body: body, state: "published" } }, as: :json
      expect(response).to have_http_status(:ok)
      get article_path(article, format: :json), params: { catalog: true }
      expect(response.parsed_body.dig("body", "content", 0, "attrs")).to eq(urls)
    end

    it "returns field errors and full error messages for validation failures" do
      allow_any_instance_of(Post).to receive(:update) do |post, *_args|
        post.errors.add(:title, "can't be blank")
        post.errors.add(:base, "Body is invalid")
        false
      end

      put "/articles/#{article.slug}.json", params: {
        post: {
          title: "",
          state: article.state
        }
      }

      expect(response).to have_http_status(:unprocessable_entity)

      payload = JSON.parse(response.body)

      expect(payload.fetch("errors")).to include(
        "title" => ["can't be blank"],
        "base" => ["Body is invalid"]
      )
      expect(payload.fetch("full_errors")).to include("Title can't be blank", "Body is invalid")
    end
  end
end
