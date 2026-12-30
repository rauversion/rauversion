require "rails_helper"

RSpec.describe "Product catalog", type: :request do
  let(:seller) { create(:user, role: :artist, confirmed_at: Time.current) }
  let(:product) do
    create(:product, user: seller, type: "Products::MusicProduct", title: "Live", category: "vinyl",
           condition: "new", allow_pickup: true, stock_quantity: 2, include_digital_album: true,
           description: '<p>Record <strong>one</strong></p><script>alert(1)</script>')
  end
  let(:path) { "/#{seller.username}/products" }

  it "keeps the products shortcut pointing at the complete catalog" do
    get "/products"
    expect(response).to redirect_to("/store?view=all")
  end

  it "lists only the artist's public items and lets the owner see inactive items" do
    product
    hidden = create(:service_product, user: seller, status: "inactive")
    create(:service_product)

    get "#{path}.json", params: { catalog: true }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["collection"].pluck("id")).to eq([product.id])

    get "#{path}/#{hidden.slug}.json", params: { catalog: true }
    expect(response).to have_http_status(:not_found)

    sign_in seller
    get "#{path}.json", params: { catalog: true }
    expect(response.parsed_body["collection"].pluck("id")).to contain_exactly(product.id, hidden.id)
    get "#{path}/#{hidden.slug}.json", params: { catalog: true }
    expect(response.parsed_body["product"]["status"]).to eq("inactive")
  end

  it "returns photos, shipping, clean descriptions and active recommendations by the same artist" do
    product.product_images.create!
    photo = product.product_images.create!
    photo.image.attach(io: File.open(Rails.root.join("spec/fixtures/files/sample.jpg")), filename: "sample.jpg", content_type: "image/jpeg")
    product.product_shippings.create!(country: "Chile", base_cost: 4, additional_cost: 2)
    related = create(:service_product, user: seller)
    create(:service_product, user: seller, status: "inactive")
    create(:service_product)

    get "#{path}/#{product.slug}.json", params: { catalog: true }
    expect(response).to have_http_status(:ok)
    data = response.parsed_body
    details = data.fetch("product")
    expect(details).to include("stock_quantity" => 2, "allow_pickup" => true, "path" => "#{path}/#{product.slug}")
    expect(details["photos"].pluck("id")).to eq([photo.id])
    expect(details["shipping_options"].first["base_cost_formatted"]).to include("USD")
    expect(details["description"]).to include("<strong>one</strong>")
    expect(details["description"]).not_to include("<script")
    expect(data["related"].pluck("id")).to eq([related.id])
    expect(data["seo"]["url"]).to end_with("#{path}/#{product.slug}")
  end

  it "shows public album tracks and omits a private album" do
    album = create(:playlist, user: seller, private: false, playlist_type: "album")
    product.update!(album: album)
    get "#{path}/#{product.slug}.json", params: { catalog: true }
    expect(response.parsed_body.dig("product", "album")).to include("id" => album.id, "tracks" => [])

    album.update!(private: true)
    get "#{path}/#{product.slug}.json", params: { catalog: true }
    expect(response.parsed_body.fetch("product")).not_to have_key("album")
  end

  it "returns proposal details and active rates without post-purchase instructions" do
    service = create(:service_product, user: seller, booking_mode: "request_quote",
                     post_purchase_instructions: "For buyers only", what_to_expect: "<em>Feedback</em>")
    rate = service.service_price_rules.create!(name: "Remote", currency: "clp", amount: 5000, rule_type: "base", active: true)
    service.service_price_rules.create!(name: "Studio", currency: "clp", amount: 20000, rule_type: "base", active: false)

    get "#{path}/#{service.slug}.json", params: { catalog: true }
    data = response.parsed_body.fetch("product")
    expect(data).to include("booking_mode" => "request_quote", "what_to_expect" => "<em>Feedback</em>")
    expect(data["service_price_rules"].pluck("id")).to eq([rate.id])
    expect(data).not_to have_key("post_purchase_instructions")
  end

  it "shows participant limits only on teaching services" do
    lesson = create(:service_product, user: seller, category: "classes", service_kind: "education", max_participants: 5)
    show = create(:service_product, user: seller, category: "dj_set", service_kind: "performance", delivery_method: "in_person")

    get "#{path}/#{lesson.slug}.json", params: { catalog: true }
    expect(response.parsed_body.dig("product", "max_participants").to_i).to eq(5)
    get "#{path}/#{show.slug}.json", params: { catalog: true }
    expect(response.parsed_body.fetch("product")).not_to have_key("max_participants")
  end
end
