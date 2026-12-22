#!/usr/bin/env bash
# Draait de Maestro-flow tegen een draaiende emulator of toestel waarop de demobouw
# (EXPO_PUBLIC_DEMO=1) staat, en zet de PNG's in de Play Store-map.
set -euo pipefail

cd "$(dirname "$0")/.."
export PATH="$HOME/.maestro/bin:$PATH"

OUT="fastlane/metadata/android/nl-NL/images/phoneScreenshots"
RAW="$PWD/build/maestro-android"

rm -rf "$RAW"
mkdir -p "$RAW" "$OUT"
maestro test --test-output-dir "$RAW" "${FLOW:-maestro/screenshots.yaml}"
rm -f "$OUT"/*.png
find "$RAW" -name '*.png' -exec mv {} "$OUT"/ \;
echo "Klaar: $OUT"
