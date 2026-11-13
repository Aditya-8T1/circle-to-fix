# Project 11: Circle to Fix. Report

**What it is:** a Chrome extension (Manifest V3). Press Ctrl+Shift+Y, circle a problem, type a note, and one click copies a prompt your coding agent can act on. The prompt includes the element's code, a unique selector, computed styles, automatic checks and a marked-up screenshot.

## What to build: all five done

| Feature | How |
|---|---|
| A keyboard shortcut that starts drawing mode | `Ctrl+Shift+Y` (changeable at `chrome://extensions/shortcuts`), or click the toolbar icon. |
| Draw a circle, box or arrow over any page | Freehand circle, box and arrow on a full-page layer. `C` / `B` / `A` switch tools, `Ctrl+Z` undoes, `Esc` closes. Several marks are numbered and go into one prompt. |
| Find the page element under your drawing | It samples the circled area and scores each element by how well its box matches the drawing. Near-ties go to the smaller element, and a wrapper around a single link or button gives way to that link or button. An arrow picks what it points at. The element it found gets a dashed outline. |
| Take a screenshot | The visible tab, with your marks and with the extension's own UI hidden. It is saved to `Downloads/circle-to-fix/`, its path goes in the prompt, and **Copy image** puts it on the clipboard. |
| A note box, then one click copies the full prompt | One note per mark. **Copy prompt** (or `Ctrl+Enter`) copies the whole thing and confirms with "Prompt copied ✓". |

**Extras:**
- **Spotted checks.** Overflowing or cut-off content, elements past the screen edge, sideways scrolling, low contrast, small tap targets, and broken images or missing alt text.
- **Component name.** React or Vue component names on development builds.
- **Recent prompts.** The last 10 prompts on the options page.
- **Phone-friendly toolbar and panel.**

## Done when

| Check | Result | Evidence |
|---|---|---|
| It works on 5 different websites | ✅ | **GitHub, Hacker News, MDN, react.dev and Bill Book (phone size)**, plus a local page. Each test loaded the real extension in Chromium and drew with the real mouse (circle, box or arrow). It then typed a note and copied the prompt. On every site it picked the intended element, kept the note, and put the element's code and the screenshot path in the prompt. See [`tests/results/`](tests/results) for each site's screenshot, prompt and summary. |
| The copied prompt includes the element's code and your note | ✅ | Every prompt has `Problem: <note>` and an `html` code block with the element. Examples: [GitHub](tests/results/github.prompt.md), [Bill Book](tests/results/bill-book.prompt.md), [Hacker News](tests/results/hackernews.prompt.md). |
| Use it to fix a real bug in one of your own projects, before and after | ✅ | See below. |
| It sends nothing to any server | ✅ | **Permissions:** only `activeTab`, `scripting`, `downloads` and `storage`, with no host access. **CSP:** extension pages are locked to `connect-src 'none'`. **Code:** zero `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` or `EventSource` calls in the extension. **Live:** on a quiet local page with no scripts of its own, using the extension end to end made **0 network requests**. |

## The real bug: Auto Rally's title screen on a small phone

I used it on my own game, [Auto Rally](https://auto-rally.vercel.app), at 320 px wide (a small Android phone). The row with **Garage** and **Best time** ran off both edges of the screen.

![before and after](tests/real-bug/before-after.png)

1. **Circled it** and wrote the note: "On a small phone this row runs off both sides: Garage is cut on the left and the best time on the right."
2. **The copied prompt** ([before.prompt.md](tests/real-bug/before.prompt.md)) named the element (`div.glass "Best · 3 laps no time yet"`) and gave its code. That code includes `whitespace-nowrap`, and the check flagged it on its own: *"Spotted: sticks out past the right edge of the 320px viewport"*.
3. **The coding agent** pasted the prompt and found the cause in one step. The row is a flex row that doesn't wrap, and the chip can't break its text, so the two chips need about 355 px in a 320 px screen. The fix was one class: `flex-wrap` on the row (`src/App.tsx`, Auto Rally commit `1d4024f`).
4. **After** ([after.prompt.md](tests/real-bug/after.prompt.md)): Garage and the best time each fit on their own line. Circling the same chip again reports no problems.

Using it on a phone-sized screen also caught a bug in the extension itself: its own panel was too wide at 320 px. That's fixed, and both screenshots above show the corrected panel.

## Honest limits

- **The shortcut was not tested automatically.** The tests start drawing the same way the toolbar button does, because a headless test can't press a browser-level shortcut. In a normal Chrome, Ctrl+Shift+Y runs that same function.
- **Test-only access.** The test copy adds host access so it can start without a click. The real extension asks for no host access.
- **Unreachable places.** It can't draw on Chrome's own pages (`chrome://`, the Web Store) or inside cross-origin iframes. Those are browser rules.
- **Wikipedia.** It passed on Wikipedia too, in an early run, but Wikipedia then rate-limited the test machine, so the final run uses react.dev instead.

## Run the tests

```bash
node tests/sites.cjs                                           # 5 live sites + local page
node tests/real-bug.cjs before "https://auto-rally.vercel.app/?norender"
```
