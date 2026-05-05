# 3D Transform Studio

A modern, deploy-ready 3D object transformation app built with Three.js.

## Features
- **4 shapes**: Cube, Sphere, Torus Knot, Octahedron
- **Full transforms**: Translate, Rotate, Scale (uniform + non-uniform)
- **Orbit Controls**: mouse drag / pinch-to-zoom
- **Wireframe toggle**, auto-spin idle, live HUD readout
- **Keyboard shortcuts**: `R` = reset, `W` = wireframe, `S` = cycle shape
- Responsive: works on desktop and mobile

## File Structure
```
3d-transform-app/
├── index.html   — markup + CDN imports
├── style.css    — dark industrial design system
├── script.js    — Three.js scene, controls, UI logic
└── README.md
```

## Run Locally

### Option A — VS Code Live Server
1. Open the folder in VS Code
2. Install the **Live Server** extension
3. Right-click `index.html` → *Open with Live Server*

### Option B — Python HTTP server
```bash
cd 3d-transform-app
python3 -m http.server 8080
# open http://localhost:8080
```

### Option C — Node.js (npx serve)
```bash
npx serve .
```

## Deploy to GitHub Pages
1. Push the folder contents to a GitHub repository
2. Go to **Settings → Pages**
3. Source: `main` branch, root `/`
4. Your app will be live at `https://<user>.github.io/<repo>/`

> No build step required — pure HTML/CSS/JS with CDN dependencies.

## Tech Stack
| Concern | Library |
|---|---|
| 3D Rendering | Three.js r128 |
| Camera Controls | OrbitControls (Three.js addon) |
| Fonts | IBM Plex Mono + Syne (Google Fonts) |
| Build | None required |
