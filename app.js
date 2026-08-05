/* =====================================================================
   VOID RP — ملف المنطق
   ---------------------------------------------------------------------
   لا تحتاج لتعديل هذا الملف عادةً. مهمته:
   1) رسم الجزيئات المتحركة في الخلفية
   2) بناء بطاقات الأقسام في الصفحة الرئيسية (من data.js)
   3) بناء صفحة القسم: الأنظمة الفرعية + المواد + الجداول
   4) فهرس الأنظمة وخانة البحث داخل الصفحة
   5) توليد زر الديسكورد الثابت في كل الصفحات
   ===================================================================== */


/* =====================================================================
   1) الجزيئات المتحركة — إحساس "الفراغ / الطاقة الزرقاء"
   لتغيير كثافة الجزيئات عدّل الرقم في PARTICLE_DENSITY بالأسفل.
   ===================================================================== */
const PARTICLE_DENSITY = 14000; // كلما صغر الرقم زاد عدد الجزيئات

function initParticles() {
  const canvas = document.getElementById("particles");
  if (!canvas) return;

  // إيقاف التأثير إذا كان المستخدم يفضّل تقليل الحركة
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = canvas.getContext("2d");
  let particles = [];
  let width, height;

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;

    const count = Math.min(120, Math.floor((width * height) / PARTICLE_DENSITY));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.8 + 0.4,          // حجم الجزيء
      vx: (Math.random() - 0.5) * 0.25,      // سرعة أفقية
      vy: -(Math.random() * 0.35 + 0.08),    // تصعد للأعلى ببطء
      a: Math.random() * 0.5 + 0.2,          // شفافية
      p: Math.random() * Math.PI * 2,        // زاوية النبض
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (const s of particles) {
      s.x += s.vx;
      s.y += s.vy;
      s.p += 0.02;

      // إعادة الجزيء لأسفل الشاشة عند خروجه من الأعلى
      if (s.y < -10) { s.y = height + 10; s.x = Math.random() * width; }
      if (s.x < -10) s.x = width + 10;
      if (s.x > width + 10) s.x = -10;

      const alpha = s.a * (0.6 + 0.4 * Math.sin(s.p)); // نبض خفيف
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(126, 203, 255, ${alpha})`;
      ctx.shadowBlur = 8;
      ctx.shadowColor = "rgba(79, 195, 247, .9)";
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resize);
  resize();
  draw();
}


/* =====================================================================
   2) أدوات مساعدة
   ===================================================================== */

// يبني وسم SVG من مكتبة الأيقونات في data.js
function iconSVG(name) {
  const path = ICONS[name] || ICONS.shield;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
}

// يمنع كسر الصفحة لو احتوى النص على رموز HTML
function esc(str) {
  return String(str).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])
  );
}

// يوحّد شكل القسم: الأقسام البسيطة تُعامل كنظام واحد بلا اسم
function groupsOf(sec) {
  if (sec.groups) return sec.groups;
  return [{ name: null, articles: sec.articles || [] }];
}

// نص العدّاد في البطاقة: يستخدم meta إن وُجدت وإلا يحسب عدد المواد
function metaOf(sec) {
  if (sec.meta) return sec.meta;

  const n = groupsOf(sec).reduce((sum, g) => sum + g.articles.length, 0);

  // صياغة عربية سليمة للعدد
  if (n === 1) return "مادة واحدة";
  if (n === 2) return "مادتان";
  if (n <= 10) return `${n} مواد`;
  return `${n} مادة`;
}


/* =====================================================================
   3) بناء بطاقات الأقسام (الصفحة الرئيسية فقط)
   ===================================================================== */
function buildCards() {
  const grid = document.getElementById("cards");
  if (!grid) return;

  grid.innerHTML = SECTIONS.map((sec) => `
    <article class="card">
      <div class="card-icon ${sec.logo ? "has-logo" : ""}">
        ${sec.logo
          ? `<img src="${esc(sec.logo)}" alt="شعار ${esc(sec.title)}">`
          : iconSVG(sec.icon)}
      </div>
      <h2 class="card-title">${esc(sec.title)}</h2>
      <p class="card-sub">${esc(sec.subtitle || "")}</p>
      <span class="card-count">${esc(metaOf(sec))}</span>
      <a class="btn" href="${sec.page}">
        عرض القوانين
        <svg viewBox="0 0 24 24"><path d="M14 6 8 12l6 6V6Z"/></svg>
      </a>
    </article>
  `).join("");
}


/* =====================================================================
   4) بناء أجزاء المادة الواحدة
   ===================================================================== */

// قائمة النقاط (lines)
function renderLines(lines) {
  if (!lines || !lines.length) return "";
  return `<ul class="article-lines">${
    lines.map((l) => `<li>${esc(l)}</li>`).join("")
  }</ul>`;
}

// الجدول من عمودين (pairs)
function renderPairs(pairs) {
  if (!pairs || !pairs.length) return "";
  return `<div class="pairs">${
    pairs.map(([k, v]) => `
      <div class="pair">
        <span class="pair-key">${esc(k)}</span>
        <span class="pair-val">${esc(v)}</span>
      </div>
    `).join("")
  }</div>`;
}

// الملاحظات المميزة (notes)
function renderNotes(notes) {
  if (!notes || !notes.length) return "";
  return notes.map((n) => `<p class="article-note">${esc(n)}</p>`).join("");
}

// المادة كاملة
function renderArticle(art, index, label) {
  // label = null يعني إخفاء شارة الترقيم (مفيد للجداول والأكواد)
  const badge = label === null
    ? ""
    : `<span class="article-num">${esc(label || "المادة رقم")} ${index + 1}</span>`;

  return `
    <li class="article">
      <div class="article-head">
        ${badge}
        <span>${esc(art.text)}</span>
      </div>
      ${art.desc ? `<p class="article-desc">${esc(art.desc)}</p>` : ""}
      ${renderLines(art.lines)}
      ${renderPairs(art.pairs)}
      ${renderNotes(art.notes)}
    </li>
  `;
}


/* =====================================================================
   5) بناء صفحة قسم
   تعمل تلقائيًا إذا كان وسم body يحتوي data-section="معرّف القسم"
   ===================================================================== */
function buildSectionPage() {
  const id = document.body.dataset.section;
  if (!id) return;

  const sec = SECTIONS.find((s) => s.id === id);
  if (!sec) {
    console.warn(`القسم "${id}" غير موجود في data.js`);
    return;
  }

  // عنوان تبويب المتصفح
  document.title = `${sec.title} | ${SITE.name}`;

  // عنوان القسم داخل الإطار المزخرف
  const titleEl = document.getElementById("section-title");
  const descEl  = document.getElementById("section-desc");
  if (titleEl) titleEl.textContent = sec.title;
  if (descEl)  descEl.textContent  = sec.subtitle || "";

  // شعار الجهة داخل إطار عنوان القسم (إن كان محددًا في data.js)
  if (sec.logo && titleEl) {
    const img = document.createElement("img");
    img.className = "section-logo";
    img.src = sec.logo;
    img.alt = `شعار ${sec.title}`;
    titleEl.before(img);
  }

  const wrap = document.getElementById("content");
  if (!wrap) return;

  const groups = groupsOf(sec);

  // فهرس الأنظمة الفرعية (يظهر فقط إذا كان القسم يحتوي أكثر من نظام)
  const navEl = document.getElementById("group-nav");
  if (navEl && groups.length > 1) {
    navEl.innerHTML = groups.map((g, i) =>
      `<a class="chip" href="#g${i}">${esc(g.name)}</a>`
    ).join("");
    navEl.hidden = false;
  }

  // محتوى الأنظمة والمواد
  wrap.innerHTML = groups.map((g, i) => `
    <section class="group" id="g${i}">
      ${g.name ? `<h2 class="group-title"><span>${esc(g.name)}</span></h2>` : ""}
      <ol class="articles">
        ${g.articles.map((a, j) => renderArticle(a, j, g.label)).join("")}
      </ol>
    </section>
  `).join("");

  initSearch();
}


/* =====================================================================
   6) البحث داخل الصفحة — يخفي المواد غير المطابقة
   ===================================================================== */
function initSearch() {
  const input = document.getElementById("search");
  if (!input) return;

  const empty = document.getElementById("no-results");

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    let visible = 0;

    document.querySelectorAll(".article").forEach((el) => {
      const match = !q || el.textContent.toLowerCase().includes(q);
      el.hidden = !match;
      if (match) visible++;
    });

    // إخفاء أي نظام لم يتبق فيه مواد ظاهرة
    document.querySelectorAll(".group").forEach((g) => {
      g.hidden = !g.querySelector(".article:not([hidden])");
    });

    if (empty) empty.hidden = visible > 0;
  });
}


/* =====================================================================
   7) زر الديسكورد الثابت (يظهر في كل الصفحات تلقائيًا)
   الرابط يؤخذ من SITE.discord في ملف data.js
   ===================================================================== */
function buildDiscordButton() {
  if (document.querySelector(".discord-fab")) return;

  const a = document.createElement("a");
  a.className = "discord-fab";
  a.href = SITE.discord;
  a.target = "_blank";
  a.rel = "noopener";
  a.innerHTML = `
    <svg viewBox="0 0 24 24"><path d="M19.3 5.3A16.8 16.8 0 0 0 15.1 4l-.3.6c1.5.4 2.6 1 3.7 1.7a12.6 12.6 0 0 0-11-.5l-.6.5c1-.7 2.3-1.3 3.7-1.7L10.3 4C8.8 4.2 7.4 4.6 6 5.3 3.4 9.2 2.7 13 3 16.7A16.9 16.9 0 0 0 8.1 19l1-1.5c-.9-.3-1.7-.7-2.4-1.2l.5-.4a12 12 0 0 0 10.3 0l.5.4c-.7.5-1.5.9-2.4 1.2l1 1.5a16.8 16.8 0 0 0 5.2-2.3c.4-4.3-.6-8.1-2.5-11.4ZM9 14.4c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2c0 1.1-.8 2-1.8 2Zm6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2c0 1.1-.8 2-1.8 2Z"/></svg>
    انضم إلى سيرفر الديسكورد
  `;
  document.body.appendChild(a);
}


/* =====================================================================
   8) التشغيل
   ===================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  initParticles();
  buildCards();
  buildSectionPage();
  buildDiscordButton();
});
