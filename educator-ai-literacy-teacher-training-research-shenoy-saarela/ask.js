/* =============================================================================
   CONFIG — the only things you should need to edit
   ========================================================================== */
const CONTACT = {
  to: [
    "prshenoy@jyu.fi",
    "mirka.saarela@jyu.fi"
  ].filter(Boolean),
  subjectPrefix: "[Educator AI literacy]"
};
const KIND_LABEL = {
  question:  "Question",
  challenge: "Challenge we are facing",
  training:  "Training for our staff",
  research:  "Research collaboration"
};

/* ---------- top bar shadow + dock hide-on-scroll-down ---------- */
const bar = document.getElementById("bar"), dock = document.getElementById("dock");
let lastY = 0, ticking = false;
addEventListener("scroll", () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    const y = scrollY;
    bar.classList.toggle("scrolled", y > 8);
    const nearBottom = innerHeight + y >= document.body.scrollHeight - 120;
    dock.classList.toggle("hide", y > lastY && y > 240 && !nearBottom);
    lastY = y; ticking = false;
  });
}, { passive: true });

/* ---------- share ---------- */
document.getElementById("shareBtn").addEventListener("click", async () => {
  const data = { title: document.title, text: "Educator AI literacy research — Shenoy & Saarela, University of Jyväskylä", url: location.href };
  try {
    if (navigator.share) { await navigator.share(data); return; }
    await navigator.clipboard.writeText(location.href); toast("Link copied");
  } catch (e) { /* user cancelled */ }
});

/* ---------- bottom sheet ---------- */
const sheet = document.getElementById("sheet"), scrim = document.getElementById("scrim");
const form = document.getElementById("askForm");
let kind = "question", lastFocus = null;

