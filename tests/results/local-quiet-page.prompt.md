Fix this on http://localhost:4321/
Page "Pricing", viewport 390×760 (phone size).

Problem: Text overflows the Buy button on phone
Element: button.buy "Buy now today" in .card
Selector: div.card:nth-of-type(1) > button.buy
Text: "Buy now today"
Box: 60×25px at x 40, y 109
Spotted: content overflows its box (95px of content in 58px)
Code:
```html
<button class="buy">Buy now today</button>
```
Computed styles: display: inline-block; width: 60px; height: 25px; padding: 4px 8px; font-size: 13.3333px; font-weight: 400; color: rgb(0, 0, 0); background-color: rgb(255, 255, 255); border: 1px solid rgb(187, 187, 187); border-radius: 6px; overflow: visible; white-space: nowrap; text-overflow: clip

Screenshot: /tmp/ctf-dl-oTUfoW/20e6e730-1241-4ea8-9b44-3c7798c2d241 (my marks are drawn in red)

Find this element in the source, explain the cause in one line, then fix it. Keep the change small and don't change anything I didn't mark.