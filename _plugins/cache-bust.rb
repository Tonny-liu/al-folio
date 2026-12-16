# frozen_string_literal: true

require 'digest/md5'
require_relative '../bin/version-css'

module Jekyll
  module CacheBust
    def bust_file_cache(file_name)
      return bust_css_cache(file_name) if file_name.include?('/assets/css/') && file_name.end_with?('.css')

      # Strip the public baseurl, not the site's source directory.
      path = @context.registers[:site].in_source_dir(file_name[file_name.index('assets/')..])
      "#{file_name}?#{Digest::MD5.file(path).hexdigest}"
    end

    # main.css does not exist until all the pages and styles have been written.
    def bust_css_cache(file_name)
      "#{file_name}?v=build"
    end
  end
end

Liquid::Template.register_filter(Jekyll::CacheBust)
Jekyll::Hooks.register :site, :post_write do |site|
  StylesheetVersions.update(site.dest)
end
