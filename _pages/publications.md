---
layout: page
permalink: /publications/
title: publications
seo_title: Publications
seo_description: Explore Teng Liu’s papers and preprints by year, topic or coauthor, with citation trends and links to articles, data and code.
schema_type: CollectionPage
nav: true
nav_order: 2
# Citations by year (shown in the "Citations by Year" chart)
citations_by_year:
  2019: 1
  2020: 5
  2021: 7
  2022: 10
  2023: 41
  2024: 59
  2025: 107
  2026: 239
---

<!-- _pages/publications.md -->

{% publication_years %}

<link rel="stylesheet" href="{{ '/assets/css/publications.css' | relative_url | bust_file_cache }}">

<nav class="publications-years" aria-label="Publications by year">
  <div class="years-container">
    <span class="year-marker" aria-hidden="true"></span>
    <button class="year-stop year-all" type="button" data-year="All" hidden><span>All</span></button>
    {% for y in publication_years %}
      <a href="#year-{{ y }}" class="year-stop year-link" data-year="{{ y }}" data-count="{{ publication_counts[y] }}" aria-label="Publications in {{ y }}" draggable="false"><span>{{ y }}</span></a>
    {% endfor %}
  </div>
</nav>

<!-- Citation Statistics & Coauthor Network -->
<link rel="stylesheet" href="{{ '/assets/css/publication-stats.css' | relative_url | bust_file_cache }}">
<div class="pub-stats-wrapper">
  <section class="pub-stat-block">
    <h2 id="citation-heading">Citations by Year</h2>
    <div id="citation-chart" class="pub-chart" role="group" aria-labelledby="citation-heading" data-citations="{{ page.citations_by_year | jsonify | escape }}"></div>
    <div id="citation-range" class="pub-slider" role="group" aria-label="Citation year range" hidden>
      <output id="citation-start-year" for="citation-start"></output>
      <div class="pub-slider-track">
        <input id="citation-start" type="range" aria-label="First citation year" aria-controls="citation-chart">
        <input id="citation-end" type="range" aria-label="Last citation year" aria-controls="citation-chart">
      </div>
      <output id="citation-end-year" for="citation-end"></output>
    </div>
  </section>
  <section class="pub-stat-block">
    <h2 id="coauthor-heading">Coauthor Network</h2>
    <div
      id="coauthor-graph" class="pub-chart" role="group" aria-labelledby="coauthor-heading" aria-describedby="coauthor-hint"
      data-layout="{{ site.data.coauthor_layout | jsonify | escape }}"
      data-owner="{{ site.scholar.first_name | first | escape }} {{ site.scholar.last_name | first | escape }}"
    ></div>
    <div id="coauthor-zoom" class="pub-slider" hidden>
      <label for="coauthor-zoom-level">Zoom</label>
      <div class="pub-slider-track">
        <input id="coauthor-zoom-level" type="range" min="50" max="250" step="any" aria-controls="coauthor-graph" aria-describedby="coauthor-heading">
      </div>
      <output for="coauthor-zoom-level"></output>
    </div>
    <p id="coauthor-hint" class="coauthor-hint">
      <span class="touch-hint">Double-tap an author to filter papers. Tap a connected author to narrow the results.</span>
    </p>
  </section>
</div>
<script id="coauthor-counts-data" type="application/json">
{% coauthor_counts %}
</script>
<script id="coauthor-edges-data" type="application/json">
{% coauthor_edges %}
</script>

<!-- Bibsearch Feature -->

{% include bib_search.liquid %}

<div id="coauthor-filter-banner" class="coauthor-filter-banner" hidden>
  <span role="status">Showing publications with <strong id="coauthor-filter-name"></strong></span>
  <button type="button" id="coauthor-filter-clear" class="coauthor-filter-clear">Clear</button>
</div>

<div id="publication-empty" class="publication-empty" hidden>
  <span role="status">No publications match your filters.</span>
  <button type="button" id="publication-reset" class="coauthor-filter-clear">Clear all filters</button>
</div>

<div class="publications">
  {% for y in publication_years %}
    <div class="year-section" id="year-{{ y }}" tabindex="-1">
      <h2 class="year-header">{{ y }}</h2>
      {% bibliography --query @*[year={{ y }}] --group_by none %}
    </div>
  {% endfor %}
</div>

{% comment %}Version the relative imports in the publications module on both site URLs.{% endcomment %}
{% assign modules = 'bibsearch,publication-labels,publication-years,highlight-search-term,citation-dots,coauthor-network' | split: ',' %}

<script type="importmap">
  {
    "imports": {
      {% for name in modules %}
        {% assign path = name | prepend: '/assets/js/' | append: '.js' | relative_url %}
        "{{ path }}": "{{ path | bust_file_cache }}"{% unless forloop.last %},{% endunless %}
      {% endfor %}
    }
  }
</script>
<script type="module" src="{{ '/assets/js/publications.js' | relative_url | bust_file_cache }}"></script>
