const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const fa = (n) => n.toLocaleString("fa-IR");
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

// --- day and night ---
const root = document.documentElement, look = $("#look");
look.hidden = false;
look.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "night" ? "day" : "night";
  try { localStorage.look = root.dataset.theme; } catch {}
});

// --- the map: [name, colour, text, linked to, place on a wide screen, place on a phone] ---
const NODES = {
  me: { links: ["ai", "net", "ind", "city", "teach"], wide: [50, 50], tall: [50, 50] },
  ai: { name: "هوش مصنوعی", c: "sky", hub: 1, text: "مدل‌های زبانی بزرگ، پردازش زبان طبیعی و یادگیری ماشین؛ زمینهٔ اصلی پژوهش دکتری.", wide: [70, 27], tall: [73, 27] },
  net: { name: "مخابرات", c: "mint", hub: 1, text: "بیش از ۱۰ سال کار در شبکه‌های موبایل و دیتا.", wide: [28, 30], tall: [25, 29] },
  ind: { name: "صنعت", c: "coral", hub: 1, text: "به‌کارگیری هوش مصنوعی در صنعت نفت و در نگهداشت تجهیزات برق.", wide: [76, 66], tall: [80, 60] },
  city: { name: "شهر هوشمند", c: "lemon", hub: 1, text: "راهکارهای هوش مصنوعی برای خدمات شهری و سخنرانی در همین زمینه.", wide: [47, 82], tall: [49, 77] },
  teach: { name: "آموزش", c: "sky", hub: 1, text: "تدریس شبکه‌های نسل پنجم و سخنرانی دربارهٔ هوش مصنوعی.", wide: [21, 66], tall: [19, 61] },
  llm: { name: "مدل زبانی", c: "sky", text: "سامانه‌های پرسش و پاسخ و توصیه‌گر با مدل‌های زبانی بزرگ.", links: ["ai"], wide: [90, 15], tall: [84, 12] },
  mining: { name: "داده‌کاوی", c: "sky", text: "پایان‌نامهٔ ارشد دربارهٔ خوشه‌بندی داده و مقاله‌ای دربارهٔ الگوهای پرتکرار.", links: ["ai"], wide: [58, 7], tall: [50, 6] },
  g5: { name: "5G", c: "mint", text: "برنامه‌ریزی و بهینه‌سازی شبکهٔ نسل پنجم، و تدریس آن به کارکنان مخابرات سراسر ایران.", links: ["net", "teach"], wide: [6, 44], tall: [9, 44] },
  lte: { name: "LTE و 2G", c: "mint", text: "بهینه‌سازی شبکهٔ دسترسی رادیویی و تحلیل روزانهٔ شاخص‌های عملکرد.", links: ["net"], wide: [10, 13], tall: [15, 12] },
  fiber: { name: "فیبر نوری", c: "mint", text: "شبکه‌های دیتا با دسترسی PON/FTTx، xDSL و وای‌فای.", links: ["net"], wide: [36, 9], tall: [40, 19] },
  ups: { name: "خرابی UPS", c: "coral", text: "نگهداشت پیش‌بینانهٔ سیستم‌های برق اضطراری با هوش مصنوعی. در حال انجام.", links: ["ind", "ai"], wide: [87, 46], tall: [85, 42] },
  oil: { name: "صنعت نفت", c: "coral", text: "راهکارهای هوشمند برای صنعت نفت. پایان‌یافته.", links: ["ind"], wide: [89, 86], tall: [84, 76] },
  rasad: { name: "رصدیار", c: "lemon", text: "سامانهٔ رصد پژوهشی و خبری فناوری‌های نوین شهری. در حال انجام.", links: ["city", "ai"], wide: [66, 94], tall: [70, 92] },
  talk: { name: "سخنرانی", c: "sky", text: "نمایشگاه فن‌نما: فرصت‌ها و کاربردهای هوش مصنوعی در کسب‌وکار.", links: ["teach", "city"], wide: [18, 91], tall: [19, 90] },
};
const COLOR = { sky: "#a9baff", mint: "#3ee6b5", coral: "#ff9a87", lemon: "#ffe27a" };
const box = $("#net"), canvas = $("canvas", box), ctx = canvas.getContext("2d"), tell = $("#tell");
const nodes = Object.entries(NODES).map(([id, n], i) => ({ id, ...n, i, x: 0, y: 0, vx: 0, vy: 0 }));
const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
const links = nodes.flatMap((n) => (n.links || []).map((to) => [n, byId[to]]));
let W = 0, H = 0, picked = null, held = null, seen = true;

