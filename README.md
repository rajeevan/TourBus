# Tour Bus

A relaxed sightseeing ride for Android. Steer an orange bus, collect hearts, pick a road at each fork and find all the sights.

- `web/` is the game itself (JavaScript with three.js).
- `android/` is the Android app that shows it. The game is bundled inside and needs no internet.

## Build

You need Node 20+, JDK 17+ and the Android SDK (Android Studio brings both of the last two).

```
cd web && npm install && npm run build      # writes the game into the Android app
cd ../android && ./gradlew assembleRelease  # app/build/outputs/apk/release/app-release.apk
```

`npm test` drives every route on every map in Chrome (`npm test -- india,france` checks some maps, `web/tools/ride-all.sh id id ...` runs them side by side). `npm run postcards -- france` retakes the passport photos of a map. `node tools/tour.mjs out-dir france` makes a contact sheet of a map, `node tools/map-shots.mjs out-dir egypt france` photographs the world map and a trip, and `node tools/check-models.mjs` looks for broken landmarks. `./release.sh 1.6 out-dir` builds everything with that version. All expect Chrome at `/usr/bin/google-chrome`.

## Releases

Create a release on GitHub with a new version as its tag, such as `v1.9`. Nothing is built on an ordinary push. Two things then happen:

- `.github/workflows/release.yml` builds the Android app and adds `TourBus-1.9.apk` to the release.
- `.github/workflows/pages.yml` puts the browser version of that release on GitHub Pages. It is skipped for a pre-release. You can also start it by hand under Actions.

This needs two settings, once:

1. Settings, Pages, Source: **GitHub Actions**.
2. Settings, Secrets and variables, Actions: a secret `ANDROID_KEYSTORE` with the signing key as text (`base64 -w0 android/sideload.keystore`). Keep the key itself private. Phones only accept an update that is signed with the same key.

## Languages

The game speaks English, Dutch and German. It starts in the language of the phone, and the start screen has a button for each language.

- `web/src/lang/ui.js` holds the buttons and messages.
- `web/src/lang/nl.txt` and `de.txt` hold the names and information of every place, one line each. The English texts are in the maps themselves.

`node tools/check-text.mjs` (in `web/`) lists missing translations, and `--numbers` compares the numbers with the English text. `node tools/dump-text.mjs` prints all English texts. `node tools/language-shots.mjs out-dir de` photographs every screen and lists texts that do not fit. For a new language, add its texts to `ui.js`, add a file like `nl.txt`, and load it in `web/src/i18n.js`.

## World map

`web/src/voice.js` reads the information aloud. In the app it uses the voices of the phone through `Voice.java`, because a web view cannot speak. In a browser it uses the voices of the browser.

`web/src/atlas.js` draws the flat world map with a flag for every destination and drives the bus to the flag you tap. Flags and positions are listed in `web/src/places.js`. Run `node tools/worldmap.mjs` after changing that list. It redraws the borders (`worldmap.json`) and the flags (`flags.webp`).

## Sights

A sight glows when the bus comes near. Driving past does nothing. Tapping it stops the bus, turns the camera, shows the information and stamps the passport. The cross closes the information, so you can look around, and a button brings it back.

## Add a destination

The quick way is a `country({...})`, as in `web/src/countries/one.js`: a name, a flag, a landscape and five sights in the order start, left road, right road, middle, finish. The ride, fork, scenery and gates follow by themselves. `countries/make.js` lists the options. `countries/parts.js` and `countries/shapes.js` hold the building blocks for landmarks (towers, churches, pagodas, volcanoes, waterfalls, animals).

Put each sight in its real surroundings with `by: 'river town'`. The words are explained in `countries/settings.js`. Use `at: 'water'` for sights in the sea.

For a longer map with its own roads, copy `web/src/locations/egypt.js`. Its comments explain the basics, and `climbs` sets the ups and downs of the road. Landmarks for those live in `web/src/landmarks*.js`.

Either way, give every sight an `id` that no other map uses, list the map in `web/src/locations/index.js` and `web/src/places.js`, run `node tools/worldmap.mjs`, add its texts to `web/src/lang/`, then build, run `npm run postcards -- your-map`, and build again. New trees and roadside things go in `web/src/props.js`, and music themes in `web/src/audio.js`.

## Before publishing

The game was first called Heart Bus. The app id `nl.rajeevan.heartbus` and the storage key `heart-bus` keep that name, so updates install over older versions and players keep their stamps. The app id can never change after a release on Google Play, so choose the final one before that.

`sideload.keystore` is a simple key for installing the app yourself. Google Play needs a stronger one of your own.

Fonts: Lilita One and Nunito (SIL Open Font License). three.js is MIT licensed. Country borders: Natural Earth (public domain). Flags: flag-icons (MIT).
