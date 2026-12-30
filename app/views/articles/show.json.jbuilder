json.seo @seo_metadata if @seo_metadata
json.partial! "articles/article", article: @post
json.body @post.body
json.body_html serialized_to_html(@post.body) if params[:catalog] != "true" && @post.body&.dig("content")
json.related @related, partial: "articles/article", as: :article if @related
