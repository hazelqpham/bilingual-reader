gsap.registerPlugin(ScrollTrigger);

const entrance = document.querySelector(".entrance");
const scene = entrance.querySelector(".scene");
const portal = scene.querySelector(".portal");
const ring = portal.querySelector(".ring");
const opening = scene.querySelector(".opening");
const fresco = opening.querySelector(".fresco");
const frescoAspect = fresco.getAttribute("width") / fresco.getAttribute("height");
const foreground = scene.querySelectorAll("h1, .child, .atmosphere");
const invitation = scene.querySelector(".invitation");
const media = gsap.matchMedia();

media.add({
  motion: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)"
}, context => {
  const reduced = context.conditions.reduced;
  const state = { scale: 1, settle: 0 };
  let width, height, baseRadius, startY, endScale;

  function measure() {
    width = scene.clientWidth;
    height = scene.clientHeight;
    startY = portal.offsetTop;
    baseRadius = portal.clientWidth * 241 / 610;
    // Frame 05 is 3.8 times the original ring. Extend it for wider or taller screens.
    endScale = Math.max(3.8, (Math.hypot(width, height) / 2 + 1) / baseRadius);
  }

  function renderPortal() {
    const radius = baseRadius * state.scale;
    const y = startY + (height / 2 - startY) * state.settle;
    const offset = y - startY;

    ring.style.transform = `translateY(${offset}px) scale(${state.scale})`;
    opening.style.clipPath = `circle(${radius}px at 50% ${y}px)`;

    // Match the square Figma crop up to Passage. Then interpolate toward
    // the full-screen cover crop, keeping the expanding opening filled.
    const passageHeight = baseRadius * 2 * 2.1;
    const coverHeight = Math.max(height, width / frescoAspect);
    const targetHeight = Math.min(radius * 2, passageHeight)
      + (coverHeight - passageHeight) * state.settle;
    const visibleWidth = Math.min(2 * radius, width);
    const visibleHeight = Math.min(2 * radius, 2 * Math.max(y, height - y));
    const imageHeight = Math.max(targetHeight, visibleHeight, visibleWidth / frescoAspect);
    fresco.style.height = imageHeight + .02 + "px";
    fresco.style.top = y + "px";
  }

  measure();
  const timeline = gsap.timeline({
    defaults: { duration: 1.3, ease: "sine.inOut" },
    onUpdate: reduced ? undefined : renderPortal,
    scrollTrigger: {
      trigger: entrance,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      invalidateOnRefresh: true,
      onRefreshInit: measure,
      onRefresh: reduced ? undefined : renderPortal
    }
  });

  // Both Figma transitions have equal duration, so Passage occurs at 50%.
  timeline.to(foreground, { opacity: 0 }, 0)
    .to(ring, { opacity: .5 }, 0)
    .to(ring, { opacity: 0 }, 1.3)
    .fromTo(invitation, { autoAlpha: 0 }, { autoAlpha: 1, duration: .26 }, 2.34);

  if (reduced) {
    // Dissolve between stationary crops instead of zooming.
    const backdrop = fresco.cloneNode();
    backdrop.alt = "";
    backdrop.className = "backdrop";
    scene.prepend(backdrop);
    timeline.fromTo(backdrop, { opacity: 0 }, { opacity: 1 }, 1.3)
      .to(opening, { opacity: 0 }, 1.3);
    return () => backdrop.remove();
  }

  timeline.to(state, { scale: 2.1, ease: "sine.in" }, 0)
    .to(state, { scale: () => endScale, ease: "sine.out" }, 1.3)
    .to(state, { settle: 1 }, 1.3);

  return () => {
    ring.style.transform = "";
    opening.style.clipPath = "";
    fresco.style.height = "";
    fresco.style.top = "";
  };
});

// Measure the stationary link so moving its face never shifts the hit area.
media.add("(prefers-reduced-motion: no-preference)", () => {
  function reset() {
    invitation.style.removeProperty("--dx");
    invitation.style.removeProperty("--dy");
    invitation.style.removeProperty("--light");
  }

  function follow(event) {
    if (event.pointerType === "touch" || getComputedStyle(invitation).visibility === "hidden") return;
    const rect = invitation.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const distance = Math.hypot(Math.max(0, Math.abs(x) - rect.width / 2),
                                Math.max(0, Math.abs(y) - rect.height / 2));
    const strength = Math.max(0, 1 - distance / 110);
    invitation.style.setProperty("--light", strength);
    invitation.style.setProperty("--dx", 5 * strength * gsap.utils.clamp(-1, 1, x / 126) + "px");
    invitation.style.setProperty("--dy", 3 * strength * gsap.utils.clamp(-1, 1, y / 31) + "px");
  }

  document.addEventListener("pointermove", follow);
  document.addEventListener("pointerleave", reset);
  window.addEventListener("blur", reset);
  window.addEventListener("scroll", reset);
  return () => {
    document.removeEventListener("pointermove", follow);
    document.removeEventListener("pointerleave", reset);
    window.removeEventListener("blur", reset);
    window.removeEventListener("scroll", reset);
    reset();
  };
});