function setKind(k) {
  kind = KIND_LABEL[k] ? k : "question";
  form.querySelectorAll(".seg button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kind === kind)));
  document.getElementById("fMsg").placeholder =
    kind === "challenge" ? "What is happening in your school or system, and what would help?" :
    kind === "training"  ? "How many teachers, which subjects and age groups, and when?" :
    kind === "research"  ? "What are you studying, and where do you see the overlap?" :
                           "Ask anything about the research or the framework.";
}
function openSheet(k) {
  lastFocus = document.activeElement;
  setKind(k);
  scrim.classList.add("on"); sheet.classList.add("on");
  document.body.style.overflow = "hidden";
  setTimeout(() => document.getElementById("fName").focus({ preventScroll: true }), 300);
}
function closeSheet() {
  scrim.classList.remove("on"); sheet.classList.remove("on");
  document.body.style.overflow = "";
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
document.querySelectorAll("[data-open-sheet]").forEach(b => b.addEventListener("click", () => openSheet(b.dataset.kind)));
scrim.addEventListener("click", closeSheet);
addEventListener("keydown", e => { if (e.key === "Escape" && sheet.classList.contains("on")) closeSheet(); });
form.querySelectorAll(".seg button").forEach(b => b.addEventListener("click", () => setKind(b.dataset.kind)));

/* swipe down on the grab handle to close */
let startY = null;
sheet.addEventListener("touchstart", e => { if (sheet.scrollTop === 0) startY = e.touches[0].clientY; }, { passive: true });
sheet.addEventListener("touchmove", e => { if (startY !== null && e.touches[0].clientY - startY > 90) { startY = null; closeSheet(); } }, { passive: true });
sheet.addEventListener("touchend", () => { startY = null; });

/* ---------- compose ---------- */
function compose() {
  const name = form.name.value.trim(), role = form.role.value.trim(), msg = form.message.value.trim();
  const subject = `${CONTACT.subjectPrefix} ${KIND_LABEL[kind]}${name ? " from " + name : ""}`;
  const body = [
    `Type: ${KIND_LABEL[kind]}`,
    `Name: ${name || "-"}`,
    `Role / institution: ${role || "-"}`,
    ``,
    msg,
    ``,
    `— Sent from ${location.href}`
  ].join("\n");
  return { subject, body };
}
function validate() {
  if (!form.name.value.trim()) { form.name.focus(); toast("Please add your name"); return false; }
  if (!form.message.value.trim()) { form.message.focus(); toast("Please write a few lines"); return false; }
  return true;
}
form.addEventListener("submit", e => {
  e.preventDefault();
  if (!validate()) return;
  const { subject, body } = compose();
  const href = `mailto:${CONTACT.to.join(",")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  location.href = href;
  toast("Opening your email app…");
});
document.getElementById("copyBtn").addEventListener("click", async () => {
  if (!validate()) return;
  const { subject, body } = compose();
  const text = `To: ${CONTACT.to.join(", ")}\nSubject: ${subject}\n\n${body}`;
  try { await navigator.clipboard.writeText(text); toast("Copied. Paste it into any email."); }
  catch (e) { toast("Could not copy on this device"); }
});

/* ---------- toast ---------- */
let toastT;
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200);
}

/* ---------- deep links: #ask opens the sheet ---------- */
if (location.hash === "#ask") openSheet("question");


/* =============================================================================
   App feel: reveal on scroll, pressed states, cross-page transitions
   ========================================================================== */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = document.querySelectorAll(".card, .paper, .rlink, .step, .stat, .dom, .stage, .quote, .leaders, .fi-card, .photo-tile, .quiz");
  if (reduce || !("IntersectionObserver" in window)) { items.forEach(el => el.classList.add("in")); return; }
  items.forEach((el, i) => { el.classList.add("reveal"); el.style.setProperty("--d", `${Math.min((i % 4) * 45, 180)}ms`); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  items.forEach(el => io.observe(el));
})();

/* haptic-ish tap feedback where the browser supports it */
document.addEventListener("pointerdown", e => {
  const t = e.target.closest(".btn, .rlink, .paper, .seg button, .quiz .opt, .quiz .line");
  if (t && navigator.vibrate) navigator.vibrate(6);
}, { passive: true });

/* =============================================================================
   Quiz: three quick items, no red, no punishment (house rule from oppija)
   ========================================================================== */
(() => {
  const root = document.getElementById("quiz"); if (!root) return;
  const items = [...root.querySelectorAll(".qi")];
  let score = 0, answered = 0, idx = 0;
  const dots = root.querySelector(".qdots"), nextBtn = root.querySelector(".qnext"), result = root.querySelector(".qresult");
  const show = n => {
    items.forEach((it, i) => it.hidden = i !== n);
    dots.querySelectorAll("i").forEach((d, i) => d.classList.toggle("on", i <= n));
    nextBtn.hidden = true; idx = n;
  };
  const settle = (it, correct) => {
    it.dataset.done = "1"; answered++; if (correct) score++;
    const fb = it.querySelector(".qfb"); fb.hidden = false;
    fb.querySelector("b").textContent = correct ? "Yes." : "Not quite.";
    nextBtn.hidden = false;
    nextBtn.textContent = idx === items.length - 1 ? "See how you did" : "Next";
    fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  items.forEach(it => {
    // options (true/false or MCQ)
    it.querySelectorAll(".opt").forEach(o => o.addEventListener("click", () => {
      if (it.dataset.done) return;
      const correct = o.dataset.ok === "1";
      it.querySelectorAll(".opt").forEach(x => { x.disabled = true; x.classList.toggle("ok", x.dataset.ok === "1"); x.classList.toggle("picked", x === o); });
      settle(it, correct);
    }));
    // spot-the-error lines
    it.querySelectorAll(".line").forEach(l => l.addEventListener("click", () => {
      if (it.dataset.done) return;
      const correct = l.dataset.err === "1";
      it.querySelectorAll(".line").forEach(x => { x.disabled = true; x.classList.toggle("ok", x.dataset.err === "1"); x.classList.toggle("picked", x === l); });
      settle(it, correct);
    }));
  });
  nextBtn.addEventListener("click", () => {
    if (idx < items.length - 1) { show(idx + 1); return; }
    items.forEach(it => it.hidden = true); nextBtn.hidden = true; dots.hidden = true;
    result.hidden = false;
    result.querySelector(".qscore").textContent = `${score} of ${items.length}`;
    result.querySelector(".qmsg").textContent =
      score === items.length ? "You would be a useful ally in any staffroom. These three moves are what we teach." :
      score === 0 ? "Every one of these catches most people. That is the point: it is learnable in an afternoon." :
      "Most people land here. The gap is not intelligence, it is a few habits that can be taught in hours.";
  });
  root.querySelector(".qagain").addEventListener("click", () => {
    score = 0; answered = 0; result.hidden = true; dots.hidden = false;
    items.forEach(it => { delete it.dataset.done; it.querySelectorAll(".opt,.line").forEach(x => { x.disabled = false; x.classList.remove("ok","picked"); }); it.querySelector(".qfb").hidden = true; });
    show(0);
  });
  show(0);
})();
