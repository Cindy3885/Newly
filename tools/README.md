`vendor/firebase.js` is the official Firebase web SDK (v13.5.1), bundled into one file so Newly does not depend on a CDN.
To rebuild it: `npm i firebase esbuild`, then
`npx esbuild tools/firebase-entry.js --bundle --minify --format=esm --target=es2020 --outfile=vendor/firebase.js`
