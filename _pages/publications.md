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

<nav class="publications-years" aria-label="Publications by year">
  <div class="years-container">
    {% for y in publication_years %}
      <a href="#year-{{ y }}" class="year-link" data-year="{{ y }}" data-count="{{ publication_counts[y] }}" aria-label="Publications in {{ y }}"></a>
    {% endfor %}
  </div>
</nav>

<!-- Citation Statistics & Coauthor Network -->
<div class="pub-stats-wrapper">
  <div class="pub-stat-block">
    <div id="citation-chart" class="pub-chart"></div>
  </div>
  <div class="pub-stat-block coauthor-graph-block">
    <div class="coauthor-graph-heading">Coauthor Network</div>
    <div class="coauthor-graph-frame">
      <div id="coauthor-graph" class="pub-chart"></div>
    </div>
  </div>
</div>
<script id="coauthor-counts-data" type="application/json">
{% coauthor_counts %}
</script>

<!-- Bibsearch Feature -->

{% include bib_search.liquid %}

<div id="coauthor-filter-banner" class="coauthor-filter-banner" hidden>
  <span>Showing publications with <strong id="coauthor-filter-name"></strong></span>
  <button type="button" id="coauthor-filter-clear" class="coauthor-filter-clear">Clear</button>
</div>

<div class="publications">
  {% for y in publication_years %}
    <div class="year-section" id="year-{{ y }}" tabindex="-1">
      <h2 class="year-header">{{ y }}</h2>
      {% bibliography --query @*[year={{ y }}] --group_by none %}
    </div>
  {% endfor %}
</div>

