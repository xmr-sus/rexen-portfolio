# ♟️ RexEn\_ — Monochrome Dark Portfolio Website

A fast, crisp monochrome developer portfolio created for **RexEn\_**.

---

## ⚡ Architecture Specifications

1. **Zero Smooth Scrolling / Zero Delay**
   - Direct instant jumping anchor navigation across all sections (`#hero`, `#dashboard`, `#projects`, `#security`, `#contact`).
   - Hardware scroll reveal delays completely removed for instant rendering.

2. **Monochrome Theme System**
   - **Background**: Pitch Obsidian Black (`#050505`).
   - **Surface & Cards**: Zinc Dark (`#0c0c0e`) with crisp silver border outlines (`#222225`).
   - **Highlights**: Pure white and subtle silver text glowing effects.

3. **High Traffic Concurrent Deployment**
   - Served strictly via Edge Static CDNs (Cloudflare Pages, Vercel, AWS CloudFront) supporting thousands of simultaneous visitors.

---

## 💻 Local Execution

1. Clone files into a directory (`index.html`, `styles.css`, `app.js`).
2. Run a standard local server:
   ```bash
   npx serve .
   ```
