require "rails_helper"

RSpec.describe FetchLinkCardService do
  let(:service) { described_class.new }
  let(:http) { instance_double(HTTP::Client) }

  before do
    allow(service).to receive(:http_client).and_return(http)
    allow(http).to receive(:head).with(url, ssl: anything).and_return(
      instance_double(HTTP::Response, code: 200, mime_type: "text/html")
    )
  end

  describe "#call" do
    let(:url) { "https://www.youtube.com/watch?v=9mHGKBoYeNI" }

    it "creates a PreviewCard with the author and thumbnail from oEmbed data" do
      thumbnail_url = "https://i.ytimg.com/vi/9mHGKBoYeNI/hqdefault.jpg"
      stub_oembed("https://www.youtube.com/oembed/", url,
        type: "video",
        title: "Test Video",
        author_name: "Test Author",
        author_url: "https://youtube.com/testauthor",
        thumbnail_url: thumbnail_url,
        html: '<iframe src="https://www.youtube.com/embed/9mHGKBoYeNI"></iframe>')

      Tempfile.open(["thumbnail", ".png"]) do |file|
        file.binmode
        file.write(File.binread(Rails.root.join("spec/fixtures/files/sample.jpg")))
        file.rewind
        upload = ActionDispatch::Http::UploadedFile.new(filename: "thumb.png", type: "image/png", tempfile: file)
        allow(service).to receive(:download_image).with(URI.parse(thumbnail_url)).and_return(upload)

        card = service.call(url)

        expect(card).to be_persisted
        expect(card.reload).to have_attributes(title: "Test Video",
          author_name: "Test Author", author_url: "https://youtube.com/testauthor")
        expect(card.image).to be_attached
      end
    end
  end

  describe "provider responses" do
    {
      "YouTube" => {
        url: "https://www.youtube.com/watch?v=9mHGKBoYeNI",
        endpoint: "https://www.youtube.com/oembed/",
        embed: "https://www.youtube.com/embed/9mHGKBoYeNI", type: "video", size: %w[100% 100%]
      },
      "Vimeo" => {
        url: "https://vimeo.com/63103776",
        endpoint: "https://vimeo.com/api/oembed.json",
        embed: "https://player.vimeo.com/video/63103776", type: "video"
      },
      "Spotify" => {
        url: "https://open.spotify.com/show/1uMWT5wwErNmOFJjrn84lk",
        endpoint: "https://embed.spotify.com/oembed/",
        embed: "https://open.spotify.com/embed/show/1uMWT5wwErNmOFJjrn84lk", type: "rich"
      }
    }.each do |name, provider|
      context name do
        let(:url) { provider.fetch(:url) }

        it "stores the iframe from the registered provider" do
          title = "#{name} preview"
          embed = provider.fetch(:embed)
          type = provider.fetch(:type)
          stub_oembed(provider.fetch(:endpoint), url,
            type: type, title: title, html: %(<iframe src="#{embed}" width="560" height="315"></iframe>))

          card = service.call(url)

          expect(card).to be_persisted
          expect(card.reload).to have_attributes(url: url, title: title)
          iframe = Nokogiri::HTML.fragment(card.html).at_css("iframe")
          expect(iframe["src"]).to eq(embed)
          expect([iframe["width"], iframe["height"]]).to eq(provider.fetch(:size, %w[560 315]))
        end
      end
    end

    context "Bandcamp" do
      let(:url) { "https://magiablanca.bandcamp.com/album/del-carmen" }

      it "discovers the oEmbed endpoint from the album page" do
        endpoint = "https://bandcamp.com/oembed"
        embed = "https://bandcamp.com/EmbeddedPlayer/album=2673502982/"
        stub_provider_http(url, %(<head><link type="application/json+oembed" href="#{endpoint}"></head>))
        stub_oembed(endpoint, url, type: "rich", title: "Del Carmen", html: %(<iframe src="#{embed}"></iframe>))

        card = service.call(url)

        expect(card).to be_persisted
        expect(card.reload.title).to eq("Del Carmen")
        expect(Nokogiri::HTML.fragment(card.html).at_css("iframe")["src"]).to eq(embed)
      end
    end
  end

  describe "OpenGraph video meta tags" do
    let(:url) { "https://bandcamp.com/album/123" }
    let(:og_video_html) do
      <<-HTML
      <html>
        <head>
          <meta property="og:title" content="Bandcamp Album">
          <meta property="og:video" content="https://bandcamp.com/EmbeddedPlayer/v=2/album=2673502982/size=large/tracklist=false/artwork=small/">
          <meta property="og:video:secure_url" content="https://bandcamp.com/EmbeddedPlayer/v=2/album=2673502982/size=large/tracklist=false/artwork=small/">
          <meta property="og:video:type" content="text/html">
          <meta property="og:video:height" content="120">
          <meta property="og:video:width" content="400">
        </head>
        <body></body>
      </html>
      HTML
    end

    before do
      allow(OEmbed::Providers).to receive(:get).with(url).and_raise(OEmbed::NotFound)
      allow(http).to receive(:get).with(url).and_return(
        instance_double(HTTP::Response, code: 200, mime_type: "text/html", to_s: og_video_html)
      )
    end

    it "creates a PreviewCard with the correct iframe from og:video tags" do
      card = service.call(url)
      expect(card).to be_persisted
      expect(card.title).to eq("Bandcamp Album")
      expect(card.html).to include('<iframe')
      expect(card.html).to include('src="https://bandcamp.com/EmbeddedPlayer/v=2/album=2673502982/size=large/tracklist=false/artwork=small/"')
      expect(card.html).to include('width="400"')
      expect(card.html).to include('height="120"')
    end
  end

  def stub_oembed(endpoint, url, **payload)
    stub_provider_http(endpoint, payload.to_json, embed_url: url)
  end

  # ruby-oembed uses Net::HTTP. Keep URL matching, discovery and parsing real.
  def stub_provider_http(endpoint, body, embed_url: nil)
    endpoint_uri = URI.parse(endpoint)
    client = instance_double(Net::HTTP, :use_ssl= => nil, :verify_mode= => nil)
    reply = Net::HTTPOK.new("1.1", "200", "OK")
    allow(reply).to receive(:body).and_return(body)
    expect(Net::HTTP).to receive(:new).with(endpoint_uri.host, endpoint_uri.port).and_return(client)
    expect(client).to receive(:request) do |request|
      target = URI.parse(request.path)
      expect(target.path).to eq(endpoint_uri.path)
      expect(URI.decode_www_form(target.query).to_h["url"]).to eq(embed_url) if embed_url
      reply
    end
  end
end
