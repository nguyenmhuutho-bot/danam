#!/bin/bash
# Dịch app "Tờ rơi" thành file IPA chưa ký (eSign sẽ ký khi cài). Chạy trên macOS có Xcode.
set -euo pipefail
cd "$(dirname "$0")"
OUT=build; APP=$OUT/Payload/ToRoi.app
rm -rf "$OUT"; mkdir -p "$APP"
SDK=$(xcrun --sdk iphoneos --show-sdk-path)
xcrun --sdk iphoneos swiftc main.swift -sdk "$SDK" -target arm64-apple-ios14.0 -O -o "$APP/ToRoi"
cp Info.plist "$APP/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion ${BUILD_NO:-1}" "$APP/Info.plist"
plutil -convert binary1 "$APP/Info.plist"
printf 'APPL????' > "$APP/PkgInfo"
sips -z 120 120 icon-1024.png --out "$APP/AppIcon60x60@2x.png" >/dev/null
sips -z 180 180 icon-1024.png --out "$APP/AppIcon60x60@3x.png" >/dev/null
sips -z 152 152 icon-1024.png --out "$APP/AppIcon76x76@2x~ipad.png" >/dev/null
(cd "$OUT" && zip -qry ToRoi.ipa Payload)
ls -la "$OUT/ToRoi.ipa"
