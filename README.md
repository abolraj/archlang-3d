# ArchLang 3D

Write a building as plain text and explore it in 3D, right in the browser. No backend needed.

## Features

- **3D views:** whole building or single floor. Hover to isolate a floor, click to open it.
- **Stairs:** two flights with a mid-landing, and an opening in the floor above.
- **Engineer mode:** dimensions, grid, areas and schedules.
- **AI ready:** copy the built-in guide into any AI agent and describe your building.
- **Six languages:** English, فارسی, العربية, Français, Deutsch, 中文, with right-to-left layout.
- **Full screen** and responsive layout.

## Exports

| Export | Contents |
| --- | --- |
| PNG | Current camera view |
| GLB | 3D model, all floors or one |
| SVG | 2D plan, one floor or all |
| JSON | Geometry and metrics |
| CSV | Room schedule |
| HTML 2D map | Interactive offline floor plans |
| Engineering drawings | A3 sheets, printable to PDF |
| 3D viewer (HTML) | Read-only offline copy of the app |

The interface is translated. Exported documents and parser messages are in English.

Engineering drawings are for presentation, not construction.

## Getting started

Requires Node.js 20.19 or newer and pnpm.

```bash
pnpm install
pnpm dev       # development server
pnpm build     # type check and production build
pnpm preview   # serve the build
```

The **3D viewer (HTML)** export works only from a production build (`pnpm preview` or a deployed site).

## ArchLang example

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

The title is `level:name`, one `plan` per floor. The full syntax is in [`src/lib/agent-guide.md`](src/lib/agent-guide.md).

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `B` | Building view |
| `↑` / `↓` | Change floor |
| `C` | Code editor |
| `E` | Engineer mode |
| `R` | Reset camera |
| `F` | Full screen |
| `Esc` | Close menus, exit full screen |

## Deploying to GitHub Pages

Set `base: './'` in `vite.config.ts`, build, and publish the `dist` folder.

## Tech stack

React, TypeScript, Vite, Tailwind CSS, three.js and Lucide icons.

## License

[MIT](LICENSE)
