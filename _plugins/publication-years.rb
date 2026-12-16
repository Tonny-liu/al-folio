require 'jekyll/scholar'

module Jekyll
  # Use the same bibliography, query and dependency tracking as {% bibliography %}.
  class PublicationYearsTag < Scholar::BibliographyTag
    def render(context)
      set_context_to(context)
      update_dependency_tree
      years = entries.map { |entry| entry[:year].to_s }.grep(/\A\d{4}\z/)
      context['publication_years'] = years.uniq.sort.reverse
      context['publication_counts'] = years.tally
      ''
    end
  end
end

Liquid::Template.register_tag('publication_years', Jekyll::PublicationYearsTag)
