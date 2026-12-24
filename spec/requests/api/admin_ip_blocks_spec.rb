require "rails_helper"

RSpec.describe "Admin IP blocks", type: :request do
  include ActiveSupport::Testing::TimeHelpers

  let(:admin) { create(:admin_user, confirmed_at: Time.current) }
  let(:path) { "/api/admin/ip_blocks" }
  let(:address) { "203.0.113.42" }

  def block_ip(ip, headers: {}, **attrs)
    post path, params: { ip_block: { ip_address: ip, **attrs } }, headers: headers, as: :json
  end

  after do
    IpBlock::LOCAL_CACHE.clear
    SolidCache::Store.new.delete(IpBlock::CACHE_KEY)
  end

  it "shares only the addresses in Solid Cache and restores them after eviction" do
    block = IpBlock.create!(ip_address: address, reason: "Internal note", created_by: admin)
    expect(IpBlock.connection_db_config.name).to eq("primary")
    expect(SolidCache::Entry.connection_db_config.name).to eq("cache")
    expect(IpBlock.blocked?(address)).to be(true)

    other_store = SolidCache::Store.new
    expect(other_store.read(IpBlock::CACHE_KEY)).to eq([address])
    IpBlock::LOCAL_CACHE.clear
    allow(IpBlock).to receive(:pluck).and_call_original
    expect(IpBlock.blocked?(address)).to be(true)
    expect(IpBlock).not_to have_received(:pluck)

    other_store.delete(IpBlock::CACHE_KEY)
    IpBlock::LOCAL_CACHE.clear
    expect(IpBlock.blocked?(address)).to be(true)
    expect(IpBlock).to have_received(:pluck).with(:ip_address).once
    expect(block.reload.reason).to eq("Internal note")
    expect(other_store.read(IpBlock::CACHE_KEY)).to eq([address])
    block.destroy!
    expect(other_store.read(IpBlock::CACHE_KEY)).to be_nil
  end

  it "continues enforcing blocks from the primary database when the cache is down" do
    allow(IpBlock::SHARED_CACHE).to receive(:read).and_raise(ActiveRecord::ConnectionNotEstablished)
    allow(IpBlock::SHARED_CACHE).to receive(:write).and_raise(ActiveRecord::ConnectionNotEstablished)
    allow(IpBlock::SHARED_CACHE).to receive(:delete).and_raise(ActiveRecord::ConnectionNotEstablished)

    block = IpBlock.create!(ip_address: address)
    expect(IpBlock.blocked?(address)).to be(true)
    block.destroy!
    expect(IpBlock.blocked?(address)).to be(false)
  end

  it "refreshes the cached list after changes committed by another worker" do
    client = { "REMOTE_ADDR" => address }
    get "/api/v1/me.json", headers: client
    expect(response).to have_http_status(:ok)

    # Bypass local callbacks to simulate a write in a different Rails process.
    IpBlock.insert_all!([{ ip_address: address }])
    expect(IpBlock.blocked?(address)).to be(false)
    travel 6.seconds do
      get "/api/v1/me.json", headers: client
      expect(response).to have_http_status(:forbidden)
    end

    IpBlock.delete_all
    travel 12.seconds do
      get "/api/v1/me.json", headers: client
      expect(response).to have_http_status(:ok)
    end
  end

  it "limits the list, creation and removal to platform admins on the central site" do
    block = IpBlock.create!(ip_address: address)
    get path
    expect(response).to have_http_status(:unauthorized)

    sign_in create(:user, confirmed_at: Time.current)
    block_ip("192.0.2.3")
    expect(response).to have_http_status(:forbidden)

    allow(TenantSubscriptions).to receive(:disabled?).and_return(true)
    tenant = create(:tenant)
    tenant.memberships.create!(user: admin, role: :owner)
    host! "#{tenant.slug}.example.com"
    sign_in admin
    get "/api/admin/meta"
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["navigation"].pluck("key")).not_to include("ip_blocks")
    get path
    expect(response).to have_http_status(:forbidden)
    block_ip("192.0.2.3")
    expect(response).to have_http_status(:forbidden)
    delete "#{path}/#{block.id}"
    expect(response).to have_http_status(:forbidden)
    expect(IpBlock.all).to eq([block])
  end

  context "as a platform admin" do
    before { sign_in admin }

    it "lists blocks with the actual moderator and supports searching by IP or reason" do
      get "/api/admin/meta"
      expect(response.parsed_body["navigation"]).to include(
        include("key" => "ip_blocks", "path" => "/admin/ip_blocks")
      )

      block_ip(" 2001:0DB8:0:0:0:0:0:1 ", reason: " Spam ", created_by_id: -1)
      expect(response).to have_http_status(:created)
      expect(response.parsed_body).to include(
        "ip_address" => "2001:db8::1", "reason" => "Spam", "created_by" => admin.username
      )
      block_ip(address)
      expect(response).to have_http_status(:created)

      ["spam", "2001:db8:0::1"].each do |query|
        get path, params: { query: query }
        expect(response.parsed_body["ip_blocks"].pluck("ip_address")).to eq(["2001:db8::1"])
        expect(response.parsed_body["total_count"]).to eq(1)
      end
    end

    it "rejects invalid addresses, ranges, duplicates and the current IP" do
      block_ip(address)
      expect(response).to have_http_status(:created)
      ["", "example.org", "192.0.2.300", "192.0.2.0/24", "::/0", "fe80::1%en0", "::ffff:#{address}"].each do |ip|
        block_ip(ip)
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body.fetch("errors")).to have_key("ip_address")
      end

      proxy = { "REMOTE_ADDR" => "10.0.0.2", "X-Forwarded-For" => "2001:db8::5" }
      get path, headers: proxy
      expect(response.parsed_body["current_ip"]).to eq("2001:db8::5")
      block_ip("2001:db8:0:0::5", headers: proxy, request_ip: "192.0.2.3")
      expect(response).to have_http_status(:unprocessable_content)
      expect(IpBlock.count).to eq(1)
    end

    it "blocks requests before the controller, then restores access when the block is removed" do
      client = { "REMOTE_ADDR" => address }
      get "/api/v1/me.json", headers: client
      expect(response).to have_http_status(:ok)

      block_ip(address, reason: "Internal note")
      id = response.parsed_body.fetch("id")
      get "/api/v1/me.json", headers: client.merge("X-Forwarded-For" => "192.0.2.3")
      expect(response).to have_http_status(:forbidden)
      expect(response.body).to eq("Forbidden\n")
      expect(response.headers["Cache-Control"]).to include("no-store")
      get "/admin", headers: { "REMOTE_ADDR" => "::ffff:#{address}" }
      expect(response).to have_http_status(:forbidden)
      get "/api/v1/me.json", headers: { "REMOTE_ADDR" => "192.0.2.3" }
      expect(response).to have_http_status(:ok)

      delete "#{path}/#{id}"
      expect(response).to have_http_status(:no_content)
      get "/api/v1/me.json", headers: client
      expect(response).to have_http_status(:ok)
    end

    it "blocks anonymous clients behind a proxy on a tenant site" do
      block_ip("2001:db8::7")
      sign_out admin
      host! "#{create(:tenant).slug}.example.com"
      get "/", headers: { "REMOTE_ADDR" => "10.0.0.1", "X-Forwarded-For" => "2001:0db8::7, 10.0.0.2" }
      expect(response).to have_http_status(:forbidden)
      expect(response.body).to eq("Forbidden\n")
    end

    it "rejects conflicting client IP headers from a trusted proxy" do
      block_ip(address)
      get "/api/v1/me.json", headers: {
        "REMOTE_ADDR" => "10.0.0.2",
        "X-Forwarded-For" => address,
        "Forwarded" => "for=192.0.2.3"
      }
      expect(response).to have_http_status(:forbidden)
      expect(response.body).to eq("Forbidden\n")
    end
  end
end
