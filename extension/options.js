const DEFAULTS = { color: "#e5484d", save: true, styles: true };

chrome.storage.sync.get(DEFAULTS, (s) => {
  for (const k of ["save", "styles"]) {
    const el = document.getElementById(k);
    el.checked = s[k];
    el.addEventListener("change", () => chrome.storage.sync.set({ [k]: el.checked }));
  }
  const c = document.getElementById("color");
  c.value = s.color;
  c.addEventListener("change", () => chrome.storage.sync.set({ color: c.value }));
});

document.getElementById("shortcuts").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
});

chrome.storage.local.get({ history: [] }, ({ history }) => {
  const box = document.getElementById("history");
  if (!history.length) {
    box.innerHTML = '<p class="empty">Nothing yet. Prompts you copy show up here.</p>';
    return;
  }
  for (const h of history) {
    const item = document.createElement("div");
    item.className = "item";
    item.innerHTML = "<div><span></span><button>Copy again</button></div><pre></pre>";
    item.querySelector("span").textContent = `${new Date(h.at).toLocaleString()} · ${h.url}`;
    item.querySelector("pre").textContent = h.prompt;
    const btn = item.querySelector("button");
    btn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(h.prompt);
      btn.textContent = "Copied ✓";
      setTimeout(() => (btn.textContent = "Copy again"), 1500);
    });
    box.append(item);
  }
});
