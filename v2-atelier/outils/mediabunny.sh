#!/bin/sh
# Refait v2/vendor/mediabunny.js : Mediabunny (MPL-2.0) réduit à ce que la vidéo de séance (v2/js/video.js) et le film de l'année (v2/annee/lecteur.js) emploient.
# À lancer dans un dossier vide, hors du dépôt ; puis recopier l'en-tête de licence du fichier en place devant m.js.
set -e
npm init -y >/dev/null
npm i esbuild mediabunny@1.66.8
echo "export { Input, BlobSource, MP4, QTFF, WEBM, MATROSKA, Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Conversion, Quality, canEncodeVideo, canEncodeAudio } from 'mediabunny';" > e.js
npx esbuild e.js --bundle --minify --format=iife --global-name=Mediabunny --target=es2021 --legal-comments=inline --outfile=m.js
