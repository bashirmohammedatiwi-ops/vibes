#!/usr/bin/env bash
# بناء نسخة iOS للرفع على App Store Connect (تطبيق الزبائن).
# الاستخدام من جذر المشروع:
#   MAPBOX_ACCESS_TOKEN=pk.xxxx bash scripts/build-ios-release.sh
# أو ضع الرمز في apps/mobile/lib/core/constants/mapbox_token.dart ثم:
#   bash scripts/build-ios-release.sh
# الناتج: apps/mobile/build/ios/ipa/*.ipa — ارفعه بـ Transporter أو من Xcode Organizer.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/apps/mobile"
TOKEN_FILE="$APP/lib/core/constants/mapbox_token.dart"

# رمز Mapbox الحقيقي إلزامي — بدونه تظهر الخريطة فارغة للمراجع (رفض 2.1)
TOKEN="${MAPBOX_ACCESS_TOKEN:-}"
if [[ -z "$TOKEN" && -f "$TOKEN_FILE" ]]; then
  TOKEN="$(sed -n "s/.*kMapboxPublicToken *= *'\(.*\)'.*/\1/p" "$TOKEN_FILE")"
fi
if [[ -z "$TOKEN" || "$TOKEN" != pk.* || "$TOKEN" == "pk.YOUR_PUBLIC_TOKEN" ]]; then
  echo "✗ رمز Mapbox غير مضبوط. مرّر MAPBOX_ACCESS_TOKEN=pk.… أو ضعه في $TOKEN_FILE" >&2
  exit 1
fi
[[ -f "$TOKEN_FILE" ]] || cp "$TOKEN_FILE.example" "$TOKEN_FILE"

# لا عنوان API تجريبي في نسخة المتجر — التطبيق يستخدم https://vibesiraq.com افتراضياً
if [[ -n "${API_URL:-}" ]]; then
  echo "✗ أزل API_URL من البيئة — نسخة المتجر تتصل بالخادم الرسمي فقط" >&2
  exit 1
fi

cd "$APP"
VERSION="$(sed -n 's/^version: *//p' pubspec.yaml)"
echo "→ VIBES $VERSION (الرقم بعد + يجب أن يكون أكبر من آخر build مرفوع)"
# بناء نظيف دائماً: ذاكرة «native assets» قد تخلط نسخ المحاكي بنسخ الجهاز
flutter clean >/dev/null
flutter pub get
flutter analyze --no-fatal-infos --no-fatal-warnings
flutter test
flutter build ipa --release --dart-define=MAPBOX_ACCESS_TOKEN="$TOKEN"
# نسخة خارج build/ حتى لا يحذفها «flutter clean» في بناء Android
mkdir -p "$ROOT/dist"
OUT="$ROOT/dist/vibes-ios-${VERSION/+/-build}.ipa"
cp "$(ls "$APP"/build/ios/ipa/*.ipa | head -1)" "$OUT"
echo "✓ جاهز: $OUT"
