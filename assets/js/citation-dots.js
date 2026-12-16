const instances = new WeakMap();

function svgElement(tag, attributes = {}, text) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  if (text !== undefined) element.textContent = text;
  return element;
}

// Use the same colour at a given height across all years.
function rowColour(row, topRow) {
  const middle = Math.round(topRow * 0.42);
  if (row < middle) return `color-mix(in srgb, var(--pub-sea) ${(100 * (middle - row)) / middle}%, var(--pub-iris))`;
  return `color-mix(in srgb, var(--pub-iris) ${(100 * (topRow - row)) / (topRow - middle)}%, var(--pub-plum))`;
}

// Slider positions are indices so a gap in the records never selects a missing year.
function bindRange(range, years, signal, showYears) {
  const max = years.length - 1;
  if (!range) return showYears(0, max);

  const track = range.querySelector(".pub-slider-track");
  const start = range.querySelector("#citation-start");
  const end = range.querySelector("#citation-end");
  let low = Math.max(0, years.length - 8);
  let high = max;

  function sync() {
    for (const [input, side, index] of [
      [start, "start", low],
      [end, "end", high],
    ]) {
      const year = years[index][0];
      input.value = index;
      input.setAttribute("aria-valuetext", year);
      range.querySelector(`#citation-${side}-year`).value = year;
      range.style.setProperty(`--${side}`, `${(100 * index) / (max || 1)}%`);
    }
    showYears(low, high);
  }

  function move(input, index) {
    const next = input === start ? Math.min(index, high) : Math.max(index, low);
    // Both native inputs need the full track for positioning. Clamp keyboard moves here.
    input.value = next;
    if (next === (input === start ? low : high)) return;
    if (input === start) low = next;
    else high = next;
    sync();
  }

  for (const input of [start, end]) {
    input.min = 0;
    input.max = max;
    input.step = 1;
    input.disabled = max === 0;
    input.addEventListener("input", () => move(input, input.valueAsNumber), { signal });
  }
  sync();
  range.hidden = max === 0;
  if (!max) return;

  // Capture on the common track, so either thumb can be moved even when they overlap.
  let drag = null;
  function dragTo(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { left, width } = track.getBoundingClientRect();
    if (!width) return;
    const position = max * Math.max(0, Math.min(1, (event.clientX - left) / width));
    const index = Math.round(position);
    if (!drag.input) {
      // Wait for a direction when the gesture starts on a single selected year.
      if (low === high && index === low) return;
      drag.input = position <= (low + high) / 2 ? start : end;
      drag.input.focus({ preventScroll: true });
    }
    move(drag.input, index);
  }

  track.addEventListener(
    "pointerdown",
    (event) => {
      if (drag || event.button !== 0 || !event.isPrimary) return;
      event.preventDefault();
      drag = { id: event.pointerId };
      track.setPointerCapture(event.pointerId);
      dragTo(event);
    },
    { signal }
  );
  track.addEventListener("pointermove", dragTo, { signal });
  function finishDrag(event) {
    if (event.pointerId !== drag?.id) return;
    if (event.type === "pointerup") dragTo(event);
    drag = null;
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) track.addEventListener(type, finishDrag, { signal });
}

