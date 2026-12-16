require 'feedjira'
require 'httparty'
require 'jekyll'
require 'nokogiri'
require 'time'

module ExternalPosts
  class ExternalPostsGenerator < Jekyll::Generator
    safe true
    priority :high

    def generate(site)
      Array(site.config['external_sources']).each do |src|
        if src['rss_url']
          fetch_from_rss(site, src) if site.config.fetch('fetch_external_posts', true)
        elsif src['posts']
          fetch_from_urls(site, src)
        end
      end
    end

    # Keep optional network and parsing failures local to one source. Errors
    # in the site's own metadata and document generation should still surface.
    def fetch(url)
      response = HTTParty.get(url, timeout: 5, limit: 3)
      unless response.success?
        Jekyll.logger.warn 'External posts:', "#{url} returned HTTP #{response.code}"
        return
      end
      yield response.body
    rescue StandardError => e
      Jekyll.logger.warn 'External posts:', "#{url} (#{e.class}: #{e.message})"
      nil
    end

    def fetch_from_rss(site, src)
      entries = fetch(src['rss_url']) { |xml| Feedjira.parse(xml).entries }
      process_entries(site, src, entries) if entries
    end

    def process_entries(site, src, entries)
      entries.each do |e|
        next if e.url.to_s.empty? || e.published.nil?

        create_document(site, src['name'], e.url, {
          title: e.title,
          content: e.content,
          summary: e.summary,
          published: e.published
        })
      end
    end

    def create_document(site, source_name, url, content)
      # Preserve existing permalinks and feed IDs, including repeated hyphens.
      slug = content[:title].to_s.downcase.strip.gsub(' ', '-').gsub(/[^\w-]/, '')
      unless slug.match?(/\w/)
        slug = "#{source_name.downcase.strip.gsub(' ', '-').gsub(/[^\w-]/, '')}-#{url.split('/').last}"
      end

      path = site.in_source_dir("_posts/#{slug}.md")
      doc = Jekyll::Document.new(
        path, { :site => site, :collection => site.collections['posts'] }
      )
      doc.data['external_source'] = source_name
      doc.data['title'] = content[:title].to_s.strip.empty? ? source_name : content[:title]
      doc.data['read_minutes'] = content[:read_minutes]
      if !doc.data['read_minutes'] && content[:content]
        words = Nokogiri::HTML.fragment(content[:content]).text.split.size
        doc.data['read_minutes'] = words / 180 + 1 if words.positive?
      end
      doc.data['description'] = content[:summary]
      doc.data['date'] = content[:published]
      doc.data['redirect'] = url
      # The local page points to the original article.
      doc.data['layout'] = 'default'
      doc.data['sitemap'] = false
      doc.data['tags'] = Array(content[:tags]).compact if content[:tags]
      doc.data['categories'] = Array(content[:categories]).compact if content[:categories]
      doc.content = '<p>Read the original article at <a href="{{ page.redirect | escape }}">{{ page.external_source | escape }}</a>.</p>'
      site.collections['posts'].docs << doc
    end

    def fetch_from_urls(site, src)
      src['posts'].each do |post|
        remote = {}
        title = post['title'].to_s.strip
        if title.empty? && site.config.fetch('fetch_external_posts', true)
          remote = fetch(post['url']) { |html| parse_article(html) } || {}
        end
        create_document(site, src['name'], post['url'], {
          title: title.empty? ? remote[:title] : title,
          summary: post['description'] || remote[:summary],
          read_minutes: post['read_minutes'],
          content: remote[:content],
          tags: post['tags'],
          categories: post['categories'],
          published: parse_published_date(post['published_date'])
        })
      end
    end

    def parse_published_date(published_date)
      # A date without a time must keep the same calendar day on local and CI builds.
      if published_date.is_a?(String) && published_date.match?(/\A\d{4}-\d{2}-\d{2}\z/)
        published_date = Date.iso8601(published_date)
      end
      case published_date
      when String
        Time.parse(published_date).utc
      when Time, DateTime
        published_date.to_time.utc
      when Date
        Time.utc(published_date.year, published_date.month, published_date.day)
      else
        raise "Invalid date format for #{published_date}"
      end
    end

    def parse_article(html)
      parsed_html = Nokogiri::HTML(html)

      title = parsed_html.at('head title')&.text.to_s.strip
      description = parsed_html.at('head meta[name="description"]')&.attr('content')
      description ||= parsed_html.at('head meta[name="og:description"]')&.attr('content')
      description ||= parsed_html.at('head meta[property="og:description"]')&.attr('content')

      {
        title: title,
        content: parsed_html.search('p').map(&:text).join(' '),
        summary: description
      }
    end

  end
end
