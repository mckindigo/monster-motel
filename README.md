# Monster Motel

A cozy-spooky idle tycoon. You run a run-down roadside motel that only monsters check into.

Play: [https://mckindigo.github.io/monster-motel/](https://mckindigo.github.io/monster-motel/)

## Add it to an iPhone home screen

1. Open the link in **Safari** (not Chrome).
2. Tap the **Share** button.
3. Tap **Add to Home Screen**, then Add.

It opens like an app, works in portrait, and keeps running offline after the first load.

## What's in v0.1

- Tap to clean rooms and check guests in
- Rooms pay out when guests leave, including a "while you were away" bonus (capped at 3 hours)
- Quirky guests: vampires need darkness, slimes leave goo, yetis want A/C, ghosts scare neighbors, werewolves howl at night
- Rarer monsters unlock as your star rating climbs
- Hire a ghost maid, zombie bellhop, and witch manager
- Upgrade rooms, add blackout curtains, A/C, and soundproofing
- Build swamp suites, a crypt floor, a haunted annex, and a frozen wing
- Funny one-line reviews that move your star rating
- Rebuild for a permanent earnings multiplier
- Progress saves in the browser
- Mute toggle and short sound effects

## Playing locally

No build step. Serve the folder over HTTP:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.
