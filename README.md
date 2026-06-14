# Ilya Voss Portfolio

A modern, motion-rich landing page for a fictional software and AI engineer portfolio.

The site is a dependency-free static build: semantic HTML, custom CSS, and vanilla JavaScript with a native WebGL background field. It includes responsive layouts, scroll reveals, magnetic CTAs, mobile navigation, and reduced-motion handling.

## Preview

Run a local static server from this directory:

```bash
npm run dev
```

Then open:

```text
http://localhost:4173
```

## Structure

```text
.
├── index.html
├── styles.css
├── app.js
├── package.json
└── README.md
```

## Notes

- No build step is required.
- The WebGL canvas gracefully hides if WebGL or reduced-motion settings require it.
- The page is suitable for GitHub Pages, Netlify, Vercel static hosting, or any basic web server.
