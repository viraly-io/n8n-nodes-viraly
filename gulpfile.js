// Copies .svg icons and .json metadata files from `nodes/` and `credentials/`
// into the compiled `dist/` tree, so that n8n can find icons and node metadata
// alongside the generated JavaScript.
//
// Runs after `tsc` via `npm run build`.

const { src, dest, parallel } = require('gulp');

function copyNodeIcons() {
  return src(['nodes/**/*.{svg,png}']).pipe(dest('dist/nodes'));
}

function copyCredentialIcons() {
  return src(['credentials/**/*.{svg,png}']).pipe(dest('dist/credentials'));
}

function copyNodeMeta() {
  return src(['nodes/**/*.json']).pipe(dest('dist/nodes'));
}

exports['build:icons'] = parallel(copyNodeIcons, copyCredentialIcons, copyNodeMeta);
