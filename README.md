# Grove

SQE1 revision app: recall cards, deadline and tax practice, and a question bank. Static files, no build step, served by GitHub Pages.

- `index.html`: the app and the cards
- `tired.html`: Tired mode
- `qbank1.js` to `qbank8.js`: the question bank
- `sw.js`: offline support

**When you change a file**, raise `V` in `sw.js`. If you changed a `qbank` file, also set `QV` in `index.html` to the same number. Without this, installed copies keep the old version.

Progress lives in the browser under `grove-v1`. To change what syncs, see `mergeState` in `index.html`.
