# Jose Garcia — Professional Portfolio V2

Personal portfolio and technical case study hub for **Jose Garcia**, Computer Engineer specializing in **Solutions Engineering**, **Sales Engineering**, and **Technical Consulting**.

🌐 **Live Website**: [garciabel212.github.io/About-Me](https://garciabel212.github.io/About-Me/)

---

## 🛠️ Architecture & Tech Stack

- **Framework**: React 19 + TypeScript + Vite 8
- **Styling**: Tailwind CSS + Custom Design System tokens (editorial clamp typography, glassmorphism, luminous radial gradients)
- **Animation**: Framer Motion + RAF lerp magnetic buttons + mouse parallax
- **Routing**: React Router DOM (HashRouter for seamless GitHub Pages compatibility)
- **Deployment**: GitHub Actions workflow (`.github/workflows/deploy.yml`) targeting GitHub Pages

---

## 🚀 Key Case Studies

1. **Service Map Planner**: Field-service operations platform designed and built for biomedical hardware technicians to map 150+ customer institutions across multi-state territories, track warranties, and optimize travel logistics.
2. **Scale Garage Studio**: Browser-based interactive 3D configurator engineered in WebGL / Three.js for scale-model collectors and diorama builders, featuring real-time parametric geometry and direct STL export for 3D printing.
3. **Enterprise Multi-Site Hardware & OS Rollout**: Deployment and standardization of 150+ specialized book and document scanning workstations across major academic, government, and healthcare institutions.

---

## 💻 Local Development

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Run TypeScript typecheck & production build
npm run build
```

### Checks

```bash
# Lint and unit tests
npm run lint
npm test

# The landing in a real browser: builds the site, then uses it in Chrome the way a visitor would
npm run test:browser

# The same in all 20 window sizes instead of 5
npm run test:browser:all

# How smoothly the landing scrolls: measures and prints, and never fails
npm run test:browser:timing
```

The browser checks ([`tests/browser`](tests/browser)) cover what unit tests cannot see: that every part fits the window and can be read, that links, Tab, Space and find in page lead to something visible, and that switching modes, resizing or coming back keeps your place. They use the Chrome that is already installed. A failure names the window size and what went wrong, and leaves pictures in `test-results/`. For one group or one window, build once and name it: `npx playwright test keyboard`, or `npx playwright test -g 1280x600`.

Every pull request runs lint, the unit tests, the build and the browser checks ([`ci.yml`](.github/workflows/ci.yml)), and walks through every part in Firefox and WebKit (Safari's engine) too. To do that on your own computer, first download Playwright's copies of those two:

```bash
npx playwright install firefox webkit
npx playwright test --project=firefox --project=webkit
```

---

## 📄 License

MIT License © 2026 Jose Garcia
