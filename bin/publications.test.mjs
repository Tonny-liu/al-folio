import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { pathToFileURL } from "node:url";
import { Window } from "happy-dom";

// Run the built modules against the same Jekyll markup deployed to the site.
// Do not load remote scripts, fonts, badges or images.
const site = resolve(process.env.SITE_DIR || "_site");
const html = readFileSync(resolve(site, "publications/index.html"), "utf8");
const entry = pathToFileURL(resolve(site, "assets/js/publications.js"));
const find = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const items = ".year-section ol.bibliography > li";
const visible = () => all(items + ":not(.unloaded)");
const keys = (papers) => papers.map((li) => li.querySelector(".row > [id]").id);
const graphNode = (name) => find(`.coauthor-node[aria-label^="${name},"]`);
const choose = (name) => graphNode(name).dispatchEvent(new window.MouseEvent("dblclick"));
const search = (value) => {
  const input = find("#bibsearch");
  input.value = value;
  input.dispatchEvent(new window.Event("input"));
};

async function openPage(t, hash = "") {
  const url = "http://localhost/publications/" + hash;
  const window = new Window({ url, settings: { disableJavaScriptFileLoading: true, disableErrorCapturing: true } });
  const { document, ResizeObserver, CSS } = window;
  Object.assign(globalThis, { window, document, ResizeObserver, CSS });
  document.documentElement.innerHTML = html;
  // DOM emulation has no layout engine. Give the SVG a measurable drawing area.
  Object.defineProperties(find("#citation-chart"), { clientWidth: { value: 430 }, clientHeight: { value: 340 } });
  await import(`${entry}?test=${encodeURIComponent(t.name + hash)}`);
}
beforeEach((t) => openPage(t));
afterEach(() => window.happyDOM.close());

test("collapsed bylines match by surname and full name, independently of highlighting", () => {
  const folded = all(items).filter((li) => li.querySelector("[data-publication-authors]").dataset.publicationAuthors.includes("Carnicer"));
  assert.ok(folded.some((li) => li.querySelector(".more-authors")));
  search("Carnicer");
  assert.deepEqual(keys(visible()), keys(folded));
  search("  XIAOSONG   chen  ");
  const fromSearch = keys(visible());
  assert.ok(fromSearch.length);
  choose("Xiaosong Chen");
  assert.equal(find("#bibsearch").value, "");
  assert.deepEqual(keys(visible()), fromSearch);
  search("Carnicer");
  assert.equal(find("#coauthor-filter-banner").hidden, true);
  assert.deepEqual(keys(visible()), keys(folded));
});

test("year counts, links and empty state follow the intersection of topic and author filters", () => {
  const papers = all(items);
  const label = find('[data-label="biophysics"]');
  label.click();
  const expected = papers.filter((li) =>
    li
      .querySelector("[data-publication-labels]")
      ?.dataset.publicationLabels.split(";")
      .some((text) => text.trim() === "Biophysics")
  );
  assert.ok(expected.length && expected.length < papers.length);
  assert.deepEqual(keys(visible()), keys(expected));
  for (const link of all(".year-link")) {
    const section = find("#year-" + link.dataset.year);
    const count = expected.filter((paper) => section.contains(paper)).length;
    assert.equal(Number(link.dataset.count), count);
    assert.equal(section.classList.contains("unloaded"), !count);
    assert.equal(link.getAttribute("href"), count ? "#" + section.id : null);
    assert.equal(link.getAttribute("aria-disabled"), count ? null : "true");
  }
  // Choose any displayed author outside this topic, even as the publication list grows.
  const unrelated = all(".coauthor-node").find((button) => {
    const name = button.getAttribute("aria-label").split(",")[0];
    return !expected.some((paper) => authorsFor(paper).includes(name));
  });
  unrelated.dispatchEvent(new window.MouseEvent("dblclick"));
  assert.equal(visible().length, 0);
  assert.equal(find("#publication-empty").hidden, false);
  find("#publication-reset").click();
  assert.equal(find("#publication-empty").hidden, true);
  assert.equal(label.getAttribute("aria-pressed"), "false");
  assert.equal(find("#coauthor-filter-banner").hidden, true);
  assert.ok(all(".year-link").every((link) => link.hasAttribute("href") && !link.hasAttribute("aria-disabled")));
  assert.deepEqual(keys(visible()), keys(papers));
  assert.equal(document.activeElement, find("#bibsearch"));
});

