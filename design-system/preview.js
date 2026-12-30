const previewForm = document.querySelector("#preview-form");
const previewStatus = document.querySelector("#preview-status");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");

previewForm.addEventListener("input", () => {
  previewStatus.textContent = "";
});

previewForm.addEventListener("submit", (event) => {
  event.preventDefault();
  previewStatus.textContent = "Confirmation preview. Your sample details stayed on this page.";
});

const mobileMenu = document.querySelector(".mobile-menu");

mobileMenu.addEventListener("click", (event) => {
  if (event.target.closest("nav a")) mobileMenu.open = false;
});

mobileMenu.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector("summary").focus();
  }
});

const heroVideo = document.querySelector("#hero-video");
const heroToggle = document.querySelector("#hero-toggle");
const heroToggleText = document.querySelector("#hero-toggle-text");
const heroIcon = heroToggle.querySelector(".film-icon");
const heroStatus = document.querySelector("#hero-status");
let userChoseVideo = false;

function updateVideoControl() {
  heroToggleText.textContent = heroVideo.paused ? "Play video" : "Pause video";
  heroIcon.textContent = heroVideo.paused ? "▶" : "Ⅱ";
}

async function playVideo(requestedByUser = false) {
  heroStatus.textContent = "";
  if (!heroVideo.hasAttribute("src")) heroVideo.src = heroVideo.dataset.src;
  try {
    await heroVideo.play();
  } catch {
    if (requestedByUser && heroVideo.error) heroStatus.textContent = "The sample video couldn’t play. The garage image is still available.";
    updateVideoControl();
  }
}

heroToggle.hidden = false;
heroToggle.addEventListener("click", () => {
  userChoseVideo = true;
  if (heroVideo.paused) playVideo(true);
  else heroVideo.pause();
});

heroVideo.addEventListener("playing", () => {
  heroVideo.classList.add("is-playing");
  updateVideoControl();
});
heroVideo.addEventListener("pause", updateVideoControl);
heroVideo.addEventListener("error", () => {
  heroVideo.classList.remove("is-playing");
  updateVideoControl();
});

motionPreference.addEventListener("change", ({ matches }) => {
  if (matches) {
    heroVideo.pause();
    heroVideo.classList.remove("is-playing");
  }
});

window.addEventListener("load", () => {
  if (!userChoseVideo && !motionPreference.matches && !navigator.connection?.saveData) playVideo();
}, { once: true });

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
