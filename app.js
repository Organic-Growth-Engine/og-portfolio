import { initSignupForm } from "./media-leads.js";

/**
 * STUDIOFORM® — Landing Page Scripts
 */

document.addEventListener("DOMContentLoaded", () => {
  initHeroVideo();
  initServicePreviews();
  initCustomCursor();
  initLiveClock();
  initSignupForm();
});

/* --- Hero Video: plays only on screen, still image for reduced motion --- */
function initHeroVideo() {
  const video = document.getElementById("hero-video");
  if (!video) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true;

  function update() {
    if (reducedMotion.matches) {
      video.autoplay = false;
      video.pause();
      video.load(); // back to the poster image
    } else if (visible) {
      video.play().catch(() => {}); // blocked autoplay leaves the poster showing
    } else {
      video.pause();
    }
  }

  reducedMotion.addEventListener("change", update);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!reducedMotion.matches) update();
  }).observe(video);
  update();
}

/* --- Services: live preview list ---
   Wide screens: one shared frame shows the active service. It moves on by
   itself until the visitor hovers or tabs to a service, then loops that one.
   Small screens: every service has its own clip, which plays while in view. */
function initServicePreviews() {
  const list = document.getElementById("services-list");
  if (!list) return;

  const items = [...list.querySelectorAll(".service")];
  const videos = items.map((item) => item.querySelector("video"));
  const wide = window.matchMedia("(min-width: 901px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const inView = new Set();
  let active = 0;
  let engaged = false;

  function update() {
    videos.forEach((video, index) => {
      const show = wide.matches ? index === active && inView.size > 0 : inView.has(index);
      if (show && !reducedMotion.matches) {
        video.play().catch(() => {}); // blocked autoplay leaves the poster showing
      } else {
        video.pause();
      }
    });
  }

  function activate(index) {
    if (index === active) return;
    items[active].classList.remove("is-active");
    active = index;
    items[active].classList.add("is-active");
    videos[active].currentTime = 0;
    update();
  }

  items.forEach((item, index) => {
    const engage = () => {
      engaged = true;
      activate(index);
    };
    item.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") engage();
    });
    item.addEventListener("focusin", engage);

    videos[index].addEventListener("ended", () => {
      if (wide.matches && !engaged) {
        activate((index + 1) % items.length);
      } else {
        videos[index].currentTime = 0;
        update();
      }
    });
  });

  const release = () => {
    engaged = list.matches(":hover") || list.contains(document.activeElement);
  };
  list.addEventListener("pointerleave", release);
  list.addEventListener("focusout", () => requestAnimationFrame(release));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const index = videos.indexOf(entry.target);
        if (entry.isIntersecting) inView.add(index);
        else inView.delete(index);
      });
      update();
    },
    { threshold: 0.35 },
  );
  videos.forEach((video) => observer.observe(video));

  wide.addEventListener("change", update);
  reducedMotion.addEventListener("change", update);
}

/* --- Custom Magnetic Cursor --- */
function initCustomCursor() {
  if (!window.matchMedia("(pointer: fine)").matches) return;

  const dot = document.getElementById("cursor-dot");
  const circle = document.getElementById("cursor-circle");

  if (!dot || !circle) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let circleX = mouseX;
  let circleY = mouseY;
  let frameId = null;

  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
    if (frameId === null && !document.hidden) {
      frameId = requestAnimationFrame(renderCursor);
    }
  });

  function renderCursor() {
    circleX += (mouseX - circleX) * 0.18;
    circleY += (mouseY - circleY) * 0.18;
    circle.style.transform = `translate(${circleX}px, ${circleY}px)`;
    if (Math.abs(mouseX - circleX) + Math.abs(mouseY - circleY) > 0.2) {
      frameId = requestAnimationFrame(renderCursor);
    } else {
      circleX = mouseX;
      circleY = mouseY;
      circle.style.transform = `translate(${circleX}px, ${circleY}px)`;
      frameId = null;
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  });

  // Hover states on links
  const links = document.querySelectorAll("a");
  links.forEach((link) => {
    link.addEventListener("mouseenter", () =>
      document.body.classList.add("cursor-hover"),
    );
    link.addEventListener("mouseleave", () =>
      document.body.classList.remove("cursor-hover"),
    );
  });
}

/* --- Live Clock (Brand Section) --- */
function initLiveClock() {
  const el = document.getElementById("brand-live-time");
  if (!el) return;

  function tick() {
    const now = new Date();
    const h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, "0");
    const s = String(now.getSeconds()).padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = String(h % 12 || 12).padStart(2, "0");
    el.textContent = `${h12}:${m}:${s} ${ampm}`;
  }

  tick();
  setInterval(tick, 1000);
}