function doubleClickYear(link) {
  const fire = (type, detail) => link.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, detail }));
  fire("click", 1);
  fire("click", 2);
  fire("dblclick", 2);
}

test("reopening a year link navigates without filtering", async (t) => {
  const href = all(".year-link[href]")[1].getAttribute("href");
  await window.happyDOM.close();
  await openPage(t, href);
  assert.equal(find("#bibsearch").value, "");
  assertYearMarker(find(`.year-link[href="${href}"]`));
  assert.deepEqual(keys(visible()), keys(all(items)));
});

test("clicking a year navigates and clears any year restriction without changing the citation chart", (t) => {
  const papers = all(items);
  const chart = find("#citation-chart").innerHTML;
  const [first, second] = all(".year-link[href]");
  for (const link of [first, second]) {
    const section = find("#year-" + link.dataset.year);
    const scroll = t.mock.method(section, "scrollIntoView");
    link.click();
    assert.ok(scroll.mock.callCount());
    assert.equal(window.location.hash, "#" + section.id);
    assertYearMarker(link);
    assert.deepEqual(keys(visible()), keys(papers));
    assert.equal(find(".year-section.unloaded"), null);
    assert.equal(find("#citation-chart").innerHTML, chart);
    if (link === first) {
      doubleClickYear(link);
      assert.equal(visible().length, Number(link.dataset.count));
    }
  }
});

test("double-clicking filters, switches years and toggles the same year off", () => {
  const papers = all(items);
  const [first, second] = all(".year-link[href]");
  for (const link of [first, second]) {
    const section = find("#year-" + link.dataset.year);
    const expected = papers.filter((paper) => section.contains(paper));
    assert.equal(Number(link.dataset.count), expected.length);
    assert.equal(link.getAttribute("href"), "#" + section.id);
    assert.equal(link.hasAttribute("aria-disabled"), false);
    doubleClickYear(link);
    assert.deepEqual(keys(visible()), keys(expected));
    const displayed = all(".year-section:not(.unloaded)").map((group) => group.id);
    const selected = all('.year-link[aria-current="true"]').map((item) => item.dataset.year);
    assert.deepEqual(displayed, [section.id]);
    assert.deepEqual(selected, [link.dataset.year]);
  }
  doubleClickYear(second);
  assert.deepEqual(keys(visible()), keys(papers));
});

test("year selection combines with topic and author filters and clears on reset", () => {
  const papers = all(items);
  doubleClickYear(find('.year-link[data-year="2026"]'));
  find('[data-label="ecology"]').click();
  choose("Niklas Boers");
  const matches = papers.filter((paper) => {
    const labels = paper.querySelector("[data-publication-labels]")?.dataset.publicationLabels.split(";");
    return labels?.some((label) => label.trim() === "Ecology") && authorsFor(paper).includes("Niklas Boers");
  });
  const expected = matches.filter((paper) => paper.closest("#year-2026"));
  assert.ok(expected.length && expected.length < matches.length);
  assert.deepEqual(keys(visible()), keys(expected));
  const other = find('.year-link[href="#year-2025"]');
  assert.equal(Number(other.dataset.count), matches.filter((paper) => paper.closest("#year-2025")).length);
  find('[data-label="biophysics"]').click();
  assert.equal(find("#publication-empty").hidden, false);
  find("#publication-reset").click();
  assert.equal(find('.year-link[aria-current="true"]'), null);
  assert.deepEqual(keys(visible()), keys(papers));
});

function assertYearMarker(link) {
  const marker = find(".year-marker[data-year][data-count]");
  assert.ok(marker, "The year marker must show a year and a paper count");
  assert.equal(marker.dataset.year, link?.dataset.year ?? "All");
  assert.equal(marker.dataset.count, link?.dataset.count ?? String(visible().length));
}

