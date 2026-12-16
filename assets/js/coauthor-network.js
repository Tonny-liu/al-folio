// Hide these nodes and their edges only in the network, preserving publication bylines.
const excluded = new Set([
  "jun chu",
  "sang kwon lee",
  "yatong qian",
  "wei chen",
  "quang quan nguyen",
  "xingxiang chen",
  "xianan qin",
  "hao fan",
  "hongyu wang",
  "jia-qi dong",
  "jiaqi dong",
]);
const clamp = (n, low, high) => Math.max(low, Math.min(n, high));

function initials(name) {
  const parts = name.split(/\s+/);
  const surname = parts.pop();
  return [parts.map((word) => word[0] + ".").join(""), surname].join(" ").trim();
}

function nodeColor(count, min, max) {
  const t = max === min ? 1 : Math.log(count / min) / Math.log(max / min);
  const colors = ["var(--pub-node-low)", "var(--pub-node-mid)", "var(--pub-node-high)"];
  const i = t < 0.5 ? 0 : 1;
  return `color-mix(in srgb, ${colors[i + 1]} ${(2 * t - i) * 100}%, ${colors[i]})`;
}

// Keep the familiar layout stable between builds. Fill free space near the
// strongest connections for any authors without a saved position.
function placeNewNode(node, placed, width, height) {
  let x = width / 2,
    y = height / 2,
    total = 1;
  for (const other of placed) {
    const weight = node.links.get(other) || 0;
    x += other.x * weight;
    y += other.y * weight;
    total += weight;
  }
  let best = Infinity;
  for (let cx = 27; cx < width - 18; cx += 14) {
    for (let cy = 27; cy < height - 23; cy += 13) {
      const distance = Math.hypot(cx - x / total, cy - y / total);
      let penalty = 0;
      for (const other of placed) {
        const dx = Math.abs(other.x - cx),
          dy = Math.abs(other.y - cy);
        const clearance = Math.max(dx - (node.labelWidth + other.labelWidth) / 2, dy - 40);
        penalty += Math.max(0, 7 - clearance) ** 2;
      }
      if (distance + penalty < best) {
        best = distance + penalty;
        node.x = cx;
        node.y = cy;
      }
    }
  }
  node.above = node.y < y / total;
}

// Prefer a straight edge. Bend it slightly if it would pass through a third node.
function edgePath(a, b, nodes, radius) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (!length) return "";
  let bend = 0,
    best = Infinity;
  for (const f of [0, 0.065, -0.065, 0.13, -0.13, 0.19, -0.19]) {
    let score = Math.abs(f) * 14;
    for (const p of nodes) {
      if (p === a || p === b) continue;
      const x = p.x - a.x,
        y = p.y - a.y;
      const t = (x * dx + y * dy) / (length * length);
      if (t <= 0 || t >= 1) continue;
      const separation = Math.abs((dx * y - dy * x) / length - 2 * t * (1 - t) * f * length);
      score += Math.max(0, radius + 3 - separation) ** 2;
    }
    if (score < best) {
      best = score;
      bend = f;
    }
    if (score === 0) break;
  }
  return `M${a.x} ${a.y} Q${(a.x + b.x) / 2 - dy * bend} ${(a.y + b.y) / 2 + dx * bend} ${b.x} ${b.y}`;
}

