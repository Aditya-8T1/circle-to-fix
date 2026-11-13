Fix this on https://react.dev/learn
Page "Quick Start – React", viewport 1280×800.

Problem: Heading needs more space above it
Element: h1.mdx-heading "Quick Start" in .max-w-4xl
Selector: h1.mdx-heading.mt-0
Text: "Quick Start"
Box: 864×50px at x 368, y 122
Code:
```html
<h1 class="mdx-heading mt-0 text-primary dark:text-primary-dark -mx-.5 break-words text-5xl…">Quick Start<a href="#undefined" aria-label="Link for this heading" title="Link for this heading" class="mdx-header-anchor hidden"><svg width="1em" height="1em" viewBox="0 0 13 13" xmlns="http://www.w3.org/2000/svg" class="text-gray-70 ms-2 h-5 w-5">…</svg></a></h1>
```
Computed styles: display: block; width: 864px; height: 50px; padding: 0px 40px 0px 0px; font-size: 40px; font-weight: 700; line-height: 50px; color: rgb(35, 39, 47); border: 0px solid rgb(229, 231, 235); overflow: visible; text-overflow: clip

Screenshot: /tmp/ctf-dl-oTUfoW/2f7cc803-575e-4987-81b4-97c8a4d8b5f3 (my marks are drawn in red)

Find this element in the source, explain the cause in one line, then fix it. Keep the change small and don't change anything I didn't mark.