# StraightenCrop

A precision browser-based utility for calculating the largest centered, transparent-free crop rectangle after rotating or straightening an image.

**Live Tool:** https://zjaejae.github.io/straighten-crop/

---

## Features

- **Lock Original Ratio Mode:** Divides image width and height by $k = \cos(\theta) + \frac{\max(W, H)}{\min(W, H)} \sin(\theta)$ and snaps to the largest exact integer multiple of your aspect ratio so dimensions remain cleanly divisible.
- **Safe Exact Buffer (2–3 px):** Automatically computes a slightly inset integer-ratio resolution to prevent faint 1-pixel semi-transparent anti-aliased edge artifacts.
- **Max Area (Free Ratio) Mode:** Computes the largest axis-aligned inscribed rectangle inside the rotated boundary when preserving the original aspect ratio is not required.
- **Fine-Grained Angle Controls:** Continuous slider (`−45°` to `+45°`), direct numeric degree input, and single-row relative nudge buttons (`−0.25°`, `−0.5°`, `−1°`, `+1°`, `+0.5°`, `+0.25°`).
- **One-Click Copy Actions:** Copy individual width (`W`), individual height (`H`), or combined `W × H` dimensions for both **Max Exact** and **Safe Exact** outputs.
- **Live Schematic Preview:** Real-time visual overlay comparing the rotated image layer, usable crop frame, and empty transparent canvas.

## How It Works

When a rectangular image of width $W$ and height $H$ is rotated by an angle $\theta$ (in radians) while maintaining its original aspect ratio, the scaling factor $k$ required to keep all four corners inside the rotated frame is:

$$k = \cos\vert{}\theta\vert{} + \frac{\max(W, H)}{\min(W, H)} \sin\vert{}\theta\vert{}$$

The maximum unclipped dimensions are then $\frac{W}{k}$ and $\frac{H}{k}$, which StraightenCrop snaps down to the nearest exact integer multiple of the simplified aspect ratio.

## Project Structure

```text
straighten-crop/
├── index.html   # Main application markup
├── style.css    # Dark-mode layout, responsive grid, and schematic styling
├── script.js    # Crop geometry math, ratio snapping, clipboard helpers, and preview rendering
└── README.md    # Project documentation
