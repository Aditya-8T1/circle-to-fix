Fix this on https://bill-book-jade.vercel.app/
Page "Bill Book", viewport 390×760 (phone size).

Problem: This button's label is cut off on small phones
Element: button.inline-flex "Try with a sample shop" in .flex
Selector: div.flex.flex-col:nth-of-type(1) > button.inline-flex.shrink-0
Text: "Try with a sample shop"
Box: 210×44px at x 33, y 270
Code:
```html
<button data-slot="button" data-variant="outline" data-size="lg" class="inline-flex shrink-0 items-center justify-center gap-2 font-medium whitespace-no…"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sparkles" aria-hidden="true">…</svg> Try with a sample shop</button>
```
Computed styles: display: flex; width: 209.844px; height: 44px; padding: 0px 16px; font-size: 15px; font-weight: 500; line-height: 22.5px; color: rgb(31, 26, 23); background-color: rgb(244, 243, 241); border: 1px solid rgb(228, 223, 217); border-radius: 12px; overflow: visible; white-space: nowrap; text-overflow: clip; flex: 0 0 auto; gap: 8px

Screenshot: /tmp/ctf-dl-oTUfoW/e60e246b-57a2-4bbb-a181-6b31600075cb (my marks are drawn in red)

Find this element in the source, explain the cause in one line, then fix it. Keep the change small and don't change anything I didn't mark.