test("manual scrolling follows visible years without navigating or changing filters", async (t) => {
  find('[data-label="tipping points"]').click();
  const [first, second] = all(".year-link[href]");
  const sections = all(".year-section:not(.unloaded)");
  assert.ok(sections.length >= 3 && find(".year-section.unloaded"));
  let offset = 0;
  Object.defineProperties(window, { innerHeight: { value: 800 }, scrollY: { get: () => offset } });
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 600 + sections.length * 555 });
  // Hidden sections retain happy-dom's zero rect. The first visible year starts below the charts.
  sections.forEach((section, index) => {
    const top = index ? 1115 + (index - 1) * 555 : 600;
    section.getBoundingClientRect = () => new window.DOMRect(0, top - offset, 800, index ? 555 : 515);
  });
  const jump = t.mock.method(window.Element.prototype, "scrollIntoView");
  const move = t.mock.method(window, "scrollTo");
  const jumps = () => jump.mock.callCount() + move.mock.callCount();
  const scroll = async (position, link) => {
    const papers = keys(visible());
    const hash = window.location.hash;
    const before = jumps();
    offset = position;
    window.dispatchEvent(new window.Event("scroll"));
    await new Promise((resolve) => window.requestAnimationFrame(resolve));
    assertYearMarker(link);
    const active = all('.year-stop[aria-current="true"]').map((stop) => stop.dataset.year);
    assert.deepEqual(active, [link?.dataset.year ?? "All"]);
    assert.equal(window.location.hash, hash);
    assert.deepEqual(keys(visible()), papers);
    assert.equal(jumps(), before);
  };
  await scroll(1050, second);
  await scroll(535, first);
  await scroll(0);
  // Neither of the two short final sections can reach the top of the viewport.
  const bottom = document.documentElement.scrollHeight - window.innerHeight;
  sections.at(-2).getBoundingClientRect = () => new window.DOMRect(0, bottom + 240 - offset, 800, 210);
  sections.at(-1).getBoundingClientRect = () => new window.DOMRect(0, bottom + 450 - offset, 800, 250);
  const links = all(".year-link[href]");
  await scroll(bottom - 120, links.at(-2));
  await scroll(bottom, links.at(-1));
  doubleClickYear(second);
  // Let happy-dom finish its queued hashchange before measuring manual scrolling.
  await window.happyDOM.waitUntilComplete();
  await scroll(0, second);
});

test("All restores the filtered total and preserves topic, author and keyword selections", () => {
  const resetYear = find(".years-container button.year-all");
  assertYearMarker();
  const topic = find('[data-label="ecology"]');
  topic.click();
  choose("Niklas Boers");
  for (const keyword of ["", "Boers"]) {
    if (keyword) search(keyword);
    const expected = visible();
    assertYearMarker();
    const link = find(".year-link[href]");
    doubleClickYear(link);
    assertYearMarker(link);
    const thisYear = expected.filter((paper) => paper.closest("#year-" + link.dataset.year));
    assert.ok(thisYear.length && thisYear.length < expected.length);
    assert.deepEqual(keys(visible()), keys(thisYear));
    resetYear.click();
    assertYearMarker();
    assert.deepEqual(keys(visible()), keys(expected));
    assert.equal(topic.getAttribute("aria-pressed"), "true");
    assert.equal(find("#bibsearch").value, keyword);
    assert.equal(find("#coauthor-filter-banner").hidden, Boolean(keyword));
  }
});

