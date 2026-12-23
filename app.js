import { initSignupForm } from "./media-leads.js";

/**
 * STUDIOFORM® — Landing Page Scripts
 */

document.addEventListener("DOMContentLoaded", () => {
  initHeroVideo();
  initHeroWall();
  initServicePreviews();
  initReasons();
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
      video.load(); // back to the still image
    } else if (visible) {
      video.play().catch(() => {}); // blocked autoplay leaves the still image showing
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

/* --- Hero wall ---
   Opening: the screens switch on one by one while the camera (CSS hero-pull)
   eases back. The wall then dims, one screen at a time lights
   up, and now and then a wave of light crosses it.
   Each screen is [left, top, width, height] in % of the video frame. These
   match the layout baked into hero-wall.mp4 and hero-wall-phone.mp4. */
const HERO_SCREENS = {
  wide: [
    [0, 0, 28.542, 32.778], [28.958, 0, 13.125, 32.778], [42.5, 0, 28.542, 32.778], [71.458, 0, 28.542, 32.778],
    [0, 33.519, 13.438, 32.963], [13.854, 33.519, 29.063, 32.963], [43.333, 33.519, 13.333, 32.963],
    [57.083, 33.519, 29.063, 32.963], [86.562, 33.519, 13.438, 32.963],
    [0, 67.222, 28.542, 32.778], [28.958, 67.222, 28.542, 32.778], [57.917, 67.222, 13.125, 32.778],
    [71.458, 67.222, 28.542, 32.778],
  ],
  phone: [
    [0, 0, 100, 24.688], [0, 25.156, 49.444, 24.531], [50.556, 25.156, 49.444, 24.531],
    [0, 50.313, 100, 24.531], [0, 75.312, 49.444, 24.688], [50.556, 75.312, 49.444, 24.688],
  ],
};
// Only screens away from the name light up, so the text stays readable.
const HERO_LIT_ORDER = { wide: [3, 9, 1, 12, 4, 2, 11, 0, 8], phone: [0, 5, 4] };

function initHeroWall() {
  const wall = document.getElementById("hero-wall");
  if (!wall) return;

  const phone = window.matchMedia("(max-width: 768px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let shades = [];
  let order = [];
  let step = 0;

  // Every screen starts dark and comes on in a scattered order.
  function switchOn() {
    const count = shades.length;
    shades.forEach((shade, index) => {
      shade.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 800,
        delay: 150 + (((index * 5) % count) / count) * 1700,
        easing: "ease-out",
        fill: "backwards",
      });
    });
  }

  function wave() {
    shades.forEach((shade) => {
      const along = (shade.offsetLeft + shade.offsetTop) / (wall.offsetWidth + wall.offsetHeight);
      shade.animate([{}, { opacity: 0.38 }, {}], {
        duration: 1700,
        delay: along * 1500,
        easing: "ease-in-out",
      });
    });
  }

  function build() {
    shades.forEach((shade) => shade.remove());
    const layout = phone.matches ? "phone" : "wide";
    order = HERO_LIT_ORDER[layout];
    step = 0;
    shades = HERO_SCREENS[layout].map(([left, top, width, height]) => {
      const shade = document.createElement("span");
      shade.className = "hero-screen-shade";
      shade.style.cssText = `left:${left}%;top:${top}%;width:${width}%;height:${height}%`;
      wall.append(shade);
      return shade;
    });
  }

  function lightNext() {
    if (document.hidden || reducedMotion.matches) return;
    if (step % 4 === 3) wave();
    // Narrow windows crop the wall, so skip screens that are mostly out of view.
    const inView = order.filter((index) => {
      const { left, right, width } = shades[index].getBoundingClientRect();
      return Math.min(right, window.innerWidth) - Math.max(left, 0) > width * 0.6;
    });
    const lit = inView[step % inView.length];
    shades.forEach((shade, index) => shade.classList.toggle("is-lit", index === lit));
    step += 1;
  }

  build();
  if (!reducedMotion.matches) switchOn();
  phone.addEventListener("change", build);
  setTimeout(() => wall.classList.add("is-dim"), reducedMotion.matches ? 0 : 3300);
  setTimeout(() => {
    lightNext();
    setInterval(lightNext, 4500);
  }, 5200);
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

/* --- Why choose us: rows open on hover or focus, and on tap for phones --- */
function initReasons() {
  const rows = [...document.querySelectorAll("#reasons-list .reason")];
  const wide = window.matchMedia("(min-width: 769px)");

  function open(target) {
    rows.forEach((row) => {
      const active = row === target;
      row.classList.toggle("is-active", active);
      row.firstElementChild.setAttribute("aria-expanded", String(active));
    });
  }

  rows.forEach((row) => {
    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && wide.matches) open(row);
    });
    row.addEventListener("focusin", () => {
      if (wide.matches) open(row);
    });
    row.addEventListener("click", () => {
      const close = !wide.matches && row.classList.contains("is-active");
      open(close ? null : row);
    });
  });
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

