#!/usr/bin/env bash
# Draait binnen de emulator-runner: schone statusbalk, APK installeren, Maestro-flow draaien.
set -euo pipefail

cd "$(dirname "$0")/.."
export PATH="$HOME/.maestro/bin:$PATH"

APK="$(ls android/app/build/outputs/apk/release/*.apk | head -n 1)"
adb install -r "$APK"

# SystemUI-demomodus: klok 09:41, volle accu, geen meldingen.
adb shell settings put global sysui_demo_allowed 1
adb shell am broadcast -a com.android.systemui.demo -e command enter
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0941
adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false
adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4
adb shell am broadcast -a com.android.systemui.demo -e command network -e mobile show -e datatype none -e level 4
adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false

bash scripts/screenshots-android.sh

mkdir -p build/screenshots-out
cp fastlane/metadata/android/nl-NL/images/phoneScreenshots/*.png build/screenshots-out/
