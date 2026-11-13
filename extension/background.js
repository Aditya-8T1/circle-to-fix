// Circle to Fix: starts drawing on the active tab, takes the screenshot and saves it.
// Nothing here talks to the network: the screenshot goes to the clipboard and the Downloads folder only.

async function start(tab) {
  if (!tab || !tab.id || /^(chrome|edge|about|chrome-extension|devtools):/.test(tab.url || "")) return;
  try {
    // Already on the page? Just toggle drawing.
    const [{ result: ready }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => !!window.__circleToFix });
    if (ready) {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => window.__circleToFix.toggle() });
      return;
    }
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
  } catch (e) {
    // Pages Chrome protects (the Web Store, PDFs, other extensions) can't be drawn on.
    console.warn("Circle to Fix can't run on this page:", e.message);
  }
}

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== "start-drawing") return;
  start(tab || (await chrome.tabs.query({ active: true, currentWindow: true }))[0]);
});
chrome.action.onClicked.addListener(start);

function waitForDownload(id) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (d) => {
      if (d.id !== id || !d.state || settled) return;
      if (d.state.current === "complete" || d.state.current === "interrupted") {
        settled = true;
        chrome.downloads.onChanged.removeListener(done);
        chrome.downloads.search({ id }, ([item]) => resolve(item && item.state === "complete" ? item.filename : null));
      }
    };
    chrome.downloads.onChanged.addListener(done);
    // it may already have finished before we started listening
    chrome.downloads.search({ id }, ([item]) => item && done({ id, state: { current: item.state } }));
  });
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === "capture") {
    chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: "png" }, (dataUrl) => reply({ dataUrl, error: chrome.runtime.lastError?.message }));
    return true;
  }
  if (msg.type === "save") {
    chrome.downloads.download({ url: msg.dataUrl, filename: msg.filename, conflictAction: "uniquify", saveAs: false }, async (id) => {
      if (chrome.runtime.lastError || id === undefined) return reply({ path: null });
      reply({ path: await waitForDownload(id) });
    });
    return true;
  }
  if (msg.type === "options") {
    chrome.runtime.openOptionsPage();
  }
});

// For the automated tests only.
self.__start = start;
