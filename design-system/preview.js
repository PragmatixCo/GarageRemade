const previewForm = document.querySelector("#preview-form");
const previewStatus = document.querySelector("#preview-status");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");

previewForm?.addEventListener("input", () => {
  previewStatus.textContent = "";
});

previewForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  previewStatus.textContent = "Confirmation preview. Your sample details stayed on this page.";
});

const mobileMenu = document.querySelector(".mobile-menu");

mobileMenu?.addEventListener("click", (event) => {
  if (event.target.closest("nav a")) mobileMenu.open = false;
});

mobileMenu?.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !mobileMenu.contains(event.relatedTarget)) mobileMenu.open = false;
});

mobileMenu?.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector("summary").focus();
  }
});

function setupHeroVideo() {
  const heroVideo = document.querySelector("#hero-video");
  const heroToggle = document.querySelector("#hero-toggle");
  const heroToggleText = document.querySelector("#hero-toggle-text");
  if (!heroVideo || !heroToggle) return;
  const heroIcon = heroToggle.querySelector(".film-icon");
  const heroStatus = document.querySelector("#hero-status");
  let playbackIntent = "auto";
  let pageLoaded = document.readyState === "complete";
  let heroVisible = !("IntersectionObserver" in window);

  function updateVideoControl() {
    heroToggleText.textContent = heroVideo.paused ? "Play video" : "Pause video";
    heroIcon.textContent = heroVideo.paused ? "▶" : "Ⅱ";
  }

  async function playVideo(requestedByUser = false) {
    heroStatus.textContent = "";
    heroVideo.muted = true;
    if (!heroVideo.hasAttribute("src")) heroVideo.src = heroVideo.dataset.src;
    else if (requestedByUser && heroVideo.error) heroVideo.load();
    try {
      await heroVideo.play();
    } catch {
      if (requestedByUser && heroVideo.error) heroStatus.textContent = "The sample video couldn’t play. The garage image is still available.";
      updateVideoControl();
    }
  }

  function syncVideo() {
    const canAutoplay = playbackIntent === "auto" && pageLoaded && !motionPreference.matches && !navigator.connection?.saveData;
    const shouldPlay = heroVisible && !document.hidden && (playbackIntent === "play" || canAutoplay);
    if (shouldPlay && heroVideo.paused && !heroVideo.error) playVideo();
    if (!shouldPlay && !heroVideo.paused) heroVideo.pause();
  }

  heroToggle.hidden = false;
  heroToggle.addEventListener("click", () => {
    if (heroVideo.paused) {
      playbackIntent = "play";
      playVideo(true);
    } else {
      playbackIntent = "pause";
      heroVideo.pause();
    }
  });

  heroVideo.addEventListener("playing", () => {
    heroVideo.classList.add("is-playing");
  });
  heroVideo.addEventListener("play", updateVideoControl);
  heroVideo.addEventListener("pause", updateVideoControl);
  heroVideo.addEventListener("error", () => {
    heroVideo.classList.remove("is-playing");
    updateVideoControl();
  });

  motionPreference.addEventListener("change", ({ matches }) => {
    if (matches) {
      playbackIntent = "pause";
      heroVideo.pause();
      heroVideo.classList.remove("is-playing");
    }
  });

  function afterLoad() {
    pageLoaded = true;
    requestAnimationFrame(syncVideo);
  }

  if (pageLoaded) afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });

  document.addEventListener("visibilitychange", syncVideo);

  if ("IntersectionObserver" in window) {
    const heroObserver = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting && entry.intersectionRatio >= 0.08;
      syncVideo();
    }, { threshold: 0.08, rootMargin: `-${document.querySelector(".site-header")?.offsetHeight ?? 0}px 0px 0px` });
    heroObserver.observe(heroVideo.closest(".hero"));
  }
}

setupHeroVideo();

if ("IntersectionObserver" in window && !motionPreference.matches) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealed");
        revealObserver.unobserve(entry.target);
      }
    }
  }, { threshold: 0.15 });

  document.querySelectorAll("[data-reveal]").forEach((element) => revealObserver.observe(element));
}
