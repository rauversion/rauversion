require "rails_helper"

RSpec.describe "Store listings", type: :request do
  it "selects the newest three items per shelf, keeping performances separate from lessons" do
    seller = create(:user)
    record = create(:product, user: seller, type: "Products::MusicProduct", category: "vinyl",
                     condition: "new", allow_pickup: true, created_at: 1.year.ago)
    show = create(:service_product, user: seller, service_kind: "performance", category: "dj_set")
    date = 1.day.ago.change(usec: 0)
    lessons = Array.new(4) { create(:service_product, user: seller, category: "classes", created_at: date) }
    create(:service_product, user: seller, status: "inactive")
    create(:service_product, tenant: create(:tenant))
    create(:product).update_column(:type, "Products::ConsumableProduct")

    get "/store.json", params: { showcase: true }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.fetch("collection").pluck("id")).to eq(
      [show.id, *lessons.last(3).reverse.map(&:id), record.id]
    )
    expect(response.parsed_body.fetch("metadata").fetch("next_page")).to be_nil

    get "/store.json", params: { catalog: true }
    expect(response.parsed_body.fetch("collection").pluck("id")).to include(lessons.first.id)
  end

  it "limits the public catalog to active, supported products in this tenant" do
    visible = create(:service_product)
    create(:service_product, status: "inactive")
    create(:service_product, tenant: create(:tenant))
    create(:product).update_column(:type, "Products::ConsumableProduct")
    create(:product).update_column(:type, "Products::CourseProduct")

    get "/store.json", params: { catalog: true }
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.fetch("collection").pluck("id")).to eq([visible.id])
  end

  it "combines literal search terms with service filters and subcategory counts" do
    match = create(:service_product, title: "100% live", delivery_method: "both")
    create(:service_product, title: "1000 live", delivery_method: "both")
    create(:service_product, title: "100% live online", delivery_method: "online")

    get "/store/services.json", params: { term: "100% LIVE", delivery: "hybrid", subcategory: "coaching" }
    expect(response.parsed_body.fetch("collection").pluck("id")).to eq([match.id])
    expect(response.parsed_body.dig("metadata", "category_counts")).to eq("all" => 1, "coaching" => 1)
  end

  it "finds gear by brand or seller and keeps sold-out products visible" do
    seller = create(:user, username: "synth-shop")
    gear = create(:product, type: "Products::GearProduct", user: seller, stock_quantity: 0,
                  title: "Drum machine", condition: "new", brand: "Roland", model: "TR-8",
                  category: "instrument", year: 2020, allow_pickup: true)
    create(:service_product, user: seller)

    %w[roland SYNTH-SHOP].each do |term|
      get "/store/gear.json", params: { term: term }
      expect(response.parsed_body.fetch("collection")).to contain_exactly(
        a_hash_including("id" => gear.id, "stock_quantity" => 0, "has_cover" => false)
      )
    end
  end

  {
    "/store" => {},
    "/store/music" => { type: "Products::MusicProduct", category: "vinyl", condition: "new", allow_pickup: true },
    "/store/gear" => { type: "Products::GearProduct", category: "instrument", condition: "new", brand: "Roland", model: "TR-8", year: 2020, allow_pickup: true },
    "/store/accessories" => { type: "Products::AccessoryProduct", category: "accessories", allow_pickup: true },
    "/store/merch" => { type: "Products::MerchProduct", category: "merch", allow_pickup: true },
    "/store/services" => { type: "Products::ServiceProduct", category: "coaching", service_kind: "advisory" },
    "/store/performers" => { type: "Products::ServiceProduct", category: "dj_set", service_kind: "performance" },
    "/store/classes" => { type: "Products::ServiceProduct", category: "classes", service_kind: "education" },
    "/store/feedback" => { type: "Products::ServiceProduct", category: "feedback", service_kind: "advisory" }
  }.each do |path, attributes|
    it "orders #{path} from newest to oldest, breaking date ties by descending ID" do
      factory = attributes[:type] == "Products::ServiceProduct" ? :service_product : :product
      seller = create(:user)
      old = create(factory, **attributes, user: seller, title: "Old", sku: "old", created_at: 2.days.ago)
      first = create(factory, **attributes, user: seller, title: "First", sku: "first", created_at: 1.day.ago.change(usec: 0))
      last = create(factory, **attributes, user: seller, title: "Last", sku: "last", created_at: first.created_at)

      get "#{path}.json"

      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body).fetch("collection").map { |product| product.fetch("id") })
        .to eq([last.id, first.id, old.id])
    end
  end

  it "keeps descending order across pages when filtering a category" do
    seller = create(:user)
    products = Array.new(13) do |index|
      create(:service_product, user: seller, title: "Coaching #{index}", created_at: index.hours.ago)
    end
    create(:service_product, user: seller, category: "feedback", title: "Feedback")

    get "/store/services.json", params: { subcategory: "coaching" }
    payload = JSON.parse(response.body)
    expect(payload.fetch("collection").map { |product| product.fetch("id") }).to eq(products.first(12).map(&:id))
    expect(payload.fetch("metadata").fetch("category_counts")).to include("coaching" => 13, "feedback" => 1, "all" => 14)

    get "/store/services.json", params: { subcategory: "coaching", page: 2 }
    expect(JSON.parse(response.body).fetch("collection").map { |product| product.fetch("id") }).to eq([products.last.id])
  end
end
