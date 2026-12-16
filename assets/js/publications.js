import { initPublicationFilters } from "./bibsearch.js";
import { renderCitations } from "./citation-dots.js";
import { renderCoauthors } from "./coauthor-network.js";

const citations = document.getElementById("citation-chart");
renderCitations(citations, JSON.parse(citations.dataset.citations));

const graph = document.getElementById("coauthor-graph");
const counts = JSON.parse(document.getElementById("coauthor-counts-data").textContent);
const edges = JSON.parse(document.getElementById("coauthor-edges-data").textContent);
const filters = initPublicationFilters(() => clearCoauthors());

// Keep the existing fallback for builds without precomputed coauthor counts.
if (!Object.keys(counts).length) {
  const owner = graph.dataset.owner;
  for (const { authors } of filters.papers) {
    if (!authors.has(owner)) continue;
    for (const name of authors) {
      if (name !== owner && name !== "others") counts[name] = (counts[name] || 0) + 1;
    }
  }
}

const clearCoauthors = renderCoauthors(graph, {
  counts,
  edges,
  layout: JSON.parse(graph.dataset.layout) || {},
  onFilter: filters.setAuthors,
});
document.getElementById("coauthor-filter-clear").addEventListener("click", clearCoauthors);
