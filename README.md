# Pixel Goal

`index.html` is the whole game. California high schools and the college list are built into it.

## Upload
Put everything in this folder at the top of the repository (`index.html`, `service-worker.js`, `data/`, `tools/`, `.github/`).
Uploading only `index.html` also works. You then lose only the offline page and extra states.

## Add more schools
- **All California public high schools:** on GitHub open Actions, "Build school data", Run workflow. It downloads the state directory and updates `data/`.
- **Other states:** download the NCES public school directory (CCD) yourself, because NCES asks you to accept its data agreement. Save the school file as `tools/raw/ccd.csv`, then run the same action. Private schools: `tools/raw/pss.csv`. School locations: `tools/raw/geo.csv`.

Schools that come only from a directory are marked "Not verified". They are left out of competitions until a soccer team is confirmed, but you can still pick one and play it as a simulated program.

To confirm a school, add a row to `tools/sources/ca-programs.csv` with its source, then run the action.

## What is real and what is estimated
- Real: school names, sections, verified leagues and conferences. Sources are in `tools/sources/provenance.json`, coverage in `data/report.json`.
- Estimated: strength, coaches, facilities, most colors, venues, and league groups marked simulated.
- Invented: every player.

## Add sounds
1. Put your audio files in `sounds/`. MP3 works on every iPhone. OGG needs a recent iOS version.
2. List them in `sounds/pack.json`, for example `{"files": ["crowd.mp3", "crowd-college.mp3", "goal-1.mp3", "goal-2.mp3"]}`.

The first word of the name is what the sound is for:

| Name | Used for |
|---|---|
| crowd | background crowd, loops |
| tension | extra crowd layer during attacks, loops |
| goal, concede | your goal, their goal |
| miss, groan | near miss or big save, other bad moments |
| whistle, kick, tackle, net, post | match effects |
| rain, snow | weather, loops |

Add `-school`, `-college`, `-pro` or `-top` to use a file only at that level. Add `-1`, `-2` and so on for more versions, up to four, and the game will not repeat one twice in a row. Anything missing keeps the built-in sound. If you replace a file, give it a new name, because phones keep the old one for offline play.

## Add team logos
Only add logos you have permission to use.

1. Put a small PNG with a transparent background in `logos/`, for example `logos/windsor.png`. About 64 to 128 pixels is plenty.
2. List it in `logos/pack.json` by team id: `{"logos": {"ca-windsor": "windsor.png"}}`.

Team ids are the first value in each row of the files in `data/`, such as `ca-windsor`, `ca-cardinal-newman`, `ca-montgomery`, `ca-maria-carrillo`, `ca-rancho-cotate` and `ca-ukiah`. Logos load only when a team is on screen, and stay available offline after that. Teams without a file use the game's own drawing, which is not an official logo.
