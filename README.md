# Gully League — Street Cricket Championship

A responsive fictional street-cricket points table built with plain HTML, CSS, JavaScript and JSON.

## Features
- Five fictional teams and eight sample matches.
- Played, won, lost, tied, points and run difference calculated from JSON.
- Points: win = 2, tie = 1, loss = 0.
- Sort order: points descending, run difference descending, team name A–Z.
- Incomplete matches are labelled **No data** and excluded from all statistics.
- Teams with no completed matches display **no data**, not zeroes.
- Two-step visitor popup for nickname and favourite team.
- Preferences stored only in browser `localStorage`.
- Favourite team highlighted; responsive desktop and mobile layout.

## Run locally
The page uses `fetch()` to read JSON. Do not open `index.html` directly using a `file://` URL.

**VS Code Live Server**
1. Open this folder in VS Code.
2. Install the Live Server extension if needed.
3. Right-click `index.html` and choose **Open with Live Server**.

**Python**
Run `python -m http.server 5500` in this folder, then visit `http://localhost:5500`.

## Change match data
Edit `data/matches.json`, save, and refresh the page. The table recalculates without JavaScript changes. Use `null` or `""` for a missing score; do not use zero to mean missing.

Both scores must be present for a match to count. Example:
```json
{"id":9,"teamA":"tigers","teamB":"strikers","scoreA":null,"scoreB":75}
```

## Structure
```text
street-cricket-championship/
├── index.html
├── README.md
├── css/styles.css
├── js/app.js
└── data/matches.json
```

## AI tools used
- ChatGPT: assisted with planning, drafting code and reviewing the implementation.
- Add Claude Code or GitHub Copilot here only if you actually use it.

## One thing I checked and fixed myself
I checked the missing-score case: if either score is `null` or empty, the match is shown as **No data** and contributes nothing to played, won, lost, tied, points or run difference. The team without completed matches displays **no data** rather than misleading zeroes.

## Publish with GitHub Pages
1. Create a **public** repository, e.g. `street-cricket-championship`.
2. Push all project files, preserving the folder structure.
3. Open **Settings → Pages** in the repository.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then save.
6. After publishing, your URL will look like `https://YOUR-USERNAME.github.io/street-cricket-championship/`.
