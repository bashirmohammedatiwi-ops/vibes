#!/usr/bin/env bash
# بناء حزمة Google Play (AAB) لتطبيق الزبائن.
# الاستخدام من جذر المشروع:
#   MAPBOX_ACCESS_TOKEN=pk.xxxx bash scripts/build-android-release.sh
# يتطلب apps/mobile/android/key.properties (انسخه من ~/vibes-keys/customer.key.properties).
# الناتج: apps/mobile/build/app/outputs/bundle/release/app-release.aab
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/apps/mobile"
TOKEN_FILE="$APP/lib/core/constants/mapbox_token.dart"
KEYPROPS="$APP/android/key.properties"

TOKEN="${MAPBOX_ACCESS_TOKEN:-}"
if [[ -z "$TOKEN" && -f "$TOKEN_FILE" ]]; then
  TOKEN="$(sed -n "s/.*kMapboxPublicToken *= *'\(.*\)'.*/\1/p" "$TOKEN_FILE")"
fi
if [[ -z "$TOKEN" || "$TOKEN" != pk.* || "$TOKEN" == "pk.YOUR_PUBLIC_TOKEN" ]]; then
  echo "✗ رمز Mapbox غير مضبوط. مرّر MAPBOX_ACCESS_TOKEN=pk.… أو ضعه في $TOKEN_FILE" >&2
  exit 1
fi
[[ -f "$TOKEN_FILE" ]] || cp "$TOKEN_FILE.example" "$TOKEN_FILE"

# بدون مفتاح الرفع يُوقَّع الإصدار بمفتاح debug — يرفضه Google Play
if [[ ! -f "$KEYPROPS" ]]; then
  echo "✗ $KEYPROPS غير موجود. انسخه: cp ~/vibes-keys/customer.key.properties $KEYPROPS" >&2
  exit 1
fi
STORE_FILE="$(sed -n 's/^storeFile=//p' "$KEYPROPS")"
STORE_FILE="${STORE_FILE/#\~/$HOME}"
if [[ "$STORE_FILE" != /* ]]; then STORE_FILE="$APP/android/app/$STORE_FILE"; fi
if [[ ! -f "$STORE_FILE" ]]; then
  echo "✗ ملف المفتاح غير موجود: $STORE_FILE" >&2
  exit 1
fi

if [[ -n "${API_URL:-}" ]]; then
  echo "✗ أزل API_URL من البيئة — نسخة المتجر تتصل بالخادم الرسمي فقط" >&2
  exit 1
fi

cd "$APP"
VERSION="$(sed -n 's/^version: *//p' pubspec.yaml)"
echo "→ VIBES $VERSION (الرقم بعد + هو versionCode ويجب أن يكون أكبر من آخر رفع)"
# بناء نظيف دائماً: ذاكرة «native assets» قد تخلط نسخ المحاكي بنسخ الجهاز
flutter clean >/dev/null
flutter pub get
flutter analyze --no-fatal-infos --no-fatal-warnings
flutter test
flutter build appbundle --release --dart-define=MAPBOX_ACCESS_TOKEN="$TOKEN"
# نسخة خارج build/ حتى لا يحذفها «flutter clean» في بناء iOS
mkdir -p "$ROOT/dist"
OUT="$ROOT/dist/vibes-android-${VERSION/+/-build}.aab"
cp "$APP/build/app/outputs/bundle/release/app-release.aab" "$OUT"
echo "✓ جاهز: $OUT"