<style>
.publications-years {
  margin-bottom: 2rem;
  border-bottom: 1px solid var(--global-divider-color);
  padding-bottom: 1rem;
  position: fixed;
  right: 2rem;
  top: 50%;
  transform: translateY(-50%);
  z-index: 100;
  background-color: var(--global-bg-color);
  padding: 1rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.years-container {
  display: flex;
  flex-direction: column;
  gap: 1.0rem;
  align-items: flex-end;
}

.year-link {
  padding: 0;
  border: none;
  color: var(--global-theme-color);
  text-decoration: none;
  transition:
    width 0.35s ease,
    padding 0.35s ease,
    background-color 1s ease,
    border-color 0.35s ease,
    border-radius 0.35s ease,
    transform 0.35s ease;
  background-color: var(--global-theme-color);
  white-space: nowrap;
  width: 30px;
  height: 5px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  overflow: hidden;
  position: relative;
  padding: 6px 0;
  margin: 0.1px 0;
}

.year-link::before {
  content: attr(data-year) "(" attr(data-count) ")";
  opacity: 0;
  transition: all 0.2s ease;
  position: absolute;
  right: 0;
  background-color: var(--global-bg-color);
  padding: 0.3rem 0.4rem;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  z-index: 1;
  font-size: 0.9rem;
}

.year-link:hover,
.year-link:focus-visible {
  background-color: transparent;
  color: var(--global-theme-color);
  text-decoration: none;
  transform: translateX(-5px);
  width: auto;
  min-width: 80px;
  padding: 0.5rem 1rem;
  border: 1px solid var(--global-theme-color);
  border-radius: 4px;
  height: 25px;
  transition: all 0.2s ease;
  justify-content: center;
  align-items: center;
}

.publications-years.expanded .year-link:hover {
  /* Avoid extra jump on hover when already expanded */
  transform: none;
}

.year-link:hover::before,
.year-link:focus-visible::before {
  opacity: 1;
  position: static;
  box-shadow: none;
  padding: 0;
  background-color: transparent;
  text-align: center;
  width: 100%;
}

/* Expanded state: show all years as labeled pills */
.publications-years.expanded .year-link {
  background-color: transparent;
  color: var(--global-theme-color);
  text-decoration: none;
  transform: none;
  width: auto;
  min-width: 80px;
  padding: 0.5rem 1rem;
  border: 1px solid var(--global-theme-color);
  border-radius: 4px;
  height: 25px;
  justify-content: center;
  align-items: center;
}

.publications-years.expanded .year-link::before {
  opacity: 1;
  position: static;
  box-shadow: none;
  padding: 0;
  background-color: transparent;
  text-align: center;
  width: 100%;
}

.publications {
  margin-right: 120px;
}

.year-section {
  margin-bottom: 2rem;
}

.year-section,
.year-section .bibliography [id] {
  scroll-margin-top: 70px;
}

@media (prefers-reduced-motion: no-preference) {
  html {
    scroll-behavior: smooth;
  }
}

.year-header {
  color: var(--global-theme-color);
  border-bottom: 1px solid var(--global-theme-color);
  padding-bottom: 0.5rem;
  margin-bottom: 1rem;
}

@media (max-width: 768px), (hover: none) {
  .publications-years {
    position: static;
    transform: none;
    margin-bottom: 1rem;
  }
  
  .years-container {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
    gap: 1.0rem;
  }
  
  .year-link {
    width: auto;
    min-width: 60px;
    height: auto;
    padding: 0.5rem 0.8rem;
    border: 1px solid var(--global-theme-color);
    border-radius: 4px;
    background-color: transparent;
    margin: 0;
    transition: none;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .year-link::before {
    opacity: 1;
    position: static;
    padding: 0;
    background-color: transparent;
    box-shadow: none;
    text-align: center;
  }

  /* Remove all hover effects on mobile */
  .year-link:hover,
  .year-link:focus-visible,
  .year-link:active {
    transform: none;
    width: auto;
    min-width: 60px;
    height: auto;
    padding: 0.5rem 0.8rem;
    background-color: transparent;
    border: 1px solid var(--global-theme-color);
  }

  .publications {
    margin-right: 0;
  }
}

/* Layout for citation chart & coauthor network */
.pub-stats-wrapper {
  width: 100%;
  margin: 2rem 0 2rem 0;
  display: flex;
  flex-direction: column;
  gap: 2rem;
  --pub-stat-equal-height: 368px;
}

.pub-stat-block {
  flex: 1 1 0;
}

.pub-chart {
  width: 100%;
}

#citation-chart {
  height: var(--pub-stat-equal-height);
}

.coauthor-graph-block {
  height: var(--pub-stat-equal-height);
  display: flex;
  flex-direction: column;
}

.coauthor-graph-heading {
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  margin: 0 0 0.5rem 0;
  flex: 0 0 auto;
  color: var(--global-text-color);
}

.coauthor-graph-frame {
  width: 100%;
  /* Explicit height avoids flex collapse on mobile Safari */
  height: calc(var(--pub-stat-equal-height) - 1.75rem);
  min-height: 300px;
  flex: 0 0 auto;
  overflow: hidden;
  box-sizing: border-box;
}

.coauthor-graph-frame .pub-chart,
#coauthor-graph {
  width: 100%;
  height: 100%;
  min-height: 300px;
}

@media (max-width: 768px) {
  .pub-stats-wrapper {
    --pub-stat-equal-height: 340px;
  }

  .coauthor-graph-frame {
    min-height: 280px;
  }

  .coauthor-graph-frame .pub-chart,
  #coauthor-graph {
    min-height: 280px;
  }
}

@media (min-width: 992px) {
  .pub-stats-wrapper {
    flex-direction: row;
    align-items: stretch;
    gap: 2.5rem;
  }
}

.coauthor-filter-banner {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 0.85rem 0 1.25rem 0;
  padding: 0.65rem 1rem;
  border: 1px solid var(--global-theme-color);
  border-radius: 6px;
  background-color: rgba(128, 128, 128, 0.08);
  font-size: 0.95rem;
}

.coauthor-filter-banner > span {
  font-weight: 600;
}

.coauthor-filter-banner[hidden] {
  display: none !important;
}

.coauthor-filter-clear {
  margin-left: auto;
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--global-theme-color);
  border-radius: 4px;
  background: transparent;
  color: var(--global-theme-color);
  cursor: pointer;
  font-size: 0.85rem;
}

