# Tour Bus

**Play it now: https://code.rajeevan.dev/TourBus/**

A relaxed sightseeing ride in the browser, for phones, tablets and computers. Steer an orange bus, collect hearts, pick a road at each fork and find all the sights. There is no timer and nothing to lose.

- 122 countries with 624 sights, picked on a world map or by the "Surprise me" button
- Tap a glowing sight to stop, look around, and read about it or have it read aloud
- Stamps in a passport for every sight you visit
- Start at the beginning or at any fork
- English, Dutch and German
- Free, without ads or accounts. Progress stays on your own device

## Install it

The game is a web app (PWA), so it can live on the home screen and open full screen, also without internet.

- **Android, Windows, Mac, Linux (Chrome or Edge):** open the link and press **Install** on the start screen, or choose Install in the browser menu.
- **iPhone and iPad (Safari):** open the link, tap Share, then **Add to Home Screen**.

An installed game updates by itself when there is internet. Versions up to 1.9 also came as an Android app. That app is no longer made, and its stamps do not move to the browser version.

## Build

The game is JavaScript with three.js, in `web/`. You need Node 20 or newer.

```
cd web
npm install
npm run build     # writes the game to web/dist
npx serve dist    # play it on your own computer
```

`dist/index.html` holds the whole game. The files next to it make it installable: the manifest, the icons and `sw.js`, which keeps the game on the device. They come from `web/src/app/`. After changing `icon.svg` there, run `node tools/icons.mjs`.

## Test

`npm test` drives every route on every map in Chrome (`npm test -- india,france` checks some maps, `web/tools/ride-all.sh id id ...` runs them side by side). `npm run postcards -- france` retakes the passport photos of a map. `node tools/tour.mjs out-dir france` makes a contact sheet of a map, `node tools/map-shots.mjs out-dir egypt france` photographs the world map and a trip, and `node tools/check-models.mjs` looks for broken landmarks. `npm run test:offline` checks installing, playing without internet, updating and the back button. All expect Chrome at `/usr/bin/google-chrome`.

## Releases

Create a release on GitHub with a new version as its tag, such as `v2.0`. That puts this version online. An ordinary push does not, and neither does a pre-release.

`.github/workflows/release.yml` notices the release and starts `.github/workflows/pages.yml`, which builds the game and puts it on GitHub Pages. You can also start "Online version" by hand under Actions, for example to go back to an older version.

This needs one setting, once: Settings, Pages, Source: **GitHub Actions**. With "Deploy from a branch", every push replaces the game with this page.

## Languages

The game speaks English, Dutch and German. It starts in the language of the phone, and the start screen has a button for each language.

- `web/src/lang/ui.js` holds the buttons and messages.
- `web/src/lang/nl.txt` and `de.txt` hold the names and information of every place, one line each. The English texts are in the maps themselves.

`node tools/check-text.mjs` (in `web/`) lists missing translations, and `--numbers` compares the numbers with the English text. `node tools/dump-text.mjs` prints all English texts. `node tools/language-shots.mjs out-dir de` photographs every screen and lists texts that do not fit. For a new language, add its texts to `ui.js`, add a file like `nl.txt`, and load it in `web/src/i18n.js`.

## World map

`web/src/atlas.js` draws the flat world map with a flag for every destination and drives the bus to the flag you tap. Flags and positions are listed in `web/src/places.js`. Run `node tools/worldmap.mjs` after changing that list. It redraws the borders (`worldmap.json`) and the flags (`flags.webp`).

## Sights

A sight glows when the bus comes near. Driving past does nothing. Tapping it stops the bus, turns the camera, shows the information and stamps the passport. The cross closes the information, so you can look around, and a button brings it back. The Listen button reads it aloud (`web/src/voice.js`) with the voices of the browser and the device.

## Add a destination

The quick way is a `country({...})`, as in `web/src/countries/one.js`: a name, a flag, a landscape and five sights in the order start, left road, right road, middle, finish. The ride, fork, scenery and gates follow by themselves. `countries/make.js` lists the options. `countries/parts.js` and `countries/shapes.js` hold the building blocks for landmarks (towers, churches, pagodas, volcanoes, waterfalls, animals).

Put each sight in its real surroundings with `by: 'river town'`. The words are explained in `countries/settings.js`. Use `at: 'water'` for sights in the sea.

For a longer map with its own roads, copy `web/src/locations/egypt.js`. Its comments explain the basics, and `climbs` sets the ups and downs of the road. Landmarks for those live in `web/src/landmarks*.js`.

Either way, give every sight an `id` that no other map uses, list the map in `web/src/locations/index.js` and `web/src/places.js`, run `node tools/worldmap.mjs`, add its texts to `web/src/lang/`, then build, run `npm run postcards -- your-map`, and build again. New trees and roadside things go in `web/src/props.js`, and music themes in `web/src/audio.js`.

## Good to know

The game was first called Heart Bus. Progress is stored in the browser under `heart-bus`. Keep that name, or players lose their stamps.

Fonts: Lilita One and Nunito (SIL Open Font License). three.js is MIT licensed. Country borders: Natural Earth (public domain). Flags: flag-icons (MIT).