for (const n of nodes) {
  if (n.id === "me") { n.el = $("img", box); }
  else {
    n.el = document.createElement("button");
    n.el.type = "button"; n.el.textContent = n.name; n.el.style.setProperty("--c", COLOR[n.c]);
    if (n.hub) n.el.classList.add("hub");
    n.el.setAttribute("aria-pressed", "false");
    box.append(n.el);
    n.el.addEventListener("click", () => { mine(); pick(n); });
  }
  n.el.addEventListener("pointerdown", (e) => { mine(); held = { n, dx: e.clientX - n.x, dy: e.clientY - n.y }; n.el.setPointerCapture(e.pointerId); });
  n.el.addEventListener("pointermove", (e) => {
    if (held?.n !== n) return;
    n.x = Math.min(W, Math.max(0, e.clientX - held.dx)); n.y = Math.min(H, Math.max(0, e.clientY - held.dy)); n.vx = n.vy = 0;
    if (calm) step(0);
  });
  for (const end of ["pointerup", "pointercancel"]) n.el.addEventListener(end, () => { held = null; if (calm) settle(); });
}
function pick(n) {
  picked = n;
  const near = new Set(n ? [n, ...links.filter((l) => l.includes(n)).flat()] : nodes);
  for (const m of nodes) {
    m.el.classList.toggle("dim", m.id !== "me" && !near.has(m)); m.el.classList.toggle("sel", m === n);
    if (m.id !== "me") m.el.setAttribute("aria-pressed", m === n);
  }
  $("b", tell).textContent = n ? n.name : ""; $("p", tell).textContent = n ? n.text : "";
  if (calm) step(0);
}
// until the visitor touches the map, it introduces the nodes one after another
let tour = 0;
const order = ["rasad", "ai", "g5", "ups", "teach", "mining", "city", "lte", "oil", "net"];
function mine() { clearInterval(tour); tour = 0; tell.setAttribute("role", "status"); }
function settle() { for (const n of nodes) { n.x = n.hx; n.y = n.hy; n.vx = n.vy = 0; } step(0); }
function size() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  W = box.clientWidth; H = box.clientHeight; canvas.width = W * ratio; canvas.height = H * ratio; ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  for (const n of nodes) {
    const [px, py] = W > 520 ? n.wide : n.tall; n.w = n.el.offsetWidth; n.h = n.el.offsetHeight;
    n.hx = Math.min(W - n.w / 2 - 3, Math.max(n.w / 2 + 3, (px / 100) * W)); n.hy = Math.min(H - n.h / 2 - 3, Math.max(n.h / 2 + 3, (py / 100) * H));
  }
  settle();
}
function step(t) {
  if (!calm) for (const n of nodes) {
    if (held?.n === n) continue;
    const float = 3.5, tx = n.hx + Math.sin(t / 1700 + n.i * 2) * float, ty = n.hy + Math.cos(t / 1900 + n.i) * float;
    let fx = (tx - n.x) * 0.03, fy = (ty - n.y) * 0.03;
    if (held) for (const l of links) if (l.includes(n) && l.includes(held.n)) { fx += (held.n.x - held.n.hx) * 0.018; fy += (held.n.y - held.n.hy) * 0.018; }
    n.vx = (n.vx + fx) * 0.86; n.vy = (n.vy + fy) * 0.86; n.x += n.vx; n.y += n.vy;
  }
  ctx.clearRect(0, 0, W, H);
  links.forEach(([a, b], i) => {
    const on = !picked || a === picked || b === picked, c = COLOR[(a.c && !a.hub ? a : b).c || a.c];
    ctx.globalAlpha = on ? 0.85 : 0.22; ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = picked && on ? 4 : 2;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (calm || !on) return;
    const p = (t / 2600 + i * 0.37) % 1; // a signal running along the link
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, 4.6, 0, 7); ctx.fill();
  });
  for (const n of nodes) n.el.style.transform = `translate(${n.x - n.w / 2}px,${n.y - n.h / 2}px)`;
}
new ResizeObserver(size).observe(box);
size(); document.fonts?.ready.then(size);
if (!calm) {
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(loop); }).observe(box);
  const loop = (t) => { step(t); if (seen) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  let k = 0;
  tour = setInterval(() => { if (seen && !document.hidden) pick(byId[order[++k % order.length]]); }, 3800);
}
tell.hidden = false;
pick(byId.rasad);