test("keyboard navigation skips disabled years and only Shift+Enter filters", () => {
  find('[data-label="biophysics"]').click();
  const papers = visible();
  const resetYear = find(".year-all");
  const available = all(".year-link[href]");
  assert.ok(available.length > 1 && find('.year-link[aria-disabled="true"]'));
  const first = available[0];
  const last = available.at(-1);
  const press = (from, key, to, shiftKey = false) => {
    from.focus();
    const native = from.dispatchEvent(new window.KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
    if (native && key === "Enter" && !shiftKey) from.click();
    assertYearMarker(to);
    assert.equal(find('.year-link[aria-current="true"]')?.dataset.year, to?.dataset.year);
    const expected = shiftKey ? papers.filter((paper) => paper.closest("#year-" + to.dataset.year)) : papers;
    assert.deepEqual(keys(visible()), keys(expected));
  };
  press(resetYear, "ArrowDown", first);
  press(first, "Enter", first, true);
  press(first, "Enter", first);
  press(first, "ArrowUp");
  press(resetYear, "End", last);
  press(last, "Home");
});

test("dragging scrolls through all years live, commits once and restores the marker on cancel", (t) => {
  const ruler = find(".years-container");
  const rows = [find(".year-all"), ...all(".year-link")];
  const rect = new window.DOMRect(30, 80, 90, 32 * rows.length);
  ruler.getBoundingClientRect = () => rect;
  const pointer = (type, row) => {
    const target = type === "pointerdown" ? rows[row] : ruler;
    const point = { pointerId: 1, pointerType: "mouse", isPrimary: true, clientX: 60, clientY: rect.top + 32 * (row + 0.5) };
    const buttons = type === "pointerdown" || type === "pointermove" ? 1 : 0;
    target.dispatchEvent(new window.PointerEvent(type, { ...point, buttons, bubbles: true, cancelable: true }));
  };
  const papers = keys(visible());
  doubleClickYear(rows[1]);
  assert.ok(visible().length < papers.length);
  const initial = window.history.length;
  pointer("pointerdown", 1);
  for (const index of [2, 3]) {
    const scroll = t.mock.method(find("#year-" + rows[index].dataset.year), "scrollIntoView");
    pointer("pointermove", index);
    assert.ok(scroll.mock.callCount());
    assertYearMarker(rows[index]);
    assert.deepEqual(keys(visible()), papers);
  }
  assert.equal(window.history.length, initial);
  pointer("pointerup", 3);
  assert.equal(window.history.length, initial + 1);
  assertYearMarker(rows[3]);
  assert.equal(window.location.hash, rows[3].getAttribute("href"));
  assert.deepEqual(keys(visible()), papers);
  pointer("pointerdown", 3);
  pointer("pointermove", 1);
  assertYearMarker(rows[1]);
  pointer("pointercancel", 1);
  assertYearMarker(rows[3]);
  assert.deepEqual(keys(visible()), papers);
  assert.equal(window.history.length, initial + 1);
});

test("touch opens the ruler, then navigates on a tap and filters on a double tap", async () => {
  const ruler = find(".years-container");
  const year = find(".year-link[href]");
  const tap = () => {
    const point = { pointerId: 1, pointerType: "touch", isPrimary: true, clientY: 72, bubbles: true };
    year.dispatchEvent(new window.PointerEvent("pointerdown", point));
    year.dispatchEvent(new window.PointerEvent("pointerup", point));
    year.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  };
  tap();
  assert.ok(ruler.classList.contains("is-open"));
  assertYearMarker();
  tap();
  assertYearMarker(year);
  assert.deepEqual(keys(visible()), keys(all(items)));
  assert.equal(window.location.hash, year.getAttribute("href"));
  tap();
  const selected = all(`#year-${year.dataset.year} ol.bibliography > li`);
  assert.deepEqual(keys(visible()), keys(selected));
  find("#bibsearch").dispatchEvent(new window.PointerEvent("pointerdown", { bubbles: true }));
  await new Promise((resolve) => window.setTimeout(resolve, 0));
  assert.equal(ruler.classList.contains("is-open"), false);
  assertYearMarker(year);
});

test("returning to a year anchor realigns the list with the ruler after filtering", (t) => {
  const [first, second] = all(".year-link[href]");
  doubleClickYear(second);
  const section = find(first.getAttribute("href"));
  const scroll = t.mock.method(section, "scrollIntoView");
  window.history.replaceState(null, "", first.getAttribute("href"));
  window.dispatchEvent(new window.Event("hashchange"));
  assertYearMarker(first);
  assert.deepEqual(keys(visible()), keys(all(items)));
  assert.equal(scroll.mock.callCount(), 1);
});

test("year searches use publication dates and native fragments are not keywords", () => {
  for (const group of all(".year-section")) {
    search(group.id.slice(5));
    assert.deepEqual(keys(visible()), keys(Array.from(group.querySelectorAll("ol.bibliography > li"))));
  }
  find("#bibsearch-clear").click();
  for (const id of [find(".year-section").id, keys(visible())[0], "Xiaosong%20Chen"]) {
    window.history.replaceState(null, "", "#" + id);
    window.dispatchEvent(new window.Event("hashchange"));
    assert.equal(find("#bibsearch").value, id === "Xiaosong%20Chen" ? "Xiaosong Chen" : "");
    if (id.startsWith("year-")) assert.deepEqual(keys(visible()), keys(all(items)));
  }
  find("#bibsearch-clear").click();
  assert.equal(window.location.hash, "");
  assert.equal(visible().length, all(items).length);
});

test("clearing an empty keyword search restores all years and removes the topic", () => {
  const topic = find('[data-label="biophysics"]');
  topic.click();
  search("no-such-publication-123456789");
  assert.equal(visible().length, 0);
  assert.equal(find("#publication-empty").hidden, false);
  assert.equal(find(".year-link[href]"), null);
  find("#publication-reset").click();
  assert.equal(find("#bibsearch").value, "");
  assert.equal(find("#bibsearch-clear").classList.contains("visible"), false);
  assert.equal(topic.getAttribute("aria-pressed"), "false");
  assert.equal(visible().length, all(items).length);
  assert.equal(find("#publication-empty").hidden, true);
});

function authorsFor(paper) {
  return JSON.parse(paper.querySelector("[data-publication-authors]").dataset.publicationAuthors).map(({ first, prefix, last }) =>
    [first, prefix, last]
      .filter(Boolean)
      .join(" ")
      .replace(/[*∗†‡§¶‖&^#]/g, "")
      .trim()
  );
}

test("network nodes and pairs agree with the bibliography and filter to shared papers", () => {
  const papers = all(items).map(authorsFor);
  const nodes = all(".coauthor-node");
  assert.ok(nodes.length > 1);
  const names = nodes.map((node) => node.getAttribute("aria-label").split(",")[0]);
  const counts = JSON.parse(find("#coauthor-counts-data").textContent);
  for (const name of names) {
    assert.equal(counts[name], papers.filter((names) => names.includes(name)).length, name);
  }
  const edges = JSON.parse(find("#coauthor-edges-data").textContent).filter(([a, b]) => names.includes(a) && names.includes(b));
  assert.equal(all("#coauthor-graph path").length, edges.length);
  for (const [a, b, count] of edges) {
    assert.equal(count, papers.filter((authors) => authors.includes(a) && authors.includes(b)).length, a + " / " + b);
  }
  const [a, b, count] = edges[0];
  choose(a);
  graphNode(b).click();
  assert.equal(visible().length, count);
  assert.ok(visible().every((li) => authorsFor(li).includes(a) && authorsFor(li).includes(b)));
  find("#coauthor-filter-clear").click();
  assert.equal(visible().length, papers.length);
});

test("citation dots and range reflect the manually maintained yearly counts", () => {
  const chart = find("#citation-chart");
  const years = Object.entries(JSON.parse(chart.dataset.citations));
  assert.ok(years.length);
  for (const [year, count] of years) {
    assert.equal(all(`#citation-chart [data-year="${year}"] circle`).length, count, year);
  }
  const start = find("#citation-start");
  start.value = start.max;
  start.dispatchEvent(new window.Event("input"));
  assert.equal(all("#citation-chart circle").length, years.at(-1)[1]);
  start.value = start.min;
  start.dispatchEvent(new window.Event("input"));
  assert.equal(
    all("#citation-chart circle").length,
    years.reduce((sum, [, count]) => sum + count, 0)
  );
});
