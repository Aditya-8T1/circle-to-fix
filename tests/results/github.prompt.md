Fix this on https://github.com/microsoft/playwright
Page "GitHub - microsoft/playwright: Playwright is a framework for Web Testing and Automation. It allows testing Chromium, Firefox and WebKit with a single API. · GitHub", viewport 1280×800.

Problem: Repo name should be bigger than the owner name
Element: a.color-fg-default "playwright" in .mr-2
Selector: a.color-fg-default
Text: "playwright"
Box: 103×24px at x 64, y 190
Code:
```html
<a class="color-fg-default prc-Link-Link-9ZwDx" data-component="Link" data-testid="repo-name-link" href="/microsoft/playwright" data-discover="true">playwright</a>
```
Computed styles: display: inline; font-size: 20px; font-weight: 600; line-height: 30px; color: rgb(31, 35, 40); overflow: visible; white-space: nowrap; text-overflow: clip

Screenshot: /tmp/ctf-dl-oTUfoW/52d3c18f-179d-4179-a759-6276459c0d03 (my marks are drawn in red)

Find this element in the source, explain the cause in one line, then fix it. Keep the change small and don't change anything I didn't mark.