// --- when to warn: made-up signal, normal noise and then wear that ends in a failure on the last day ---
const DAYS = 120, WEAR = 72, limit = $("#limit"), verdict = $("#verdict");
let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const values = Array.from({ length: DAYS + 1 }, (_, d) => 20 + (d > WEAR ? 66 * ((d - WEAR) / (DAYS - WEAR)) ** 1.7 : 0) + 5 * Math.sin(d / 5) + (random() - 0.5) * 17);
const px = (d) => (d / DAYS) * 985, py = (v) => 292 - v * 2.85;
const trace = values.map((v, d) => `${d ? "L" : "M"}${px(d).toFixed(1)} ${py(v).toFixed(1)}`).join("");
function warn() {
  const at = Number(limit.value);
  const early = values.flatMap((v, d) => (d <= WEAR && v >= at && (d === 0 || values[d - 1] < at) ? [d] : []));
  const real = values.findIndex((v, d) => d > WEAR && d < DAYS && v >= at);
  const marks = [...early, ...(real > 0 ? [real] : [])].map((d) => `<line class="alert" x1="${px(d)}" x2="${px(d)}" y1="${py(values[d]) - 34}" y2="${py(values[d]) - 8}"/>`);
  $("#plot").innerHTML = `<path class="trace" d="${trace}"/><line class="limit" x1="0" x2="1000" y1="${py(at)}" y2="${py(at)}"/><line class="fail" x1="985" x2="985" y1="0" y2="300"/>${marks.join("")}`;
  const when = real > 0 ? `هشدار ${fa(DAYS - real)} روز پیش از خرابی می‌رسد` : "دیر شد! دستگاه پیش از رسیدن هشدار خراب می‌شود";
  verdict.textContent = early.length ? `${when}، اما ${fa(early.length)} هشدار بی‌مورد هم پیش از آن داده‌اید.` : `${when}${real > 0 ? " و هیچ هشدار بی‌موردی نداده‌اید" : ""}.`;
}
limit.addEventListener("input", warn); $("#demo").hidden = false; warn();

// --- the path, one chapter at a time ---
const chapters = $$("#chapters article"), bars = $$("#lanes button"), [prev, next] = $$("#steps button");
let now = chapters.length - 1;
function chapter(i) {
  now = i;
  chapters.forEach((c, k) => (c.hidden = k !== i));
  bars.forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.i) === i));
  prev.disabled = i === 0; next.disabled = i === chapters.length - 1;
}
bars.forEach((b) => b.addEventListener("click", () => chapter(Number(b.dataset.i))));
prev.addEventListener("click", () => chapter(now - 1)); next.addEventListener("click", () => chapter(now + 1));
$("#lanes").hidden = $("#steps").hidden = false; $("#chapters").classList.add("live"); chapter(now);

// --- courses: one group at a time, or a search in all of them ---
const find = $("#find"), tabs = $("#tabs"), groups = $$("#list .group"), list = $("#list");
const plain = (s) => s.toLowerCase().replace(/\u200c/g, " ").replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
function group(i) {
  find.value = ""; $("#found").textContent = ""; list.classList.add("one");
  groups.forEach((g, k) => { g.hidden = k !== i; $$("li", g).forEach((li) => (li.hidden = false)); });
  $$("button", tabs).forEach((b, k) => b.setAttribute("aria-pressed", k === i));
}
groups.forEach((g, i) => {
  const b = document.createElement("button"); b.type = "button"; b.textContent = $("h3", g).textContent;
  b.addEventListener("click", () => group(i)); tabs.append(b);
});
find.addEventListener("input", () => {
  const q = plain(find.value.trim());
  if (!q) return group(0);
  let n = 0; list.classList.remove("one");
  $$("button", tabs).forEach((b) => b.setAttribute("aria-pressed", false));
  groups.forEach((g) => {
    const whole = plain($("h3", g).textContent).includes(q); let some = 0;
    $$("li", g).forEach((li) => { const ok = whole || plain(li.textContent).includes(q); li.hidden = !ok; some += ok; });
    g.hidden = !some; n += some;
  });
  $("#found").textContent = n ? `${fa(n)} دوره پیدا شد.` : "دوره‌ای با این نام نیست. واژهٔ کوتاه‌تری بنویسید.";
});
find.parentElement.hidden = tabs.hidden = false; group(0);

// --- where the reader is ---
const marks = $$(".links a");
const watch = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) marks.forEach((a) => a.classList.toggle("on", a.hash === "#" + e.target.id));
}), { rootMargin: "-35% 0px -60% 0px" });
$$("section[id], footer[id]").forEach((s) => watch.observe(s));

// --- copy the address ---
const copy = $("#copy");
if (navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("footer a[href^=mailto]").textContent); copy.textContent = "کپی شد"; }
    catch { copy.textContent = "کپی نشد؛ ایمیل را با دست انتخاب کنید"; }
    setTimeout(() => (copy.textContent = "کپی ایمیل"), 2500);
  });
}
