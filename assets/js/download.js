// ダウンロードの入力画面（テスト期間中）。押した時だけ、受け渡し口（gate/）と通信する。
(() => {
  "use strict";
  // 受け渡し口のアドレス。空の間は「準備中」と出す。
  const LIVE = "https://ctrl02-download.irodori-graph.workers.dev";
  const gate = ["127.0.0.1", "localhost"].includes(location.hostname) ? "http://127.0.0.1:8787" : LIVE;
  const buttons = document.querySelectorAll("[data-download]");
  if (!buttons.length) return;

  const dialog = document.createElement("dialog");
  dialog.className = "gate";
  dialog.setAttribute("aria-labelledby", "gate-title");
  dialog.innerHTML = `
    <button class="gate-close" type="button" aria-label="閉じる"><span></span><span></span></button>
    <h2 class="gate-title" id="gate-title" lang="en">TEST ACCESS</h2>
    <form class="gate-form" novalidate>
      <p class="body-6 gate-lead">いまはテスト期間中です。お渡ししたIDとパスワードを入れてください。</p>
      <label class="gate-field"><span class="caption-4">ID</span><input name="id" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="64"></label>
      <label class="gate-field"><span class="caption-4">パスワード</span><input name="password" type="password" autocomplete="current-password" maxlength="128"></label>
      <p class="gate-error body-6" role="alert"></p>
      <button class="cta-button button-md" type="submit"><span class="icon i-download-simple" aria-hidden="true"></span><span class="gate-go">ダウンロード</span></button>
      <p class="caption-5 gate-note">確認のため、IDとダウンロードした日時を記録します。</p>
    </form>
    <div class="gate-done" hidden>
      <p class="title-1" tabindex="-1">ダウンロードを始めました</p>
      <p class="body-6">開いた時に「PCが保護されました」と出たら、「詳細情報」から「実行」を押してください。</p>
    </div>`;
  document.body.append(dialog);

  const form = dialog.querySelector("form");
  const done = dialog.querySelector(".gate-done");
  const error = dialog.querySelector(".gate-error");
  const submit = form.querySelector("[type=submit]");
  const go = dialog.querySelector(".gate-go");
  const { id, password } = form.elements;
  const messages = {
    empty: "IDとパスワードを入れてください。",
    wrong: "IDかパスワードが違います。",
    wait: "間違いが続いたため、止めています。15分ほど待ってからお試しください。",
    down: "つながりませんでした。少し待ってから、もう一度お試しください。",
    soon: "ダウンロードは準備中です。",
  };
  let busy = false;
  const fail = (key) => {
    error.textContent = messages[key] ?? messages.down;
    const wrong = key === "wrong" || key === "empty";
    for (const field of [id, password]) field.setAttribute("aria-invalid", String(wrong));
    if (wrong) (id.value.trim() ? password : id).focus();
  };
  const clear = () => {
    error.textContent = "";
    for (const field of [id, password]) field.removeAttribute("aria-invalid");
  };

  for (const button of buttons)
    button.addEventListener("click", () => {
      clear();
      form.hidden = false;
      done.hidden = true;
      dialog.showModal();
      document.documentElement.classList.add("gate-open");
      id.focus();
    });
  dialog.querySelector(".gate-close").addEventListener("click", () => dialog.close());
  // 外側を押したら閉じる（文字を選んで外で離した時は閉じない）。
  dialog.addEventListener("pointerdown", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("gate-open");
    password.value = "";
  });
  form.addEventListener("input", clear);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    clear();
    if (!id.value.trim() || !password.value.trim()) return fail("empty");
    if (!gate) return fail("soon");
    busy = true;
    submit.setAttribute("aria-disabled", "true");
    go.textContent = "確認しています";
    try {
      const res = await fetch(`${gate}/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: id.value, password: password.value }),
        signal: AbortSignal.timeout(15000),
      });
      const body = await res.json();
      if (!res.ok) return fail(body.error);
      // 待っている間に閉じたら、始めない。
      if (!dialog.open) return;
      location.assign(body.url);
      form.hidden = true;
      done.hidden = false;
      done.querySelector("p").focus();
    } catch {
      fail("down");
    } finally {
      busy = false;
      submit.removeAttribute("aria-disabled");
      go.textContent = "ダウンロード";
    }
  });
})();
