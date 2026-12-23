// 機能ガイドの動き。メニューとテーマの見比べは site.js。外部へ通信しない。
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 1181px)");

  // ───── 左の見本の画面 ─────
  const img = document.getElementById("stage-img");
  const label = document.getElementById("stage-label");
  const base = img.getAttribute("src").replace(/[^/]+$/, "");
  let shown = "page-Sound";
  let ticket = 0;
  const show = (el) => {
    const { shot, label: text, alt } = el.dataset;
    if (!wide.matches) return;
    label.textContent = text;
    if (shot === shown) return;
    shown = shot;
    const mine = ++ticket;
    const next = new Image();
    // 読み終えてから入れ替える。待つ間に別の項目へ移ったら捨てる。
    next.onload = () => {
      if (mine !== ticket) return;
      img.classList.add("is-changing");
      setTimeout(() => {
        if (mine !== ticket) return;
        img.src = next.src;
        img.width = next.naturalWidth;
        img.height = next.naturalHeight;
        img.alt = alt;
        img.classList.remove("is-changing");
      }, reduce.matches ? 0 : 180);
    };
    next.src = `${base}${shot}.webp`;
  };

  // ───── 読んでいる項目と章 ─────
  const items = [...document.querySelectorAll("[data-shot]")];
  const chapters = [...document.querySelectorAll("[data-chapter]")];
  const links = [...document.querySelectorAll("[data-nav]")];
  let pinned = null;
  let pinnedAt = 0;
  let current = "";
  const update = () => {
    const line = innerHeight * 0.4;
    const passed = (list) =>
      list.filter((el) => el.offsetParent !== null && el.getBoundingClientRect().top <= line).at(-1);
    const chapter = passed(chapters)?.id ?? "";
    if (chapter !== current) {
      current = chapter;
      for (const a of links) {
        const on = a.dataset.nav === chapter;
        if (on) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
        // 狭い画面の帯は、いまの章が見える所まで横に送る。
        if (on && a.closest(".chapter-bar")) {
          const bar = a.closest("ol");
          bar.scrollLeft = a.offsetLeft - 16;
        }
      }
    }
    // 開いた部品は、少し読み進めるまで見本を保つ。
    if (pinned && Math.abs(scrollY - pinnedAt) < 160) return;
    pinned = null;
    const item = passed(items);
    if (item) show(item);
  };
  let waiting = false;
  const ask = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      update();
    });
  };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  for (const card of document.querySelectorAll(".card[data-shot]"))
    card.addEventListener("toggle", () => {
      if (!card.open) return;
      pinned = card;
      pinnedAt = scrollY;
      show(card);
    });

  // ───── 部品の絞り込み ─────
  const buttons = [...document.querySelectorAll("[data-filter]")];
  const groups = [...document.querySelectorAll("[data-group]")];
  const status = document.getElementById("filter-status");
  const filter = (name, tell = true) => {
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.filter === name));
    let count = 0;
    for (const g of groups) {
      g.hidden = name !== "all" && g.dataset.group !== name;
      if (!g.hidden) count += g.querySelectorAll(".card").length;
    }
    if (tell) status.textContent = `${count}種類を表示しています。`;
    ask();
  };
  for (const b of buttons) b.addEventListener("click", () => filter(b.dataset.filter));

  // ───── 直接のリンク: 絞り込みで隠れていれば戻し、閉じた部品を開く ─────
  const reveal = (hash) => {
    const el = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return;
    if (el.closest("[data-group]")?.hidden) filter("all", false);
    if (el.matches("details")) el.open = true;
    return el;
  };
  document.addEventListener("click", (event) => {
    const a = event.target.closest('a[href^="#"]');
    if (a) reveal(a.hash);
  });
  addEventListener("hashchange", () => reveal(location.hash)?.scrollIntoView());
  if (location.hash) reveal(location.hash)?.scrollIntoView({ behavior: "instant" });
  update();
})();
