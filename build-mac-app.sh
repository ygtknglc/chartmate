#!/bin/bash
set -e

cd "$(dirname "$0")"

npm run build

APP_DIR="ChartMate.app"
rm -rf "$APP_DIR"
mkdir -p "$APP_DIR/Contents/MacOS"
mkdir -p "$APP_DIR/Contents/Resources"

cp macos/Info.plist "$APP_DIR/Contents/Info.plist"
cp macos/ChartMate.icns "$APP_DIR/Contents/Resources/ChartMate.icns"
cp -R dist "$APP_DIR/Contents/Resources/dist"

swiftc -target arm64-apple-macosx14.0 macos/main.swift macos/QuickNote.swift macos/Reminders.swift macos/LocalAI.swift -o "$APP_DIR/Contents/MacOS/SpatialGraph" -framework Cocoa -framework WebKit -framework Carbon -framework UserNotifications
xattr -cr "$APP_DIR"
codesign --force --deep --sign - "$APP_DIR"

echo "Built $APP_DIR successfully."