export function renderCoauthors(container, { counts, edges, layout = {}, onFilter }) {
  const nodes = Object.entries(counts)
    .filter(([name, count]) => count > 1 && !excluded.has(name.toLowerCase()))
    .map(([name, count]) => ({ name, count, links: new Map(), button: document.createElement("button") }));
  if (!nodes.length) {
    container.closest(".pub-stat-block").hidden = true;
    return () => {};
  }

  const viewport = document.createElement("div");
  viewport.className = "coauthor-viewport";
  const map = document.createElement("div");
  map.className = "coauthor-map";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  map.append(svg);
  viewport.append(map);
  container.replaceChildren(viewport);
  const byName = new Map(nodes.map((n) => [n.name, n]));
  const links = [];
  for (const [source, target, weight] of edges) {
    const a = byName.get(source),
      b = byName.get(target);
    if (!a || !b) continue;
    a.links.set(b, weight);
    b.links.set(a, weight);
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.style.setProperty("--strength", Math.min(0.9, 0.36 + weight * 0.079));
    path.classList.toggle("frequent", weight >= 3);
    svg.append(path);
    links.push({ a, b, path });
  }

  // A single click can pin a highlight without filtering. Once the first
  // author is locked, subsequent clicks only change the second author.
  let pinned = null;
  let primary = null;
  let partner = null;
  let hovered = null;
  const tooltip = document.createElement("div");
  const tooltipNames = document.createElement("span");
  const tooltipCount = document.createElement("strong");
  tooltip.className = "coauthor-tooltip";
  tooltip.setAttribute("aria-hidden", "true");
  tooltip.hidden = true;
  tooltip.append(tooltipNames, tooltipCount);
  container.append(tooltip);

  function describe(node) {
    const other = node === primary ? partner : primary;
    const count = other ? node.links.get(other) || 0 : node.count;
    const papers = `${count} ${other ? "shared" : "co-authored"} ${count === 1 ? "paper" : "papers"}`;
    const label = other ? `${node.name}, ${papers} with ${other.name}` : `${node.name}, ${papers}, ${node.links.size} connections`;
    return { other, papers, label };
  }

  function showTooltip(node) {
    tooltip.hidden = !node;
    if (!node) return;
    const { other, papers } = describe(node);
    const pair = other ? [primary, node === primary ? partner : node] : [node];
    tooltipNames.textContent = pair.map((n) => n.name).join(" & ");
    tooltipCount.textContent = papers;
  }

  function highlight(node) {
    hovered = node;
    const main = primary || node || pinned;
    const peer = primary?.links.has(node) ? node : partner;
    map.classList.toggle("inspecting", !!main);
    for (const n of nodes) {
      n.button.classList.toggle("coauthor-faded", !!main && n !== main && !main.links.has(n));
      n.button.classList.toggle("coauthor-picked", n === main || n === peer);
    }
    for (const { a, b, path } of links) {
      const connected = (a === main || b === main) && (!peer || a === peer || b === peer);
      path.classList.toggle("connected", connected);
      path.classList.toggle("coauthor-pair", connected && !!peer);
    }
    // Hover temporarily previews a different author. On leave, restore the pinned author or pair.
    showTooltip(node || primary || pinned);
  }

  function syncSelection() {
    for (const n of nodes) {
      n.button.setAttribute("aria-pressed", String(n === pinned || n === primary || n === partner));
      n.button.setAttribute("aria-label", describe(n).label);
    }
    highlight(hovered);
  }

  function filter(first, second = null) {
    pinned = null;
    primary = first;
    partner = second;
    syncSelection();
    onFilter([primary, partner].filter(Boolean).map((node) => node.name));
  }

  function togglePrimary(node) {
    filter(primary === node ? null : node);
  }

  function clickNode(node) {
    if (!primary) {
      pinned = pinned === node ? null : node;
      syncSelection();
    } else if (node === primary || node === partner) {
      if (partner) filter(primary);
    } else if (primary.links.has(node)) {
      filter(primary, node);
    }
  }

  const frequencies = nodes.map((n) => n.count);
  const min = Math.min(...frequencies),
    max = Math.max(...frequencies);
  nodes.forEach((node, i) => {
    const { button, name, count } = node;
    button.className = "coauthor-node";
    button.type = "button";
    button.style.setProperty("--tone", nodeColor(count, min, max));
    button.setAttribute("aria-keyshortcuts", "Shift+Enter");
    const label = document.createElement("span");
    label.textContent = initials(name);
    button.append(label);
    map.append(button);
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch" && !drag) highlight(node);
    });
    button.addEventListener("pointerleave", () => highlight(null));
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) highlight(node);
    });
    button.addEventListener("blur", () => {
      if (hovered === node) highlight(null);
    });
    button.addEventListener("click", (event) => {
      if (event.detail < 2) clickNode(node);
    });
    button.addEventListener("dblclick", () => togglePrimary(node));
    button.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.shiftKey) {
        event.preventDefault();
        return togglePrimary(node);
      }
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      nodes[(i + step + nodes.length) % nodes.length].button.focus();
    });
  });
  syncSelection();

  let width, height, radius;
  function drawNode(node) {
    const { button, x, y, labelWidth } = node;
    button.style.left = x + "px";
    button.style.top = y + "px";
    button.style.setProperty("--dx", clamp(x, labelWidth / 2, width - labelWidth / 2) - x + "px");
    button.style.setProperty("--dy", (node.above ? -1 : 1) * (radius + 10) + "px");
  }
  function drawEdges() {
    for (const { a, b, path } of links) path.setAttribute("d", edgePath(a, b, nodes, radius));
  }
  function draw() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!width || !height) return;
    radius = clamp(width * 0.02, 6, 8.5);
    map.style.setProperty("--diameter", 2 * radius + "px");
    map.style.setProperty("--target", Math.min(42, width * 0.114) + "px");
    const placed = [],
      pending = [];
    for (const node of nodes) {
      node.labelWidth = node.button.firstElementChild.offsetWidth + 4;
      const hint = node.position || layout[node.name];
      if (!hint) {
        pending.push(node);
        continue;
      }
      node.x = (hint[0] * width) / 430;
      node.y = (hint[1] * height) / 340;
      node.above = hint[2] === "above";
      placed.push(node);
    }
    pending.sort((a, b) => b.links.size - a.links.size || a.name.localeCompare(b.name));
    for (const node of pending) {
      placeNewNode(node, placed, width, height);
      placed.push(node);
    }
    nodes.forEach(drawNode);
    drawEdges();
  }

  // Keep the entire scene together while zooming and panning. A node drag
  // changes only that node's position, not the current publication filter.
  const defaultScale = 0.8;
  const zoom = document.getElementById("coauthor-zoom");
  const slider = zoom.querySelector("input");
  const readout = zoom.querySelector("output");
  let scale = defaultScale,
    left = 0,
    top = 0,
    drag = null;
  function transform() {
    // Measure panning from the centre. Below 100% the whole map stays centred.
    const overflow = Math.max(0, scale - 1) / 2;
    left = clamp(left, -width * overflow, width * overflow);
    top = clamp(top, -height * overflow, height * overflow);
    map.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
    // Keep names at their original size if there is enough space between nodes.
    const labelLimit = Math.min(1 / defaultScale, width / 275);
    map.style.setProperty("--label-scale", clamp(1 / scale, 1, labelLimit));
  }
  function setZoom(next) {
    left *= next / scale;
    top *= next / scale;
    scale = next;
    container.classList.toggle("zoomed-in", scale > 1);
    transform();
    const percent = scale * 100;
    slider.value = percent;
    readout.value = `${Math.round(percent)}%`;
    slider.setAttribute("aria-valuetext", readout.value);
    zoom.style.setProperty("--end", `${((percent - slider.min) / (slider.max - slider.min)) * 100}%`);
  }
  function reset() {
    setZoom(defaultScale);
    hovered = null;
    filter(null);
  }
  slider.addEventListener("input", () => setZoom(slider.valueAsNumber / 100));
  slider.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setZoom(defaultScale);
  });
  container.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const button = event.target.closest("button");
    const node = nodes.find((n) => n.button === button);
    if (!node && scale <= 1) return;
    drag = { node, x: event.clientX, y: event.clientY, left, top, startX: node?.x, startY: node?.y };
    (button || container).setPointerCapture(event.pointerId);
  });
  container.addEventListener("pointermove", (event) => {
    if (!drag || !event.isPrimary) return;
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) highlight(null);
    drag.moved = true;
    const node = drag.node;
    if (!node) {
      left = drag.left + dx;
      top = drag.top + dy;
      transform();
      return;
    }
    node.x = clamp(drag.startX + dx / scale, radius + 3, width - radius - 3);
    node.y = clamp(drag.startY + dy / scale, 28, height - 28);
    node.position = [(node.x * 430) / width, (node.y * 340) / height, node.above ? "above" : "below"];
    drawNode(node);
    drawEdges();
  });
  container.addEventListener("lostpointercapture", () => {
    if (drag?.moved) {
      const cancel = (event) => event.stopPropagation();
      container.addEventListener("click", cancel, { capture: true, once: true });
      setTimeout(() => container.removeEventListener("click", cancel, true), 0);
    }
    drag = null;
  });
  container.addEventListener("click", (event) => {
    if (!event.target.closest("button") && pinned) {
      pinned = null;
      syncSelection();
    }
  });
  container.addEventListener("dblclick", (event) => {
    if (!event.target.closest("button")) reset();
  });
  container.addEventListener("keydown", (event) => {
    if (event.key === "Escape") reset();
  });

  new ResizeObserver(() => {
    draw();
    transform();
  }).observe(viewport);
  draw();
  setZoom(defaultScale);
  zoom.hidden = false;
  return () => filter(null);
}
