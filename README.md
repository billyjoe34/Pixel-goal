# Pixel Goal

`index.html` is the whole game. California high schools and the college list are built into it.

## Upload
Put everything in this folder at the top of the repository (`index.html`, `service-worker.js`, `README.md`, `ROADMAP.md`, `SOUND_CREDITS.md`, `data/`, `sounds/`, `logos/`, `tools/`, `.github/`).
Uploading only `index.html` also works. You then lose the recorded sounds, the offline page and extra states.

## Add more schools
- **All California public high schools:** on GitHub open Actions, "Build school data", Run workflow. It downloads the state directory and updates `data/`.
- **Other states:** download the NCES public school directory (CCD) yourself, because NCES asks you to accept its data agreement. Save the school file as `tools/raw/ccd.csv`, then run the same action. Private schools: `tools/raw/pss.csv`. School locations: `tools/raw/geo.csv`.

Schools that come only from a directory are marked "Not verified". They are left out of competitions until a soccer team is confirmed, but you can still pick one and play it as a simulated program.

To confirm a school, add a row to `tools/sources/ca-programs.csv` with its source, then run the action.

## What is real and what is estimated
- Real: school names, sections, verified leagues and conferences. Sources are in `tools/sources/provenance.json`, coverage in `data/report.json`.
- Estimated: strength, coaches, facilities, most colors, venues, and league groups marked simulated.
- Invented: every player, and every professional club, league name and cup. Countries, cities and flags are real.

## Where things are saved
Careers are kept in the browser under `pixel_goal_career_v1`, the World Cup under `pixel_goal_wc_v1`, any other tournament under `pixel_goal_cup_v1`, and the last Exhibition choices under `pixel_goal_exhibition_v1`. Custom tournaments use `pixel_goal_custom_v1`, Road to glory `pixel_goal_road_v1`, and records from the extra modes `pixel_goal_extra_v1`. None of them changes a career.

## Sounds

The game's sounds are in `sounds/` and listed in `sounds/pack.json`. Where each one came from is in `SOUND_CREDITS.md`.

- To swap a sound, replace the MP3 that has the same name, then change `pixel-goal-sounds-2` to a new number in `service-worker.js` so phones fetch it again.
- `hits.mp3` holds every short sound in one strip. Its cut points are in `pack.json`. `tools/make_sounds.py` builds all of it from the original recordings.
- If a file is missing the game uses a built-in sound instead.
- Opening `index.html` straight from a folder plays the built-in sounds only. The recordings need the website.

## Add team logos
Only add logos you have permission to use.

1. Put a small PNG with a transparent background in `logos/`, for example `logos/windsor.png`. About 64 to 128 pixels is plenty.
2. List it in `logos/pack.json` by team id: `{"logos": {"ca-windsor": "windsor.png"}}`.

Team ids are the first value in each row of the files in `data/`, such as `ca-windsor`, `ca-cardinal-newman`, `ca-montgomery`, `ca-maria-carrillo`, `ca-rancho-cotate` and `ca-ukiah`. Logos load only when a team is on screen, and stay available offline after that. Teams without a file use the game's own drawing, which is not an official logo.
