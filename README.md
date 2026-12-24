# PP6 Kacky Index

Player ranking for the 75 Kacky maps of Poliest Poly 6, a PolyTrack tournament.

**Live site: https://hiksipt.github.io/PP6-Kacky-Index/**

Maps are ordered by how many players finished them. The scoring is based on the Kacky model from PolyTrack Index; the site's Methodology page lists every formula and what changed. Times come from the public PolyTrack boards. Not an official Kodub or PolyTrack ranking.

## Files

- `docs/`: the site (plain HTML, CSS and JavaScript, no build step)
- `docs/engine.js`: the scoring. `KTI.PP6` holds the new constants, `KTI.PP5` the original ones
- `docs/data.js`: the built-in snapshot
- `data/maps-full.json`: the 75 maps and their track IDs. Its order only breaks ties

## Updating the times

1. On the site, open **Update data** and follow the steps to save `pp6-boards.json`.
2. Copy that file to `data/boards.json`.
3. Run `node tools/build-data.mjs`, then `node tools/test.mjs`.
4. Commit and push `docs/data.js`.
