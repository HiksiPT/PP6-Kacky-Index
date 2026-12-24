# PP6 Kacky Index

Player ranking for the 75 Kacky maps of Poliest Poly 6, a PolyTrack tournament.

**Live site: https://hiksipt.github.io/PP6-Kacky-Index/**

Maps are ordered by how many players finished them. The scoring is based on the Kacky model from PolyTrack Index; the site's Methodology page lists every formula and what changed. Times come from the public PolyTrack boards. Not an official Kodub or PolyTrack ranking.

## Files

- `src/`: the site's source (plain HTML, CSS and JavaScript)
- `docs/index.html`: the live site, built from `src/` into one file with `node tools/build.mjs`
- `src/engine.js`: the scoring. `KTI.PP6` holds the new constants, `KTI.PP5` the original ones
- `src/data.js`: the built-in snapshot
- `src/bookmark.js`: the updater that reads the boards, as a userscript and a bookmark
- `data/maps-full.json`: the 75 maps and their track IDs. Its order only breaks ties

## Updating the times

For everyone (site owner): double-click `Publish new times.cmd`. It reads the 75 boards from the official PolyTrack page in a hidden Edge window, checks them, rebuilds the site, runs the tests and pushes. It needs Node 22 or newer.

`tools/daily.cmd` does the same without a window, for Windows Task Scheduler. The result of its last run is in `last-publish.log`.

For yourself: open **Update data** on the site. It uses a small Tampermonkey script, `docs/pp6-updater.user.js`.
