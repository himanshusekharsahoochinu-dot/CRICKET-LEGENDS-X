# 🏏 CRICKET LEGENDS X

A complete, dual-edition cricket game featuring a **luxury Browser Web Edition** and a **3D-Perspective Python Desktop Edition (Pygame)** with 6 international squads, full T20 match rules, stadium atmosphere, scorecards, and commentary.

---

## Project Structure

```text
CRICKET_LEGENDS_X/
├── browser/
│   ├── index.html      # Luxury home screen, setup, stadium, scorecard UI
│   ├── styles.css      # Dark-navy & championship-gold responsive design
│   ├── data.js         # 6 international teams (66 players) & delivery physics
│   └── game.js         # Complete playable Canvas cricket engine + Web Audio SFX
├── python_3d/
│   ├── main.py         # 3D-perspective Pygame desktop cricket game
│   ├── teams.py        # 6 international squads & ratings
│   ├── requirements.txt
│   └── run.bat         # One-click Windows launcher
└── README.md
```

---

## Features Included

- **6 International Teams (66 Players):** India, Australia, England, Pakistan, South Africa, and New Zealand — each with Batsmen (`BAT`), Wicketkeepers (`WK`), All-Rounders (`AR`), and Bowlers (`BOWL`).
- **3 Game Modes:** Quick Match, Champions Tournament (Semi-Final → Grand Final), and Practice Nets.
- **Full Cricket Rules:** Overs (2, 5, 10, 20), wickets, 4s & 6s boundaries, extras (Wide, No-Ball with Free Hit), Bowled, Caught, LBW, Run-Out, innings break, target chasing, CRR/RRR, and full match scorecards.
- **3D-Perspective Stadium:** Night floodlights, animated stadium crowd, 30-yard circle, 22-yard pitch, creases, stumps with flying bails, player shadows, ball swing/bounce, shot arc, and live commentary ticker.
- **Browser Extras:** Toss modal (Heads/Tails + Bat/Bowl choice), Player of the Match award, Web Audio API SFX with mute toggle, mobile-friendly touch buttons.

---

## 1. Run the Browser Edition

No build step or server is required:
1. Open `browser/index.html` directly in Chrome, Edge, Firefox, or Safari.
2. (Optional) Serve locally:
   ```bash
   cd browser
   python -m http.server 8080
   ```
   Then visit `http://localhost:8080`.

### Browser Controls
| Key / Action | Effect |
| :--- | :--- |
| `SPACE` or Click Canvas | Play Shot (batting) / Bowl Delivery (bowling) |
| `A` / `←` / `Q` | Aim Off Side |
| `S` | Aim Straight |
| `D` / `→` / `E` | Aim Leg Side |
| `W` | Toggle Lofted Shot (higher 6 power, catch risk) |
| `1` – `5` | Select Delivery (Yorker, Good Length, Bouncer, Outswinger, Leg Spin) |

---

## 2. Run the 3D Python Desktop Edition

Make sure **Python 3.10+** is installed, then:

```bash
cd python_3d
pip install -r requirements.txt
python main.py
```

On Windows, you can double-click `python_3d/run.bat`.

### Python Desktop Controls
| Key | Action |
| :--- | :--- |
| `Q` / `E` | Change Your Team (Home screen) |
| `A` / `D` | Change Opponent Team (Home) / Aim Shot (Match) |
| `W` / `S` | Adjust Overs (Home) / Toggle Loft & Straight Aim (Match) |
| `1` / `2` / `3` | Start Quick Match / Tournament / Practice Nets |
| `SPACE` | Play Shot / Bowl / Next Innings / Rematch |
| `1` – `5` | Select Delivery (when bowling) |
| `ESC` | Return Home / Quit |

---

## 3. Deploy the Browser Edition to GitHub Pages

1. Create a new GitHub repository (e.g. `cricket-legends-x`).
2. Upload the contents of this project folder.
3. Open **Settings → Pages → Branch**, select `main`, and set the folder to `/` (or copy `browser/` contents to root for a direct landing page).
4. Share your live GitHub Pages URL: `https://<your-username>.github.io/cricket-legends-x/browser/`.
