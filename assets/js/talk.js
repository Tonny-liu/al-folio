(() => {
  const media = document.querySelector(".talk-media");
  const player = media.querySelector(".talk-player");
  const youtube = media.querySelector(".talk-youtube");
  const chapters = media.querySelectorAll(".talk-chapters a");
  const videoId = new URL(youtube.href).searchParams.get("v");

  // Keep the PDF and timestamped YouTube links usable without JavaScript or on a modified click.
  function plainClick(event) {
    return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }

  media.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-start]");
    if (!link || !plainClick(event)) return;
    event.preventDefault();

    const start = link.dataset.start;
    const frame = document.createElement("iframe");
    frame.title = document.querySelector(".talk h1").textContent;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?start=${start}&end=${media.dataset.end}&autoplay=1&playsinline=1`;
    player.replaceChildren(frame);
    youtube.href = link.href;
    for (const chapter of chapters) {
      if (chapter.dataset.start === start) chapter.setAttribute("aria-current", "true");
      else chapter.removeAttribute("aria-current");
    }

    // On narrow screens the chapter list sits below the player.
    const bounds = player.getBoundingClientRect();
    if (bounds.top < 60 || bounds.bottom > window.innerHeight) player.scrollIntoView({ block: "center" });
    if (!link.isConnected) frame.focus({ preventScroll: true });
  });

  const viewer = document.querySelector(".talk-viewer");
  if (!viewer.showModal) return;
  const image = viewer.querySelector("img");
  const titles = JSON.parse(viewer.dataset.titles);
  const previous = viewer.querySelector(".talk-prev");
  const next = viewer.querySelector(".talk-next");
  let slide = 1;

  function showSlide(number) {
    slide = Math.min(titles.length, Math.max(1, number));
    image.src = `${viewer.dataset.deck}/slide-${String(slide).padStart(2, "0")}.webp`;
    image.alt = titles[slide - 1];
    viewer.querySelector(".talk-slide-title").textContent = image.alt;
    viewer.querySelector("output").textContent = `${slide} / ${titles.length}`;
    // Disabling a focused control would send the next keystroke outside the dialog.
    const focused = document.activeElement;
    previous.disabled = slide === 1;
    next.disabled = slide === titles.length;
    if (focused === next && next.disabled) previous.focus();
    if (focused === previous && previous.disabled) next.focus();
  }

  document.querySelectorAll(".talk [data-slide]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (!plainClick(event)) return;
      event.preventDefault();
      showSlide(Number(link.dataset.slide));
      viewer.showModal();
    });
  });
  viewer.querySelector(".talk-close").addEventListener("click", () => viewer.close());
  previous.addEventListener("click", () => showSlide(slide - 1));
  next.addEventListener("click", () => showSlide(slide + 1));
  viewer.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = { ArrowLeft: slide - 1, ArrowRight: slide + 1, Home: 1, End: titles.length }[event.key];
    if (typeof target !== "number") return;
    event.preventDefault();
    showSlide(target);
  });

  let touch;
  image.addEventListener("touchstart", (event) => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  });
  image.addEventListener("touchend", (event) => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) showSlide(slide + (dx < 0 ? 1 : -1));
    touch = null;
  });
})();
