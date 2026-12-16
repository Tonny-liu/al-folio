# frozen_string_literal: true

require 'digest/sha2'

# Jekyll compiles Sass and minifies CSS while writing the site. PurgeCSS can
# then change those bytes again, so both steps use the same finalizer.
module StylesheetVersions
  LINK = %r{(\bhref=["']/(?!/)(?:[^/"'?#]+/)*assets/css/([\w.-]+\.css)\?v=)(?:build|[0-9a-f]{16})(?=["'])}

  def self.update(destination)
    versions = {}
    Dir.glob('**/*.html', base: destination).each do |relative|
      path = File.join(destination, relative)
      html = File.binread(path)
      updated = html.gsub(LINK) do
        prefix, name = Regexp.last_match.captures
        versions[name] ||= Digest::SHA256.file(File.join(destination, 'assets/css', name)).hexdigest[0, 16]
        prefix + versions[name]
      end
      File.binwrite(path, updated) unless updated == html
    end
  end
end

StylesheetVersions.update(ARGV.fetch(0)) if $PROGRAM_NAME == __FILE__
