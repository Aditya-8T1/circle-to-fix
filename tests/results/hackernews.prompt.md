Fix this on https://news.ycombinator.com/
Page "Hacker News", viewport 1280×800.

Problem: Logo link is hard to see on the orange bar
Element: a "Hacker News" in .hnname
Selector: b.hnname > a
Text: "Hacker News"
Box: 83×15px at x 130, y 12
Spotted: small tap target (83×15px, aim for 24px or more)
Code:
```html
<a href="news">Hacker News</a>
```
Computed styles: display: inline; font-size: 13.3333px; font-weight: 700; line-height: 12px; color: rgb(0, 0, 0); overflow: visible; text-overflow: clip

Screenshot: /tmp/ctf-dl-oTUfoW/00436d0b-bde7-48dd-8372-5212cc799410 (my marks are drawn in red)

Find this element in the source, explain the cause in one line, then fix it. Keep the change small and don't change anything I didn't mark.