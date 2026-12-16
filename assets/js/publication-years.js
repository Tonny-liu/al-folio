// The first stop means all years. The remaining stops follow the bibliography order.
export function initializeYearRuler(groups, refresh) {
  const rail = document.querySelector(".years-container");
  const all = rail.querySelector(".year-all");
  const marker = rail.querySelector(".year-marker");
  const stops = [all, ...groups.map(({ link }) => link)];
  const enabled = (stop) => !stop.hasAttribute("aria-disabled");
  let current = all;
  let drag;
  let skipClick = false;
  let touch = false;
  let lastClick;
  let hideTimer;
  let scrollFrame;
  let navigationTimer;

  all.hidden = false;
  rail.style.setProperty("--year-rows", stops.length);
  rail.classList.add("year-ruler");

  function pointTo(stop) {
    current.removeAttribute("aria-current");
    current = stop;
    current.setAttribute("aria-current", "true");
    marker.dataset.year = current.dataset.year;
    marker.dataset.count = current.dataset.count;
    marker.style.setProperty("--year-index", stops.indexOf(current));
  }

  // Reading moves only the marker. It must not change the URL or filter the list.
  function followPage() {
    scrollFrame = null;
    if (drag || navigationTimer || window.history.state?.onlyYear) return;
    // Read near the top of the viewport, then lower the threshold gradually
    // so short sections at the end can each become current before scrolling stops.
    const height = window.innerHeight;
    const remaining = Math.max(0, document.documentElement.scrollHeight - height - window.scrollY);
    const line = window.scrollY > 0 ? Math.max(Math.min(height / 4, 200), height - 2 * remaining) : 0;
    let stop = all;
    for (const { section, link } of groups) {
      if (section.classList.contains("unloaded")) continue;
      const bounds = section.getBoundingClientRect();
      if (!bounds.height) continue;
      if (bounds.top > line) break;
      stop = link;
    }
    if (stop !== current) pointTo(stop);
  }

  function scheduleFollow() {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(followPage);
  }

  // A smooth jump can pass several headings. Keep the requested year highlighted
  // until the animation settles, unless the reader takes over scrolling.
  function resumeFollowing() {
    window.clearTimeout(navigationTimer);
    navigationTimer = null;
  }

  function holdDestination() {
    window.clearTimeout(navigationTimer);
    navigationTimer = window.setTimeout(resumeFollowing, 120);
  }

  window.addEventListener(
    "scroll",
    () => {
      if (navigationTimer) holdDestination();
      else scheduleFollow();
    },
    { passive: true }
  );
  window.addEventListener("resize", scheduleFollow);
  window.addEventListener("wheel", resumeFollowing, { passive: true });
  window.addEventListener("touchstart", resumeFollowing, { passive: true });
  window.addEventListener("keydown", resumeFollowing, true);

  function update(target, total) {
    all.dataset.count = total;
    all.setAttribute("aria-label", `All years, ${total} ${total === 1 ? "publication" : "publications"}`);
    pointTo(target && enabled(target.link) ? target.link : all);
    // Topic, author and keyword changes can move headings without a scroll event.
    scheduleFollow();
  }

  function scrollToStop(stop, behavior = "auto") {
    const group = stop === all ? groups.find(({ section }) => !section.classList.contains("unloaded")) : groups[stops.indexOf(stop) - 1];
    if (!group) return;
    if (behavior === "auto") holdDestination();
    group.section.scrollIntoView({ block: "start", behavior });
  }

  function select(stop, filter = false) {
    const hash = stop === all ? "" : stop.getAttribute("href");
    const state = filter ? { onlyYear: stop.dataset.year } : null;
    // Keep ordinary anchor URLs shareable. Double-click upgrades the first click's
    // history entry without creating a second Back step for the same year.
    if (hash !== window.location.hash && (hash || window.location.hash.startsWith("#year-"))) {
      window.history.pushState(state, "", hash || window.location.pathname + window.location.search);
    } else if (filter || window.history.state?.onlyYear) {
      window.history.replaceState(state, "", window.location.href);
    }
    refresh();
    scrollToStop(current);
  }

  function toggleFilter(stop) {
    const wasFiltered = lastClick?.stop === stop ? lastClick.filtered : window.history.state?.onlyYear === stop.dataset.year;
    lastClick = null;
    select(stop, !wasFiltered);
  }

  function reveal() {
    window.clearTimeout(hideTimer);
    rail.classList.add("is-open");
  }

  function retract(delay = 80) {
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => rail.classList.remove("is-open"), delay);
  }

  rail.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") reveal();
  });
  rail.addEventListener("pointerleave", (event) => {
    if (!drag && event.pointerType !== "touch") retract();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!rail.contains(event.target) && rail.classList.contains("is-open")) retract(0);
  });

  const modified = (event) => event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
  rail.addEventListener("click", (event) => {
    const stop = event.target.closest(".year-stop");
    if (!stop || modified(event)) return;
    event.preventDefault();
    if ((skipClick && event.detail) || !enabled(stop)) return;
    if (touch && event.detail && stop !== all && lastClick?.stop === stop && event.timeStamp - lastClick.time < 350) {
      toggleFilter(stop);
      return;
    }
    if (!touch && event.detail > 1) return;
    // The first click also runs during a double-click. Remember the state before
    // navigating so a second double-click can remove an existing year filter.
    lastClick = { stop, time: event.timeStamp, filtered: window.history.state?.onlyYear === stop.dataset.year };
    select(stop);
  });
  rail.addEventListener("dblclick", (event) => {
    const stop = event.target.closest(".year-link");
    if (!stop || touch || skipClick || modified(event) || !enabled(stop)) return;
    event.preventDefault();
    toggleFilter(stop);
  });
  rail.addEventListener("keydown", (event) => {
    lastClick = null;
    if (event.key === "Enter" && event.shiftKey && event.target.matches(".year-link")) {
      event.preventDefault();
      if (!event.repeat) toggleFilter(event.target);
      return;
    }
    if (modified(event)) return;
    const available = stops.filter(enabled);
    const index = available.indexOf(event.target);
    const next = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: available.length - 1, Escape: 0 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (!available[next]) return;
    available[next].focus({ preventScroll: true });
    select(available[next]);
  });

  rail.addEventListener("pointerdown", (event) => {
    const stop = event.target.closest(".year-stop");
    if (!stop || !event.isPrimary || event.button !== 0 || modified(event)) return;
    // On touch, the first tap opens the labels. A drag can start immediately.
    touch = event.pointerType === "touch";
    skipClick = touch && !rail.classList.contains("is-open");
    if (skipClick) lastClick = null;
    reveal();
    drag = { id: event.pointerId, y: event.clientY, scrollY: window.scrollY, moved: false };
    stop.setPointerCapture(event.pointerId);
  });

  function move(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved) {
      if (Math.abs(event.clientY - drag.y) < 4) return;
      drag.moved = true;
      lastClick = null;
      rail.classList.add("is-dragging");
      if (window.history.state?.onlyYear) refresh(null);
    }
    const { top, height } = rail.getBoundingClientRect();
    const position = Math.max(0, Math.min(stops.length - 1, ((event.clientY - top) / height) * stops.length - 0.5));
    let index = Math.round(position);
    // Keep the marker on an available year when other filters rule out a stop.
    if (!enabled(stops[index])) {
      index = 0;
      stops.forEach((stop, i) => {
        if (enabled(stop) && Math.abs(i - position) < Math.abs(index - position)) index = i;
      });
    }
    // Follow the pointer immediately, but commit only the final anchor on release.
    if (stops[index] !== current) {
      pointTo(stops[index]);
      scrollToStop(current, "instant");
    }
    marker.style.setProperty("--year-index", Math.abs(position - index) > 0.5 ? index : position);
  }

  function finish(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const released = event.type === "pointerup";
    if (released) move(event);
    if (drag.moved) {
      skipClick = true;
      rail.classList.remove("is-dragging");
      if (released) select(current);
      else {
        refresh();
        window.scrollTo({ top: drag.scrollY, behavior: "instant" });
      }
    }
    drag = null;
    if (event.pointerType === "touch") retract(2600);
    else if (!rail.matches(":hover")) retract();
  }
  rail.addEventListener("pointermove", move);
  rail.addEventListener("pointerup", finish);
  rail.addEventListener("pointercancel", finish);
  rail.addEventListener("lostpointercapture", finish);
  return update;
}