.coauthor-filter-clear:hover {
  background-color: var(--global-theme-color);
  color: var(--global-bg-color);
}
</style>

<script src="https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"></script>
<script>
document.addEventListener('DOMContentLoaded', function() {
  // Citation data (edit `citations_by_year` in the front matter of this page)
  const citationData = {{ page.citations_by_year | jsonify }};
  const years = Object.keys(citationData).map(Number).sort((a, b) => a - b);
  const citations = years.map(year => citationData[year]);

  // Toggle expand/collapse of year sidebar on double-click
  const yearsSidebar = document.querySelector('.publications-years');
  if (yearsSidebar) {
    yearsSidebar.addEventListener('dblclick', function() {
      yearsSidebar.classList.toggle('expanded');
    });
  }

  let activeCoauthorFilter = null;

  function normalizeAuthorName(name) {
    return name
      .toLowerCase()
      .replace(/[*∗†‡§¶‖&^#]/g, '')
      .replace(/[^a-z\u00C0-\u024F\s\-']/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function authorNamesMatch(a, b) {
    const na = normalizeAuthorName(a);
    const nb = normalizeAuthorName(b);
    if (!na || !nb) return false;
    if (na === nb) return true;

    const partsA = na.split(/\s+/);
    const partsB = nb.split(/\s+/);
    const lastA = partsA[partsA.length - 1];
    const lastB = partsB[partsB.length - 1];
    if (lastA !== lastB) return false;

    if (partsA.length === 1 || partsB.length === 1) return true;
    const firstA = partsA[0];
    const firstB = partsB[0];
    return firstA === firstB || firstA.startsWith(firstB) || firstB.startsWith(firstA);
  }

  function parseAuthorNamesFromBlock(authorEl) {
    const names = [];

    authorEl.querySelectorAll('em, a').forEach(function(el) {
      const name = el.textContent.replace(/\s+/g, ' ').trim();
      if (name) names.push(name);
    });

    const clone = authorEl.cloneNode(true);
    clone.querySelectorAll('em, a, .more-authors, i, .fa-solid').forEach(function(n) {
      n.remove();
    });
    clone.textContent
      .replace(/\s+/g, ' ')
      .trim()
      .split(/,\s*|\s+and\s+/i)
      .forEach(function(part) {
        part = part.trim();
        if (part && !/\bmore author/i.test(part)) names.push(part);
      });

    const moreSpan = authorEl.querySelector('.more-authors');
    if (moreSpan) {
      const onclick = moreSpan.getAttribute('onclick') || '';
      const match = onclick.match(/\?\s*'((?:\\'|[^'])*)'\s*:/);
      if (match) {
        match[1]
          .replace(/\\'/g, "'")
          .replace(/<[^>]+>/g, '')
          .split(/,\s*/)
          .forEach(function(part) {
            part = part.trim();
            if (part) names.push(part);
          });
      }
    }

    const seen = {};
    return names
      .map(function(n) { return n.replace(/\s+/g, ' ').trim(); })
      .filter(function(n) {
        if (!n || seen[n]) return false;
        seen[n] = true;
        return true;
      });
  }

  function publicationHasCoauthor(li, coauthorName) {
    const authorEl = li.querySelector('.author');
    if (!authorEl) return false;
    return parseAuthorNamesFromBlock(authorEl).some(function(name) {
      return authorNamesMatch(name, coauthorName);
    });
  }

  function updateYearSectionsAfterFilter() {
    if (window.refreshPublicationFilters) {
      window.refreshPublicationFilters();
      return;
    }

    document.querySelectorAll('.year-section').forEach(function(section) {
      const allItems = section.querySelectorAll('ol.bibliography > li');
      const hiddenItems = section.querySelectorAll('ol.bibliography > li.unloaded');
      if (allItems.length > 0 && allItems.length === hiddenItems.length) {
        section.classList.add('unloaded');
      } else {
        section.classList.remove('unloaded');
      }
    });
  }

  function updateCoauthorFilterBanner() {
    const banner = document.getElementById('coauthor-filter-banner');
    const nameEl = document.getElementById('coauthor-filter-name');
    if (!banner || !nameEl) return;

    if (activeCoauthorFilter) {
      nameEl.textContent = activeCoauthorFilter;
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }

  const COAUTHOR_NODE_SIZE = 23;
  // Blue → purple sequential (ColorBrewer "BuPu" style)
  const COAUTHOR_COLOR_STOPS = [
    '#f7fcfd', '#e0ecf4', '#bfd3e6', '#9ebcda', '#8c96c6',
    '#8c6bb1', '#88419d', '#810f7c', '#4d004b'
  ];
  const COAUTHOR_NODE_DIM_COLOR = '#c4c4c4';
  const COAUTHOR_LABEL_DIM_COLOR = '#a3a3a3';

  function coauthorColorFromScale(t) {
    const ratio = Math.min(1, Math.max(0, t));
    const segmentCount = COAUTHOR_COLOR_STOPS.length - 1;
    const pos = ratio * segmentCount;
    const index = Math.min(segmentCount - 1, Math.floor(pos));
    const localT = pos - index;
    return coauthorInterpolateColor(
      COAUTHOR_COLOR_STOPS[index],
      COAUTHOR_COLOR_STOPS[index + 1],
      localT
    );
  }

  function coauthorColorForCount(count, minCount, maxCount) {
    if (maxCount <= minCount) {
      return COAUTHOR_COLOR_STOPS[COAUTHOR_COLOR_STOPS.length - 1];
    }
    const logCount = Math.log(count);
    const logMin = Math.log(minCount);
    const logMax = Math.log(maxCount);
    const t = (logCount - logMin) / (logMax - logMin);
    return coauthorColorFromScale(t);
  }

  function coauthorInterpolateColor(colorA, colorB, t) {
    const a = coauthorHexToRgb(colorA);
    const b = coauthorHexToRgb(colorB);
    const ratio = Math.min(1, Math.max(0, t));
    const r = Math.round(a.r + (b.r - a.r) * ratio);
    const g = Math.round(a.g + (b.g - a.g) * ratio);
    const bl = Math.round(a.b + (b.b - a.b) * ratio);
    return '#' + [r, g, bl].map(function(v) {
      return v.toString(16).padStart(2, '0');
    }).join('');
  }

  function coauthorHexToRgb(hex) {
    const normalized = hex.replace('#', '');
    return {
      r: parseInt(normalized.slice(0, 2), 16),
      g: parseInt(normalized.slice(2, 4), 16),
      b: parseInt(normalized.slice(4, 6), 16)
    };
  }

  function coauthorNodeLuminance(hex) {
    const rgb = coauthorHexToRgb(hex);
    return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  }

  function coauthorGlowItemStyle(fillColor, overrides) {
    overrides = overrides || {};
    const lum = coauthorNodeLuminance(fillColor);
    const rgb = coauthorHexToRgb(fillColor);
    const shadowColor = lum > 0.72
      ? 'rgba(70, 105, 155, 0.22)'
      : 'rgba(' + Math.round(rgb.r * 0.5) + ',' + Math.round(rgb.g * 0.45) + ',' + Math.round(rgb.b * 0.7) + ', 0.16)';
    const borderColor = lum > 0.72
      ? 'rgba(90, 120, 170, 0.38)'
      : 'rgba(' + Math.min(255, rgb.r + 50) + ',' + Math.min(255, rgb.g + 40) + ',' + Math.min(255, rgb.b + 65) + ', 0.28)';

    return Object.assign({
      color: fillColor,
      opacity: 1,
      borderColor: borderColor,
      borderWidth: 1.5,
      shadowBlur: 6,
      shadowColor: shadowColor,
      shadowOffsetX: 0,
      shadowOffsetY: 0
    }, overrides);
  }

  function highlightCoauthorNode(selectedName) {
    if (!coauthorChart || !coauthorGraphNodes) return;

    coauthorGraphNodes.forEach(function(node) {
      const nodeKey = node.name || node.id;
      const isSelected = selectedName && nodeKey === selectedName;
      const baseColor = node.baseColor || COAUTHOR_COLOR_STOPS[COAUTHOR_COLOR_STOPS.length - 1];

      if (selectedName) {
        if (isSelected) {
          node.itemStyle = coauthorGlowItemStyle(baseColor, {
            borderColor: '#4d004b',
            borderWidth: 2,
            shadowBlur: 10,
            shadowColor: 'rgba(77, 0, 75, 0.3)'
          });
          delete node.label;
        } else {
          node.itemStyle = coauthorGlowItemStyle(COAUTHOR_NODE_DIM_COLOR, {
            opacity: 0.55,
            shadowBlur: 4,
            shadowColor: 'rgba(140, 140, 140, 0.12)'
          });
          node.label = { color: COAUTHOR_LABEL_DIM_COLOR };
        }
      } else {
        node.itemStyle = coauthorGlowItemStyle(baseColor);
        delete node.label;
      }
    });
    coauthorChart.setOption({ series: [{ data: coauthorGraphNodes }] }, { silent: true });
  }

  function applyCoauthorFilter(coauthorName) {
    activeCoauthorFilter = coauthorName || null;
    updateCoauthorFilterBanner();
    highlightCoauthorNode(activeCoauthorFilter);

    if (activeCoauthorFilter && bibsearchInput && bibsearchInput.value) {
      bibsearchInput.value = '';
      bibsearchInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    document.querySelectorAll('.year-section ol.bibliography > li').forEach(function(li) {
      const hide = activeCoauthorFilter ? !publicationHasCoauthor(li, activeCoauthorFilter) : false;
      li.classList.toggle('coauthor-filtered', hide);
    });

    updateYearSectionsAfterFilter();

    if (activeCoauthorFilter) {
      const firstVisible = document.querySelector('.year-section:not(.unloaded) ol.bibliography > li:not(.unloaded)');
      if (firstVisible) {
        firstVisible.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  function clearCoauthorFilter() {
    applyCoauthorFilter(null);
  }

  const coauthorFilterClearBtn = document.getElementById('coauthor-filter-clear');
  if (coauthorFilterClearBtn) {
    coauthorFilterClearBtn.addEventListener('click', clearCoauthorFilter);
  }

  const bibsearchInput = document.getElementById('bibsearch');
  if (bibsearchInput) {
    bibsearchInput.addEventListener('input', function() {
      if (activeCoauthorFilter && bibsearchInput.value.trim()) {
        clearCoauthorFilter();
      }
    });
  }

  // Fallback: build coauthor counts from rendered author lists (if bib parsing fails)
  function buildCoauthorCountsFromDom() {
    const coauthorCounts = {};
    const mainAuthorPatterns = ['teng liu', 'liu, teng', 'liu#, teng'];

    document.querySelectorAll('.year-section .author').forEach(authorBlock => {
      const rawText = authorBlock.textContent.replace(/\s+/g, ' ').trim();
      const lower = rawText.toLowerCase();

      const isMainAuthor = mainAuthorPatterns.some(p => lower.includes(p));
      if (!isMainAuthor) return;

      const parts = rawText.split(/,\s*/);
      const names = [];
      parts.forEach(part => {
        part.split(/\sand\s+/i).forEach(name => {
          const trimmed = name.trim();
          if (trimmed) names.push(trimmed);
        });
      });

      names.forEach(name => {
        const lowerName = name.toLowerCase();
        if (mainAuthorPatterns.some(p => lowerName.includes(p))) return;
        if (lowerName === 'and') return;
        // Skip collapsed-placeholder texts like "2 more authors"
        if (/\bmore author/.test(lowerName)) return;
        coauthorCounts[name] = (coauthorCounts[name] || 0) + 1;
      });
    });

    return coauthorCounts;
  }

  // Initialize citation chart
  const chartDom = document.getElementById('citation-chart');
  const myChart = echarts.init(chartDom);
  let coauthorChart = null;
  let coauthorGraphNodes = null;
  
  const option = {
    title: {
      text: 'Citations by Year',
      left: 'center',
      textStyle: {
        fontSize: 14
      }
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: function(params) {
        return params[0].name + '<br/>' + 
               'Citations: ' + params[0].value.toLocaleString();
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      containLabel: true
    },
    dataZoom: [
      {
        type: 'slider',
        show: true,
        xAxisIndex: [0],
        start: 0,
        end: 100,
        bottom: '5%',
        height: 20,
        handleStyle: {
          color: '#808080',
          borderColor: '#808080'
        },
        dataBackground: {
          areaStyle: {
            color: 'rgba(128, 128, 128, 0.1)'
          },
          lineStyle: {
            color: 'rgba(128, 128, 128, 0.3)',
            width: 1
          }
        },
        selectedDataBackground: {
          areaStyle: {
            color: 'rgba(128, 128, 128, 0.2)'
          },
          lineStyle: {
            color: '#808080',
            width: 1
          }
        },
        fillerColor: 'rgba(128, 128, 128, 0.2)',
        borderColor: '#808080'
      }
    ],
    xAxis: {
      type: 'category',
      data: years,
      axisLabel: {
        interval: 0,
        fontSize: 12,
        rotate: 45
      }
    },
    yAxis: {
      type: 'value',
      name: 'Citations',
      nameTextStyle: {
        fontSize: 12
      },
      axisLabel: {
        formatter: function(value) {
          return value.toLocaleString();
        },
        fontSize: 12
      }
    },
    series: [{
      data: citations,
      type: 'bar',
      barWidth: '50%',
      itemStyle: {
        color: '#808080',
        opacity: 0.8
      },
      emphasis: {
        itemStyle: {
          opacity: 1,
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      },
      label: {
        show: true,
        position: 'top',
        formatter: function(params) {
          return params.value.toLocaleString();
        },
        fontSize: 12
      }
    }]
  };

  myChart.setOption(option);

  // Load coauthor counts computed at build time from papers.bib
  let coauthorCounts = {};
  try {
    const el = document.getElementById('coauthor-counts-data');
    if (el && el.textContent) {
      coauthorCounts = JSON.parse(el.textContent.trim());
    }
  } catch (e) {
    console.warn('Failed to parse coauthor counts JSON:', e);
    coauthorCounts = {};
  }

  // If build-time data is empty, fall back to DOM-based extraction (without "and N more" nodes)
  if (!coauthorCounts || Object.keys(coauthorCounts).length === 0) {
    coauthorCounts = buildCoauthorCountsFromDom();
  }

  // Series padding inside the bordered frame; NODE_MARGIN is a hard keep-out zone from edges
  const COAUTHOR_GRAPH_INSET = { top: 8, right: 8, bottom: 8, left: 8 };
  const COAUTHOR_NODE_MARGIN = 32;
  const COAUTHOR_LABEL_PAD_RIGHT = 52;
  const COAUTHOR_INITIAL_ZOOM = 0.68;
  let coauthorInitialViewSet = false;

  function getCoauthorGraphBounds() {
    if (!coauthorChart) return null;
    const w = coauthorChart.getWidth();
    const h = coauthorChart.getHeight();
    const plotW = w - COAUTHOR_GRAPH_INSET.left - COAUTHOR_GRAPH_INSET.right;
    const plotH = h - COAUTHOR_GRAPH_INSET.top - COAUTHOR_GRAPH_INSET.bottom;
    const m = COAUTHOR_NODE_MARGIN;
    return {
      minX: m,
      maxX: plotW - m - COAUTHOR_LABEL_PAD_RIGHT,
      minY: m,
      maxY: plotH - m
    };
  }

  function clampCoauthorNodes() {
    if (!coauthorChart) return false;
    const bounds = getCoauthorGraphBounds();
    if (!bounds || bounds.maxX <= bounds.minX || bounds.maxY <= bounds.minY) return false;

    const nodes = coauthorGraphNodes;
    if (!nodes || !nodes.length) return false;

    let changed = false;
    nodes.forEach(function(node) {
      if (node.x == null || node.y == null) return;
      const r = (node.symbolSize || 10) / 2;
      const minX = bounds.minX + r;
      const maxX = bounds.maxX - r;
      const minY = bounds.minY + r;
      const maxY = bounds.maxY - r;
      const nx = Math.min(maxX, Math.max(minX, node.x));
      const ny = Math.min(maxY, Math.max(minY, node.y));
      if (nx !== node.x || ny !== node.y) {
        node.x = nx;
        node.y = ny;
        changed = true;
      }
    });

    if (changed) {
      coauthorChart.setOption({ series: [{ data: nodes }] }, { silent: true });
    }
    return changed;
  }

  function bindCoauthorDragClamp() {
    if (!coauthorChart) return;
    const zr = coauthorChart.getZr();
    let draggingNode = false;

    coauthorChart.on('mousedown', function(params) {
      draggingNode = params.dataType === 'node';
      if (draggingNode) clampCoauthorNodes();
    });

    zr.on('mousemove', function() {
      if (draggingNode) clampCoauthorNodes();
    });

    zr.on('mouseup', function() {
      if (draggingNode) {
        draggingNode = false;
        clampCoauthorNodes();
      }
    });

    zr.on('globalout', function() {
      draggingNode = false;
    });
  }

  // e.g. "Sheng Fang" -> "S. Fang", "Xiaosong Song Chen" -> "X.S. Chen"
  function abbreviateCoauthorName(name) {
    if (!name) return '';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '';
    if (parts.length === 1) return parts[0];
    const lastName = parts[parts.length - 1];
    const givenInitials = parts
      .slice(0, -1)
      .map(function(part) {
        return part.charAt(0).toUpperCase() + '.';
      })
      .join('');
    return givenInitials + ' ' + lastName;
  }

  let coauthorClampTimer = null;
  function scheduleCoauthorNodeClamp() {
    clampCoauthorNodes();
    if (coauthorClampTimer) return;
    let ticks = 0;
    coauthorClampTimer = setInterval(function() {
      clampCoauthorNodes();
      ticks += 1;
      if (ticks >= 120) {
        clearInterval(coauthorClampTimer);
        coauthorClampTimer = null;
      }
    }, 32);
  }

  function resizeCoauthorChart() {
    if (!coauthorChart) return;
    coauthorChart.resize();
    scheduleCoauthorNodeClamp();
  }

  function applyCoauthorInitialView() {
    if (!coauthorChart || coauthorInitialViewSet) return;
    coauthorInitialViewSet = true;
    coauthorChart.setOption({
      series: [{
        zoom: COAUTHOR_INITIAL_ZOOM,
        center: ['50%', '50%']
      }]
    }, { silent: true });
  }

  // Initialize coauthor network graph
  const graphDom = document.getElementById('coauthor-graph');
  const coauthorGraphFrame = document.querySelector('.coauthor-graph-frame');

  function initCoauthorNetworkChart() {
    if (!graphDom || coauthorChart || !Object.keys(coauthorCounts).length) return;
    if (graphDom.offsetWidth < 1 || graphDom.offsetHeight < 1) return;

    coauthorChart = echarts.init(graphDom);

    const nodes = [];
    const excludedCoauthors = ['jun chu','sang kwon lee','yatong qian', 'wei chen', 'quang quan nguyen', 'xingxiang chen', 'xianan qin'];
    const visibleCoauthors = [];

    Object.keys(coauthorCounts).forEach(function(name) {
      const count = coauthorCounts[name];
      if (count <= 1) return;
      const normName = name.toLowerCase();
      if (excludedCoauthors.includes(normName)) return;
      visibleCoauthors.push({ name: name, count: count });
    });

    const paperCounts = visibleCoauthors.map(function(entry) { return entry.count; });
    const minPaperCount = paperCounts.length ? Math.min.apply(null, paperCounts) : 1;
    const maxPaperCount = paperCounts.length ? Math.max.apply(null, paperCounts) : 1;

    visibleCoauthors.forEach(function(entry) {
      const baseColor = coauthorColorForCount(entry.count, minPaperCount, maxPaperCount);
      nodes.push({
        id: entry.name,
        name: entry.name,
        paperCount: entry.count,
        baseColor: baseColor,
        symbolSize: COAUTHOR_NODE_SIZE,
        draggable: true,
        itemStyle: coauthorGlowItemStyle(baseColor)
      });
    });

    coauthorGraphNodes = nodes;

    const graphOption = {
      tooltip: {
        formatter: function(params) {
          if (params.dataType === 'node') {
            const c = coauthorCounts[params.data.name] || 0;
            return params.data.name + '<br/>Papers together: ' + c;
          }
          return '';
        }
      },
      animationDuration: 600,
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          draggable: true,
          zoom: COAUTHOR_INITIAL_ZOOM,
          center: ['50%', '50%'],
          scaleLimit: { min: 0.35, max: 2.5 },
          data: nodes,
          edges: [],
          left: COAUTHOR_GRAPH_INSET.left,
          right: COAUTHOR_GRAPH_INSET.right,
          top: COAUTHOR_GRAPH_INSET.top,
          bottom: COAUTHOR_GRAPH_INSET.bottom,
          label: {
            show: true,
            position: 'right',
            formatter: function(params) {
              return abbreviateCoauthorName(params.data.name || '');
            },
            fontSize: 11
          },
          force: {
            initLayout: 'circular',
            repulsion: 110,
            gravity: 0.1,
            friction: 0.68,
            layoutAnimation: true
          }
        }
      ]
    };

    coauthorChart.setOption(graphOption);
    scheduleCoauthorNodeClamp();
    bindCoauthorDragClamp();

    coauthorChart.on('finished', function() {
      clampCoauthorNodes();
      applyCoauthorInitialView();
    });

    coauthorChart.on('dblclick', function(params) {
      if (params.dataType !== 'node') return;

      const nodeName = params.data.name || params.data.id;

      if (activeCoauthorFilter === nodeName) {
        clearCoauthorFilter();
      } else {
        applyCoauthorFilter(nodeName);
      }
    });

    resizeCoauthorChart();
    requestAnimationFrame(resizeCoauthorChart);
    setTimeout(function() {
      resizeCoauthorChart();
      applyCoauthorInitialView();
    }, 150);
    setTimeout(applyCoauthorInitialView, 700);
  }

  if (graphDom && Object.keys(coauthorCounts).length > 0) {
    initCoauthorNetworkChart();
    if (!coauthorChart) {
      requestAnimationFrame(initCoauthorNetworkChart);
      setTimeout(initCoauthorNetworkChart, 150);
      setTimeout(initCoauthorNetworkChart, 500);
    }
  }

  // Handle window resize and container layout changes
  const resizeObserver = new ResizeObserver(function() {
    if (myChart) {
      myChart.resize();
    }
    if (!coauthorChart) {
      initCoauthorNetworkChart();
    }
    resizeCoauthorChart();
  });
  
  const wrapper = document.querySelector('.pub-stats-wrapper');
  if (wrapper) {
    resizeObserver.observe(wrapper);
  }
  if (coauthorGraphFrame) {
    resizeObserver.observe(coauthorGraphFrame);
  }

  window.addEventListener('resize', function() {
    if (myChart) {
      myChart.resize();
    }
    if (!coauthorChart) {
      initCoauthorNetworkChart();
    }
    resizeCoauthorChart();
  });

  window.addEventListener('load', function() {
    if (!coauthorChart) {
      initCoauthorNetworkChart();
    }
    resizeCoauthorChart();
  });
});
</script>
