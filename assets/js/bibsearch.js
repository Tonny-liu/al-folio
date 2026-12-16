import { initializeLabelFilter } from "./publication-labels.js";
import { initializeYearRuler } from "./publication-years.js";
import { highlightSearchTerm } from "./highlight-search-term.js";

const normalize = (text) => text.replace(/\s+/g, " ").trim().toLowerCase();

// Index the complete byline once, independently of "more authors" and CSS highlighting.
function readPaper(element) {
  const byline = element.querySelector("[data-publication-authors]");
  const authors = new Set();
  for (const { first, prefix, last } of JSON.parse(byline?.dataset.publicationAuthors || "[]") || []) {
    const name = [first, prefix, last]
      .join(" ")
      .replace(/[*∗†‡§¶‖&^#]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (name) authors.add(name);
  }
  const row = element.querySelector("[data-publication-labels]");
  const labels = (row?.dataset.publicationLabels || "")
    .split(";")
    .map((label) => label.trim().replace(/\s+/g, " "))
    .filter(Boolean);

  // Exclude the dropdown controls and the names of BibTeX fields from keyword matches.
  const fields = element.querySelectorAll("abbr, .title, .periodical-text, .periodical + .periodical, div.abstract, div.award, .bibtex .s");
  const key = element.querySelector(".row > [id]")?.id || "";
  const doi = element.querySelector(".title a")?.getAttribute("href") || "";
  const text = [key, doi, ...authors, ...labels, ...Array.from(fields, (field) => field.textContent)].map(normalize).join("\n");
  return { element, authors, labels, text };
}

function searchFragment() {
  let fragment = window.location.hash.slice(1);
  try {
    fragment = decodeURIComponent(fragment);
  } catch {
    // Keep literal percent signs from manually entered search terms.
  }
  // Year and paper anchors are not search terms.
  if (/^year-\d{4}$/.test(fragment) || document.getElementById(fragment)) return null;
  return fragment;
}

export function initPublicationFilters(clearCoauthors) {
  const input = document.getElementById("bibsearch");
  const clearSearch = document.getElementById("bibsearch-clear");
  const banner = document.getElementById("coauthor-filter-banner");
  const authorText = document.getElementById("coauthor-filter-name");
  const empty = document.getElementById("publication-empty");
  const groups = Array.from(document.querySelectorAll(".year-section"), (section) => {
    const year = section.id.slice("year-".length);
    const link = document.querySelector(`.year-link[data-year="${year}"]`);
    const papers = Array.from(section.querySelectorAll("ol.bibliography > li"), readPaper);
    return { year, section, link, papers };
  });
  const papers = groups.flatMap((group) => group.papers);
  const anchoredYear = () => groups.find(({ section }) => window.location.hash === "#" + section.id);
  let authors = [];
  const topics = initializeLabelFilter(papers, refresh);
  const updateYearRuler = initializeYearRuler(groups, refresh);
  let lastQuery = "";
  let highlightTimer;

  function refresh(onlyYear = window.history.state?.onlyYear) {
    // A year anchor locates a section. Only an explicit filter limits the list.
    const target = anchoredYear();
    const active = target && target.year === onlyYear ? target : null;
    const query = normalize(input?.value || "");
    const label = topics?.value;
    const yearQuery = /^\d{4}$/.test(query);
    let total = 0;
    let visible = 0;
    for (const group of groups) {
      const showYear = !active || active === group;
      let count = 0;
      for (const paper of group.papers) {
        const matches =
          (yearQuery ? group.year === query : paper.text.includes(query)) &&
          (!label || paper.labels.some((value) => value.toLowerCase() === label)) &&
          authors.every((name) => paper.authors.has(name));
        paper.element.classList.toggle("unloaded", !showYear || !matches);
        if (matches) count++;
      }
      // Other years keep their matching counts so the user can switch years directly.
      total += count;
      if (showYear) visible += count;
      group.section.classList.toggle("unloaded", !showYear || !count);
      group.link.dataset.count = count;
      group.link.setAttribute("aria-label", `${group.year}, ${count} ${count === 1 ? "publication" : "publications"}`);
      if (count || active === group) {
        group.link.setAttribute("href", "#" + group.section.id);
        group.link.removeAttribute("aria-disabled");
      } else {
        group.link.removeAttribute("href");
        group.link.setAttribute("aria-disabled", "true");
      }
    }
    updateYearRuler(target, total);
    empty.hidden = visible > 0;
    banner.hidden = !authors.length;
    authorText.textContent = authors.join(" and ");
    clearSearch?.classList.toggle("visible", !!input.value);
    if (lastQuery !== query) {
      lastQuery = query;
      // Filtering is immediate. Defer the more expensive text traversal until typing pauses.
      clearTimeout(highlightTimer);
      if (window.CSS?.highlights) {
        const highlight = () => highlightSearchTerm({ search: query, selector: ".year-section .bibliography > li" });
        if (query) highlightTimer = setTimeout(highlight, 150);
        else highlight();
      }
    }
  }

  function clearSearchFragment(includeYear = false) {
    if (searchFragment() || (includeYear && anchoredYear())) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  // Keywords and graph selections replace each other. Either can be combined with a topic.
  function setAuthors(names) {
    authors = names;
    if (names.length && input) {
      input.value = "";
      clearSearchFragment();
    }
    refresh();
  }

  function updateSearch() {
    if (authors.length && input && normalize(input.value)) clearCoauthors();
    else refresh();
  }

  if (input) {
    input.addEventListener("input", () => {
      // Typing an explicit year replaces a previously selected sidebar year.
      clearSearchFragment(/^\d{4}$/.test(normalize(input.value)));
      updateSearch();
    });
    clearSearch.addEventListener("click", () => {
      input.value = "";
      clearSearchFragment();
      refresh();
      input.focus();
    });
  }

  function readHash() {
    const fragment = searchFragment();
    if (input && fragment !== null) input.value = fragment;
  }
  readHash();
  window.addEventListener("hashchange", () => {
    readHash();
    updateSearch();
    // The browser saves the last scroll position reached during a drag. On
    // Back/Forward, align the document with the restored year after filtering.
    const section = anchoredYear()?.section;
    if (section && !section.classList.contains("unloaded")) section.scrollIntoView({ block: "start", behavior: "instant" });
  });

  document.getElementById("publication-reset").addEventListener("click", () => {
    if (input) input.value = "";
    clearSearchFragment(true);
    topics?.reset();
    if (authors.length) clearCoauthors();
    else refresh();
    input?.focus();
  });
  refresh();
  return { papers, setAuthors };
}
