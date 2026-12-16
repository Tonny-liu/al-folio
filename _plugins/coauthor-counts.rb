require 'json'

module Jekyll
  class CoauthorCountsTag < Liquid::Tag
    def render(context)
      empty_json = tag_name == 'coauthor_edges' ? '[]' : '{}'
      site = context.registers[:site]
      return empty_json unless site

      scholar_cfg = site.config['scholar'] || {}
      source_dir = (scholar_cfg['source'] || '/_bibliography/').to_s
      bib_file = (scholar_cfg['bibliography'] || 'papers.bib').to_s

      source_dir = source_dir.sub(%r{^/}, '')
      bib_path = File.join(site.source, source_dir, bib_file)

      self_last_names  = Array(scholar_cfg['last_name']).map  { |s| normalize_name_part(s) }
      self_first_names = Array(scholar_cfg['first_name']).map { |s| normalize_name_part(s) }

      # Share one parse between both tags, including during local rebuilds.
      key = [bib_path, File.mtime(bib_path), self_last_names, self_first_names]
      cached = context.registers[:coauthor_data]
      unless cached && cached[:key] == key
        data = coauthor_data(File.read(bib_path), self_last_names, self_first_names)
        cached = context.registers[:coauthor_data] = { key: key, data: data }
      end

      # Both tags are embedded inside <script type="application/json">.
      cached[:data].fetch(tag_name).to_json.gsub('<', '\u003c')
    rescue SystemCallError, IOError => e
      warn "coauthor-counts.rb: error reading #{bib_path}: #{e.class} - #{e.message}"
      empty_json
    end

    private

    def coauthor_data(raw, self_last_names, self_first_names)
      counts = Hash.new(0)
      papers = []

      # Strip optional YAML front matter at the top of the file (--- ... ---)
      if raw.lstrip.start_with?('---')
        raw = raw.sub(/\A---.*?---\s*/m, '')
      end

      # Scan author={...} with brace matching (handles names like Rockstr{\"o}m)
      extract_braced_author_blocks(raw).each do |author_block|
        names = author_block.split(/\band\b/i).map { |n| n.strip }.reject(&:empty?)
        parsed = names.map { |n| split_name(n) }

        # Check if this paper includes self
        self_present = parsed.any? do |n|
          last  = normalize_name_part(n[:last])
          first = normalize_name_part(n[:first])
          self_last_names.any?  { |ln| !ln.empty? && last == ln } &&
            self_first_names.any? { |fn| !fn.empty? && first.start_with?(fn) }
        end

        next unless self_present

        # Collect unique coauthors within this paper
        coauthors_in_paper = {}
        parsed.each do |n|
          last_norm  = normalize_name_part(n[:last])
          first_norm = normalize_name_part(n[:first])

          next if last_norm.empty?
          next if last_norm == 'others'

          is_self = self_last_names.any?  { |ln| !ln.empty? && last_norm == ln } &&
                    self_first_names.any? { |fn| !fn.empty? && first_norm.start_with?(fn) }
          next if is_self

          display = display_name(n[:first], n[:last])
          next if display.empty?

          coauthors_in_paper[display] = true
        end

        authors = coauthors_in_paper.keys
        authors.each { |name| counts[name] += 1 }
        papers << authors
      end

      # The network only displays repeat collaborators. Drop one-off names
      # before forming pairs to avoid quadratic output for large author lists.
      weights = Hash.new(0)
      papers.each do |authors|
        repeated = authors.select { |name| counts[name] > 1 }
        repeated.sort.combination(2) { |pair| weights[pair] += 1 }
      end

      {
        'coauthor_counts' => counts,
        'coauthor_edges' => weights.map { |(a, b), weight| [a, b, weight] }
      }
    end

    def extract_braced_author_blocks(text)
      blocks = []
      text.enum_for(:scan, /author\s*=\s*\{/mi).each do
        start_pos = Regexp.last_match.end(0) - 1
        depth = 0
        i = start_pos
        while i < text.length
          ch = text[i]
          if ch == '{'
            depth += 1
          elsif ch == '}'
            depth -= 1
            if depth.zero?
              blocks << text[start_pos + 1...i]
              break
            end
          end
          i += 1
        end
      end
      blocks
    end

    def clean_bibtex_name_fragment(value)
      value.to_s
           .gsub(/\{\\"([a-zA-Z])\}/, '\1')
           .gsub(/[{}]/, '')
           .gsub(/\\+/, '')
           .gsub('"', '')
           .strip
    end

    # Very lightweight BibTeX name splitter:
    # - "Last, First"  -> { first: First, last: Last }
    # - "First Last"   -> { first: First, last: Last }
    def split_name(raw)
      s = clean_bibtex_name_fragment(raw)
      return { first: '', last: '' } if s.empty?

      if s.include?(',')
        last, first = s.split(',', 2)
        {
          first: first.to_s.strip,
          last:  last.to_s.strip
        }
      else
        parts = s.split(/\s+/)
        return { first: '', last: '' } if parts.empty?

        last  = parts.pop
        first = parts.join(' ')
        {
          first: first.strip,
          last:  last.strip
        }
      end
    end

    # Lowercase, remove accents/punctuation-ish markers, keep letters/spaces/hyphens/apostrophes.
    def normalize_name_part(value)
      value.to_s
           .gsub(/[*∗†‡§¶‖&^#]/, '')
           .gsub(/[^[:alpha:]\-'\s]/, '')
           .strip
           .downcase
    end

    def display_name(first, last)
      f = first.to_s.gsub(/[*∗†‡§¶‖&^#]/, '').strip
      l = last.to_s.gsub(/[*∗†‡§¶‖&^#]/, '').strip
      name = [f, l].reject(&:empty?).join(' ')
      name.gsub(/\s+/, ' ').strip
    end
  end
end

Liquid::Template.register_tag('coauthor_counts', Jekyll::CoauthorCountsTag)
Liquid::Template.register_tag('coauthor_edges', Jekyll::CoauthorCountsTag)