export function renderCitations(container, data) {
  instances.get(container)?.abort();
  const range = document.getElementById("citation-range");
  const years = Object.entries(data ?? {})
    .filter(([year, count]) => /^\d{4}$/.test(year) && Number.isSafeInteger(count) && count >= 0)
    .sort(([a], [b]) => Number(a) - Number(b));
  const section = container.closest(".pub-stat-block");
  if (section) section.hidden = years.length === 0;
  if (!years.length) {
    if (range) range.hidden = true;
    container.replaceChildren();
    return;
  }

  const controller = new AbortController();
  instances.set(container, controller);

  const plot = svgElement("svg", { "aria-hidden": true });
  const controls = document.createElement("div");
  controls.className = "citation-years";
  container.replaceChildren(plot, controls);

  let first, last, visible, maximum, minWidth;
  let selected = null;
  let highlighted = null;
  const marks = [];

  function highlight(index) {
    highlighted = index;
    marks.forEach((group, offset) => {
      const i = first + offset;
      group.classList.toggle("citation-accent", i === (index ?? last));
      group.classList.toggle("citation-active", i === index);
      group.classList.toggle("citation-muted", index !== null && i !== index);
    });
  }

  function select(index) {
    selected = index;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    highlight(index);
  }

  const buttons = years.map(([year, count], i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `${year}, ${count} ${count === 1 ? "citation" : "citations"}`);
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") highlight(i);
    });
    button.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "touch") highlight(selected);
    });
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) highlight(i);
    });
    button.addEventListener("blur", () => highlight(selected));
    button.addEventListener("click", () => select(selected === i ? null : i));
    button.addEventListener("keydown", (event) => {
      if (event.key === "Escape") return select(null);
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = i + step;
      buttons[next < first ? last : next > last ? first : next].focus();
    });
    return button;
  });

  let drawnWidth, drawnHeight;
  function draw() {
    const width = Math.max(container.clientWidth, minWidth);
    const height = container.clientHeight;
    if (!container.clientWidth || !height) return;
    if (width === drawnWidth && height === drawnHeight) return;
    drawnWidth = width;
    drawnHeight = height;
    plot.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const slot = width / visible.length;
    const yearSize = Math.min(slot / 2.5, slot < 43 ? 11.5 : 13);
    const numberSize = Math.min(14, (slot - 2) / (0.6 * String(maximum).length));
    const baseline = height - 43;
    const topRow = Math.max(2, Math.ceil(maximum / 4) - 1);
    const colours = Array.from({ length: topRow + 1 }, (_, row) => rowColour(row, topRow));
    // Scale to the visible years, but keep the dots together for small counts.
    const pitch = Math.min(7.5, (baseline - 36) / topRow);
    const spacing = Math.min(7.5, slot / 4.5, pitch + 0.55);
    const radius = Math.min(2.5, pitch * 0.37, spacing * 0.4);
    const line = svgElement("line", { x1: 3, x2: width - 3, y1: baseline + 10, y2: baseline + 10, stroke: "var(--pub-rule)", "stroke-width": 0.8 });

    marks.length = 0;
    visible.forEach(([year, count], i) => {
      const x = slot * (i + 0.5);
      const lastRow = Math.max(0, Math.ceil(count / 4) - 1);
      const group = svgElement("g", { "data-year": year, "text-anchor": "middle" });
      const dots = svgElement("g", { class: "citation-pixels" });
      group.append(
        svgElement("rect", { x: i * slot, y: 5, width: slot, height: height - 7, rx: 5, class: "citation-band" }),
        svgElement("text", { x, y: height - 12, class: "citation-year", "font-size": yearSize }, year),
        svgElement("text", { x, y: baseline - lastRow * pitch - 11, class: "citation-number", "font-size": numberSize }, count),
        dots
      );
      for (let j = 0; j < count; j++) {
        const row = Math.floor(j / 4);
        const dx = ((j % 4) - (Math.min(count, 4) - 1) / 2) * spacing;
        dots.append(svgElement("circle", { cx: x + dx, cy: baseline - row * pitch, r: radius, fill: colours[row] }));
      }
      marks[i] = group;
    });
    plot.replaceChildren(line, ...marks);
    highlight(highlighted);
  }

  bindRange(range, years, controller.signal, (low, high) => {
    first = low;
    last = high;
    visible = years.slice(first, last + 1);
    maximum = Math.max(...visible.map(([, count]) => count));
    minWidth = visible.length * Math.max(25, String(maximum).length * 7 + 4);
    container.style.setProperty("--citation-width", `${minWidth}px`);
    controls.replaceChildren(...buttons.slice(first, last + 1));
    if (selected !== null && (selected < first || selected > last)) select(null);
    highlighted = selected;
    drawnWidth = undefined;
    draw();
  });
  const observer = new ResizeObserver(draw);
  observer.observe(container);
  controller.signal.addEventListener("abort", () => observer.disconnect());
}
