# Circle to Fix

A Chrome extension: circle a problem on any web page and get a ready prompt for your coding agent. The prompt has the element's code, its selector, your note and a marked-up screenshot. No more "the second card, no, the other button".

![Before and after: a real bug in Auto Rally found and fixed with Circle to Fix](tests/real-bug/before-after.png)

## Install (two minutes, no store needed)

1. Download this repo (Code → Download ZIP) and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode** (top right).
3. Click **Load unpacked** and pick the `extension` folder.
4. Optional: pin the icon from the puzzle-piece menu.

If the shortcut does nothing (another app may own it), set your own at `chrome://extensions/shortcuts`. The toolbar icon always works.

It works in any Chromium browser (Chrome, Edge, Brave, Arc).

## Use

1. Press **Ctrl + Shift + Y (Cmd + Shift + Y on Mac)** (or click the icon) on any page.
2. Circle the problem. **B** switches to a box, **A** to an arrow, **C** back to a circle. The element it found gets a dashed outline.
3. Type what's wrong in the note box.
4. Click **Copy prompt** (or press **Ctrl + Enter**) and paste it into Claude Code, Cursor or any chat.

Draw again to add more marks; they're numbered and all go into one prompt. **Ctrl + Z** undoes, **Esc** closes. **Copy image** puts the screenshot on the clipboard for chat apps that take images.

## What the prompt contains

```
Fix this on http://localhost:4176/
Page "Auto Rally", viewport 320×640 (phone size).

Problem: On a small phone this row runs off both sides...
Element: div.glass "Best · 3 laps no time yet" in .flex
Selector: div.glass.flex
Text: "Best · 3 laps no time yet"
Box: 238×48px at x 124, y 348
Spotted: sticks out past the right edge of the 320px viewport
Code:
  <div class="glass flex h-12 items-center gap-2 rounded-xl px-4 whitespace-nowrap" ...>...</div>
Computed styles: display: flex; width: 237.781px; white-space: nowrap; ...

Screenshot: C:\Users\you\Downloads\circle-to-fix\localhost_2026-11-13_233512.png (my marks are drawn in red)

Find this element in the source, explain the cause in one line, then fix it. ...
```

- **The element under your drawing.** It samples the area you circled and picks the element whose box matches it best. It prefers the button or link over a same-sized wrapper. An arrow picks what it points at.
- **Code and selector.** The element's HTML (trimmed), a selector that is unique on the page, and the computed styles that matter.
- **React or Vue component name**, when the site is a development build.
- **Spotted:** checks it runs for you. These cover content that overflows or is cut off, elements past the edge of the screen, sideways page scrolling, low text contrast (WCAG), tap targets under 24 px, and broken images or images without alt text.
- **Screenshot** with your marks, saved to `Downloads/circle-to-fix/`. The prompt includes the full path, so an agent on your computer can open it.

The options page (right-click the icon → Options) has the pen colour, a switch for saving screenshots, and your last 10 prompts with **Copy again**.

## Privacy

It sends nothing to any server.
- No network permission at all: `activeTab`, `scripting`, `downloads` and `storage` only.
- The extension's pages have `connect-src 'none'`.
- No code that fetches, beacons or opens sockets.
- It only touches a tab when you press the shortcut or click the icon.

The test log shows zero requests while it is used.

## Files

```
extension/        the extension (load this folder)
  manifest.json   permissions and the Ctrl+Shift+Y shortcut
  background.js   starts drawing, takes the screenshot, saves it
  content.js      drawing layer, element finder, checks, prompt builder
  options.html/js settings and recent prompts
tests/
  sites.cjs       loads the extension in Chromium and uses it on 5 live sites plus a quiet local page
  real-bug.cjs    the before/after on Auto Rally
  results/        screenshots and the exact prompts from each site
  real-bug/       before, after and both prompts
REPORT.md         what was tested and the bug it fixed
```

## Licence

Copyright © 2026 Aditya Tomar. All rights reserved.

This repository is public so the work can be viewed as part of my portfolio. It is not open source: please don't copy, reuse or resubmit it without my permission. Details are in [LICENSE](LICENSE). Third-party parts keep their own licences.
