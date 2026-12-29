# Spudnik

[Take a potato for a spin](https://amirparsadd.github.io/space-potato/).

Drag to rotate. Scroll or pinch to zoom. Select **Grate potato** and drag back and forth to send the shreds into space. Each potato is replaced automatically.

The arrow keys work in both modes. Use + and − to zoom, Home to reset and Escape to leave the grater. Sound is optional.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Run `npm run build` for a static site in `dist`. Pushes to main publish to GitHub Pages.

The WebGL 2 scene runs in Three.js. The mesh and skin maps are precomputed, so Python is optional. To regenerate them, install NumPy, SciPy and Pillow and run `python3 tools/bake.py` from the project root. The [space background prompt](tools/backdrop.md) is included. Web Audio synthesizes the ambience and grating sounds locally.
