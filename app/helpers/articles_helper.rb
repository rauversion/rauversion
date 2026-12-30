module ArticlesHelper
  def article_teaser(article)
    return article.excerpt.squish.truncate(240, separator: " ") if article.excerpt.present?

    Array(article.body&.dig("content")).each do |node|
      next unless node["type"] == "paragraph"

      text = Dante::Utils.extract_plain_text([node]).squish
      return text.truncate(240, separator: " ") if text.present?
    end
    ""
  end

  def article_minutes(article)
    return article.reading_time.to_i if article.reading_time.to_i.positive?
    return unless article.body&.dig("content").present?

    words = article.plain_text.split.size
    (words / 220.0).ceil if words.positive?
  end

  def article_lead_image(article)
    return if article.cover.attached?

    Array(article.body&.dig("content")).each do |node|
      next unless node["type"] == "ImageBlock"

      path = node.dig("attrs", "url")
      return path if path.is_a?(String) && path.start_with?("/rails/active_storage/")
    end
    nil
  end
end
