# Sears Tower – model dimensions

The Sears Tower from the Robot Race track model on its own, with its build dimensions and a ruler.
Made for iPad first; works on phones and computers.

Open `index.html` (one file, works offline) or the GitHub Pages site.

- **Tap a part** (the start): tap the base, any tube or the antennas to see only that part's sizes.
  The **Sizes** button switches to all the sets that are on in the menu (labels move apart so they don't cover each other).
- **Remembers everything**: view, camera, units, selected part, hidden dimensions, ruler measurements, open menu.
- **Updates itself**: `version.json` holds the build id; the page checks it on open, when you come back to it,
  and every 2 minutes, and reloads when GitHub has a newer version.
- **Dimensions menu**: units (mm, cm, inches, ft + in), dimension sets (base, height to each step,
  top of each step, step to step, antennas, tower plan), and every single dimension.
- **Tap a dimension label** on the tower to hide it; tap its faded label to bring it back.
- **Info**: every dimension in one list.
- **Ruler**: tap two points; it snaps to corners and edges.
- **Views**: 3D, Front, Side, Top, Flat (no perspective), Fit.

Sizes: one tube is 138 mm square (150 mm per model unit × 0.92). The base is the 422.3 mm square
plate, without the two small blocks on its sides. Steps end at 50, 66 and 90 floors; the roof at 110.

To rebuild after editing `src/`: `npm install` then `python3 build.py` (writes `dist/`; copy to the root).
