#!/usr/bin/env bash
# Maakt de App Store-schermafbeeldingen (6,9 inch) uit de demomodus.
# Vereist Xcode, Maestro (~/.maestro/bin) en een simulator "iPhone 17 Pro Max".
# SKIP_BUILD=1 slaat prebuild en build over en gebruikt de vorige bouw; SKIP_PREBUILD=1 slaat alleen prebuild over.
# FLOW en OUT wijzigen de Maestro-flow en de doelmap (standaard: winkelset naar fastlane/screenshots/nl-NL);
# CLEAN_OUT=0 laat bestaande PNG's in OUT staan.
# EXPO_PUBLIC_DEMO staat altijd aan; EXPO_PUBLIC_DEMO_HINT en EXPO_PUBLIC_DEMO_SCENARIO werken door in de bouw.
set -euo pipefail

cd "$(dirname "$0")/.."
export PATH="$HOME/.maestro/bin:$PATH"

DEVICE="${SIM_DEVICE:-iPhone 17 Pro Max}"
APP_ID="nl.damsterbarbershop.app"
DERIVED="build/ios-screenshots"
FLOW="${FLOW:-maestro/screenshots.yaml}"
OUT="${OUT:-fastlane/screenshots/nl-NL}"
RAW="$PWD/build/maestro-ios"

if [ "${SKIP_BUILD:-0}" != "1" ]; then
  if [ "${SKIP_PREBUILD:-0}" != "1" ]; then
    EXPO_PUBLIC_DEMO=1 npx expo prebuild --platform ios --clean
  fi
  # EXPO_PUBLIC_* als build settings (niet alleen als omgeving): Xcode geeft die door aan de bundelstap.
  # Ad-hoc ondertekend (geen account nodig): zonder entitlements faalt de Keychain (SecureStore) in de simulator.
  xcodebuild \
    -workspace ios/DamsterBarbershop.xcworkspace \
    -scheme DamsterBarbershop \
    -configuration Release \
    -sdk iphonesimulator \
    -destination "platform=iOS Simulator,name=$DEVICE" \
    -derivedDataPath "$DERIVED" \
    CODE_SIGN_IDENTITY=- \
    CODE_SIGNING_REQUIRED=YES \
    CODE_SIGNING_ALLOWED=YES \
    CODE_SIGN_STYLE=Manual \
    DEVELOPMENT_TEAM= \
    EXPO_PUBLIC_DEMO=1 \
    ${EXPO_PUBLIC_DEMO_HINT:+EXPO_PUBLIC_DEMO_HINT=$EXPO_PUBLIC_DEMO_HINT} \
    ${EXPO_PUBLIC_DEMO_SCENARIO:+EXPO_PUBLIC_DEMO_SCENARIO=$EXPO_PUBLIC_DEMO_SCENARIO} \
    build
fi

APP="$(find "$DERIVED/Build/Products" -maxdepth 2 -name 'DamsterBarbershop.app' -path '*Release-iphonesimulator*' | head -n 1)"
[ -n "$APP" ] || { echo "App niet gevonden in $DERIVED" >&2; exit 1; }

# Op UDID i.p.v. "booted": er kan meer dan een simulator draaien.
UDID="$(xcrun simctl list devices available | grep -F "    $DEVICE (" | head -n 1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')"
[ -n "$UDID" ] || { echo "Simulator $DEVICE niet gevonden" >&2; exit 1; }
xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b
xcrun simctl uninstall "$UDID" "$APP_ID" 2>/dev/null || true
xcrun simctl install "$UDID" "$APP"
# Maestro's clearState heeft een bestaande app-container nodig: eenmaal starten en stoppen.
# De Keychain overleeft een herinstallatie: leegmaken, anders slaat de app het inloggen over.
xcrun simctl keychain "$UDID" reset
xcrun simctl launch "$UDID" "$APP_ID" >/dev/null
sleep 3
xcrun simctl terminate "$UDID" "$APP_ID"
xcrun simctl status_bar "$UDID" override \
  --time 9:41 --batteryState charged --batteryLevel 100 \
  --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4

rm -rf "$RAW"
mkdir -p "$RAW" "$OUT"
maestro --device "$UDID" test --test-output-dir "$RAW" "$FLOW"
[ "${CLEAN_OUT:-1}" = "0" ] || rm -f "$OUT"/*.png
find "$RAW" -name '*.png' -exec mv {} "$OUT"/ \;
xcrun simctl status_bar "$UDID" clear
echo "Klaar: $OUT"
