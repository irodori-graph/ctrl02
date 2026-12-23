// CTRL/02 のLPの動き。外部の読み込み・解析・Cookieはなし。
(() => {
  "use strict";

  document.documentElement.classList.add("js");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ───── メニュー（全画面） ─────
  (() => {
    const toggle = document.querySelector(".menu-toggle");
    const menu = document.getElementById("menu");
    if (!toggle || !menu) return;

    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
      document.body.style.overflow = open ? "hidden" : "";
      if (open) {
        menu.hidden = false;
        // 表示してから次のフレームで動かす（出てくる動きのため）。
        requestAnimationFrame(() => menu.classList.add("is-open"));
      } else {
        menu.classList.remove("is-open");
        menu.hidden = true;
      }
    };

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
  })();

  // ───── 画面に入った時に一度だけ出す ─────
  (() => {
    const targets = document.querySelectorAll(
      ".section-ja, .section-en, .about > .body-3, .card, .use, .step, .trust-list li, .faq-list, .final > *"
    );
    if (!("IntersectionObserver" in window) || reduceMotion.matches) return;
    targets.forEach((el) => el.classList.add("reveal-item"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    targets.forEach((el) => io.observe(el));
  })();

  // ───── フォーカスの図: 押しても FOCUSED は Game のまま ─────
  (() => {
    const toast = document.querySelector(".demo-toast");
    if (!toast) return;
    let timer = 0;
    document.querySelectorAll(".demo-key").forEach((key) => {
      key.addEventListener("click", () => {
        document.querySelectorAll(".demo-key.is-pressed").forEach((k) => k.classList.remove("is-pressed"));
        toast.textContent = key.dataset.toast;
        toast.classList.add("is-shown");
        key.classList.add("is-pressed");
        clearTimeout(timer);
        timer = setTimeout(() => {
          toast.classList.remove("is-shown");
          key.classList.remove("is-pressed");
        }, 1600);
      });
    });
  })();

  // ───── アプリに合わせた切り替えの図 ─────
  (() => {
    const out = document.querySelector(".auto-profile");
    const apps = document.querySelectorAll(".auto-app");
    apps.forEach((app) => {
      app.addEventListener("click", () => {
        apps.forEach((a) => a.setAttribute("aria-pressed", String(a === app)));
        if (out) out.textContent = app.dataset.profile;
      });
    });
  })();

  // ───── ヒーローの横長の画面: マウスでも掴んで動かせる ─────
  (() => {
    const pan = document.querySelector(".pan");
    if (!pan) return;
    let startX = 0;
    let startLeft = 0;
    let dragging = false;
    pan.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse") return;
      dragging = true;
      startX = event.clientX;
      startLeft = pan.scrollLeft;
      pan.classList.add("is-dragging");
      pan.setPointerCapture(event.pointerId);
    });
    pan.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      pan.scrollLeft = startLeft - (event.clientX - startX);
    });
    const end = () => {
      dragging = false;
      pan.classList.remove("is-dragging");
    };
    pan.addEventListener("pointerup", end);
    pan.addEventListener("pointercancel", end);
    pan.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") pan.scrollBy({ left: 120, behavior: "smooth" });
      if (event.key === "ArrowLeft") pan.scrollBy({ left: -120, behavior: "smooth" });
    });
  })();

  // ───── 大きな言葉: スクロールに合わせて句ごとに明るくする ─────
  (() => {
    const el = document.querySelector("[data-tagline]");
    if (!el) return;

    // 読点・句点と、助詞の後ろで区切る（DOMで組み立てる）。
    const text = el.textContent.trim();
    const parts = text.split(/(?<=[、。]|は|を|に|で|の)/u).filter(Boolean);
    el.textContent = "";
    parts.forEach((part) => {
      const span = document.createElement("span");
      span.className = "word";
      span.textContent = part;
      el.append(span);
    });
    const words = [...el.querySelectorAll(".word")];

    if (reduceMotion.matches) {
      words.forEach((w) => w.classList.add("is-on"));
      return;
    }

    // 1語ずつ順に明るくする。画面の中ほどの線を越えた語から。
    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = el.getBoundingClientRect();
      const line = window.innerHeight * 0.7;
      // 段落の上端が線を越えてからの進み具合で、明るくする語の数を決める。
      const progress = (line - rect.top) / Math.max(rect.height, 1);
      const count = Math.floor(Math.min(Math.max(progress, 0), 1.2) * words.length);
      words.forEach((w, i) => {
        if (i < count) w.classList.add("is-on");
      });
    };
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  })();

  // ───── テーマの見比べ ─────
  (() => {
    const buttons = document.querySelectorAll("[data-theme]");
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const theme = button.dataset.theme;
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        document.querySelectorAll("[data-theme-img]").forEach((img) =>
          img.classList.toggle("is-shown", img.dataset.themeImg === theme)
        );
      });
    });
  })();
})();
