# PP6 Kacky Index

Player ranking for the 75 Kacky maps of Poliest Poly 6, a PolyTrack tournament.

**Live site: https://hiksipt.github.io/PP6-Kacky-Index/**

Maps are ordered by how many players finished them. The scoring is based on the Kacky model from PolyTrack Index; the site's Methodology page lists every formula and what changed. Times come from the public PolyTrack boards. Not an official Kodub or PolyTrack ranking.

## Files

- `src/`: the site's source (plain HTML, CSS and JavaScript)
- `docs/index.html`: the live site, built from `src/` into one file with `node tools/build.mjs`
- `src/engine.js`: the scoring. `KTI.PP6` holds the new constants, `KTI.PP5` the original ones
- `src/data.js`: the built-in snapshot
- `src/bookmark.js`: the bookmark button that reads the boards
- `data/maps-full.json`: the 75 maps and their track IDs. Its order only breaks ties

## Updating the times

For yourself: open **Update data** on the site and follow the steps. It uses a bookmark button on the PolyTrack page, because PolyTrack's server only answers its own game page.

For everyone (site owner):

1. Update the site as above and press **Save data file**.
2. Double-click `Publish new times.cmd`. It takes the newest `pp6-boards.json` from Downloads, checks it, rebuilds the snapshot, runs the tests and pushes.
