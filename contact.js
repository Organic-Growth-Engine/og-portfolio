/* Contact section: light, self-sizing blanks and the brief form. */

const section = document.querySelector(".seat");
if (section) {
  initLight(section);
  initBrief(section);
}

/* The light comes on once, when the section is mostly on screen. */
function initLight(seat) {
  seat.classList.add("is-waiting");
  const observer = new IntersectionObserver(
    ([entry]) => {
      // Tall phone layouts never fit fully, so also accept "fills the screen".
      const filled = entry.intersectionRect.height / window.innerHeight;
      if (entry.intersectionRatio < 0.55 && filled < 0.55) return;
      turnOn();
    },
    { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.55, 0.6, 0.7] },
  );

  function turnOn() {
    observer.disconnect();
    seat.classList.replace("is-waiting", "is-lit");
  }

  observer.observe(seat);
  seat.addEventListener("focusin", turnOn, { once: true });
}

function initBrief(seat) {
  const form = seat.querySelector("[data-seat-form]");
  const title = seat.querySelector("[data-seat-title]");
  const status = seat.querySelector("[data-seat-status]");
  const fields = [...form.querySelectorAll(".blank input, .blank select")];

  const messages = {
    name: "Add your name so we know who's in the seat.",
    brand: "Add your brand or company name.",
    email: "Add a valid email address so we can reply.",
  };

  let pending = false;

  const fit = (field) => {
    const blank = field.parentElement;
    blank.dataset.text = field.value || field.placeholder || "";
    // Long emails and brand names shrink a little instead of being cut off.
    blank.style.fontSize = "";
    const overflow = field.scrollWidth / field.clientWidth;
    if (overflow > 1) blank.style.fontSize = `${Math.max(0.55, 0.98 / overflow)}em`;
  };

  const showStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  };

  fields.forEach((field) => {
    fit(field);
    field.addEventListener("input", () => {
      fit(field);
      field.removeAttribute("aria-invalid");
      showStatus("");
    });
  });

  window.addEventListener("resize", () => fields.forEach(fit));
  document.fonts?.ready.then(() => fields.forEach(fit));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending) return;
    fields.forEach((field) => {
      if (field.tagName === "INPUT") field.value = field.value.trim();
      fit(field);
      field.removeAttribute("aria-invalid");
      if (!field.checkValidity()) field.setAttribute("aria-invalid", "true");
    });

    const invalid = fields.find((field) => !field.checkValidity());
    if (invalid) {
      showStatus(messages[invalid.name], true);
      invalid.focus();
      return;
    }

    const brief = Object.fromEntries(new FormData(form));
    const button = form.querySelector("button");
    // The main website proxies /portfolio/* to this separate Vercel project.
    const prefix = /^\/portfolio(?:\/|$)/.test(window.location.pathname) ? "/portfolio" : "";
    pending = true;
    button.disabled = true;
    showStatus("Sending your brief.");
    try {
      const response = await fetch(`${prefix}/api/briefs`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(brief),
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error("Brief failed");
      seat.classList.add("is-sent");
      title.textContent = `This seat is yours, ${brief.name}.`;
      showStatus(`We have your brief and will reply to ${brief.email}.`);
      title.focus({ preventScroll: true });
    } catch {
      showStatus("Your brief didn't send. Please try again, or book a call instead.", true);
    } finally {
      pending = false;
      button.disabled = false;
    }
  });
}
