Fix this on https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow
Page "overflow CSS property - CSS | MDN", viewport 1280×800.

Problem: Heading wraps badly on narrow screens
Element: h1 "overflow CSS property" in .layout__header
Selector: h1
Text: "overflow CSS property"
Box: 689×50px at x 288, y 205
Code:
```html
<h1><code>overflow</code> CSS property</h1>
```
Computed styles: display: block; width: 689px; height: 50px; margin: 16px 0px; font-size: 40px; font-weight: 400; line-height: 50px; color: rgb(0, 0, 0); overflow: visible; text-overflow: clip

Screenshot: /tmp/ctf-dl-oTUfoW/fd4bbe24-020c-4028-a402-f8657ba251b5 (my marks are drawn in red)

Find this element in the source, explain the cause in one line, then fix it. Keep the change small and don't change anything I didn't mark.