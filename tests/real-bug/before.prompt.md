Fix this on http://localhost:4176/?norender
Page "Auto Rally", viewport 320×640 (phone size).

Problem: On a small phone this row runs off both sides: Garage is cut on the left and the best time on the right.
Element: div.glass "Best · 3 laps no time yet" in .flex
Selector: div.glass.flex
Text: "Best · 3 laps no time yet"
Box: 238×48px at x 124, y 348
Spotted: sticks out past the right edge of the 320px viewport
Code:
```html
<div class="glass flex h-12 items-center gap-2 rounded-xl px-4 whitespace-nowrap" data-testid="best-chip"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-trophy size-4 text-yellow" aria-hidden="true">…</svg><span class="text-sm text-cream/70">Best · 3 laps</span><span class="font-display tnum text-xl font-bold">no time yet</span></div>
```
Computed styles: display: flex; width: 237.781px; height: 48px; padding: 0px 16px; font-size: 16px; font-weight: 400; line-height: 24px; color: rgb(255, 244, 220); background-color: rgba(23, 19, 31, 0.62); border: 0px solid rgb(226, 210, 171); border-radius: 18.4px; overflow: visible; white-space: nowrap; text-overflow: clip; gap: 8px

Screenshot: /tmp/playwright-artifacts-n5Yk9z/9b274a98-c377-4442-b9f7-5d5326a0674a (my marks are drawn in red)

Find this element in the source, explain the cause in one line, then fix it. Keep the change small and don't change anything I didn't mark.