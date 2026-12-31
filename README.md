![Archlang3d](./public/archlang3d.png)

# 🏗️ ArchLang 3D

![Archlang3d](./screenshots/1.png)

**Describe a building in plain text and walk through it in 3D — right in your browser.** ✨
No backend, no sign-up, no data leaving your machine. 🔒

ArchLang 3D is a browser-based modelling tool: you write a short, human-readable description of a building, and the app turns it into an interactive 3D model, 2D plans, schedules and printable drawings. 📐➡️🏠

---

## ✨ Features

- 🧊 **3D views** — Inspect the whole building at once or a single floor. Hover a floor to isolate it, click to open it.
- 🪜 **Stairs** — Two flights with a mid-landing, plus an opening cut into the floor above.
- 📏 **Engineer mode** — Dimensions, grid, areas and schedules, all in one place.
- 🤖 **AI ready** — Copy the built-in guide into any AI agent and describe your building in natural language.
- 🌍 **Six languages** — English, فارسی, العربية, Français, Deutsch and 中文, with full right-to-left (RTL) layout support.
- 🖥️ **Full screen & responsive** — Works on desktop, tablet and mobile.

---

## 📦 Exports

| Export | Contents |
| --- | --- |
| 🖼️ **PNG** | Current camera view |
| 🧊 **GLB** | 3D model — all floors or a single one |
| 🗺️ **SVG** | 2D plan — one floor or all floors |
| 🧾 **JSON** | Geometry and metrics |
| 📊 **CSV** | Room schedule |
| 🗂️ **HTML 2D map** | Interactive, offline floor plans |
| 📄 **Engineering drawings** | A3 sheets, printable to PDF |
| 👁️ **3D viewer (HTML)** | Read-only, offline copy of the app |

> ⚠️ **Note:** The interface is translated, but exported documents and parser messages are always in English.  
> 📌 Engineering drawings are intended for presentation — **not for construction**.

---

## 🚀 Getting started

**Requirements:** [Node.js](https://nodejs.org/) 20.19 or newer and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev       # 🛠️  start the development server
pnpm build     # ✅  type check and production build
pnpm preview   # 👀  serve the production build
```

> 💡 The **3D viewer (HTML)** export only works from a production build (`pnpm preview` or a deployed site).

---

## 📝 ArchLang example

```
plan "0:Home" {
  units mm
  wall id=w_s exterior { (0,0) (8000,0) }
  wall id=w_e exterior { (8000,0) (8000,5000) }
  wall id=w_n exterior { (0,5000) (8000,5000) }
  wall id=w_w exterior { (0,0) (0,5000) }
  room id=r_live at (0,0) size 8000x5000 label "Living" uses living
  door id=d_main on w_s at 1000 width 900
  window on w_s at 4500 width 2000
  furniture sofa in r_live anchor bottom-left inset 200 size 900x2000
}
```

Each `plan` represents one floor, and its title follows the `level:name` format (for example, `0:Home`). 🏢  
The complete syntax reference lives in [`src/lib/agent-guide.md`](src/lib/agent-guide.md). 📖

---

## ⌨️ Keyboard shortcuts

| Key | Action |
| --- | --- |
| `B` | 🏢 Building view |
| `↑` / `↓` | 🔼🔽 Change floor |
| `C` | 💻 Code editor |
| `E` | 📏 Engineer mode |
| `R` | 🎯 Reset camera |
| `F` | ⛶ Full screen |
| `Esc` | ❌ Close menus, exit full screen |

---

## 🌐 Deploying to GitHub Pages

1. Set `base: './'` in `vite.config.ts`.
2. Run `pnpm build`.
3. Publish the `dist` folder.

---

## 🧰 Tech stack

[React](https://react.dev/) ⚛️ · [TypeScript](https://www.typescriptlang.org/) 🔷 · [Vite](https://vitejs.dev/) ⚡ · [Tailwind CSS](https://tailwindcss.com/) 🎨 · [three.js](https://threejs.org/) 🧊 · [Lucide](https://lucide.dev/) 🎯 icons

---

## 📜 License

[MIT](LICENSE)