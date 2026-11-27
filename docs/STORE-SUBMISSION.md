# رفع VIBES على المتاجر — دليل جاهز

## الروابط المطلوبة في المتجرين

| الحقل | الرابط |
|---|---|
| سياسة الخصوصية (Privacy Policy URL) | https://vibesiraq.com/privacy |
| شروط الاستخدام | https://vibesiraq.com/terms |
| رابط حذف الحساب (Google Play → Data safety → Account deletion) | https://vibesiraq.com/delete-account |
| موقع الدعم (Support URL) / Marketing URL | https://vibesiraq.com |
| بوابة الملّاك (للأصحاب — خارج التطبيق) | https://vibesiraq.com/owner |

> سياسة الخصوصية وشروط الاستخدام تُعرضان أيضاً **كاملتين داخل التطبيق** (ملفي ← سياسة الخصوصية / شروط الاستخدام، ورابطا شاشة الدخول) مع زر لفتح النسخة الرسمية على الموقع. نصوصها في `apps/mobile/lib/features/legal/legal_content.dart` ويجب أن تبقى مطابقة لصفحتي الموقع.

## معرّفات التطبيقات

| | iOS Bundle ID | Android applicationId | الإصدار |
|---|---|---|---|
| تطبيق الزبون (VIBES) | `com.vibesiq.app` | `com.vibes.vibes` | 1.0.0 (10) — ارفع رقم البناء في `pubspec.yaml` إن سبق رفع 10 |
| تطبيق الموظفين | `com.vibesiq.staff` | `iq.vibes.staff` | 2.1.1 (25) |

- Android: `cp ~/vibes-keys/customer.key.properties apps/mobile/android/key.properties` مرة واحدة، ثم `MAPBOX_ACCESS_TOKEN=pk.… bash scripts/build-android-release.sh` (يرفض البناء بلا مفتاح الرفع أو برمز Mapbox تجريبي) وارفع `apps/mobile/build/app/outputs/bundle/release/app-release.aab`. فعّل **Play App Signing** عند أول رفع.
- iOS: `MAPBOX_ACCESS_TOKEN=pk.… bash scripts/build-ios-release.sh` (يرفض البناء برمز Mapbox تجريبي، ويشغّل التحليل والاختبارات) ثم ارفع `apps/mobile/build/ios/ipa/*.ipa` بـ Transporter — أو من Xcode → Product → Archive → Distribute App.

---

## نصوص المتجر — تطبيق الزبون

**الاسم:** VIBES — حجز مزارع وقاعات

**العنوان الفرعي (iOS, 30 حرفاً):** مزارع، قاعات وتزيين في العراق

**الوصف القصير (Google Play, 80 حرفاً):** احجز مزرعتك أو قاعة مناسبتك أو فريق التزيين بسهولة في كل العراق

**الوصف الكامل:**

VIBES أسهل طريقة لحجز أماكن مناسباتك في العراق.

• مزارع للعزائم والجلسات العائلية — ومزارع شتوية ومسابح مغلقة
• قاعات أعراس ومناسبات بكل المحافظات
• فرق تزيين لأعياد الميلاد والخطوبة والأعراس

لماذا VIBES؟
• تقويم واضح يُظهر الأيام المتاحة وسعر كل يوم
• احجز صباحي أو مسائي أو يوم كامل
• صور حقيقية، تقييمات الضيوف، وموقع المكان على الخريطة
• كوبونات خصم وعروض أسعار خاصة
• نديم — مخطّط مناسبات يقترح عليك أنسب الأماكن بأسئلة بسيطة
• محادثة مباشرة مع الدعم وصاحب المكان
• تابع حجوزاتك وارفع إيصال الدفع واحصل على فاتورتك

**الكلمات المفتاحية (iOS):** مزرعة,قاعة,حجز,أعراس,مناسبات,تزيين,عيد ميلاد,خطوبة,بغداد,العراق,مسبح

**الفئة:** Travel (السفر) — أو Lifestyle

**تصنيف العمر:** 4+ (iOS) / Everyone (Play) — لا محتوى حساس.

---

## App Privacy (App Store Connect) — الإجابات

Data used to track you: **لا شيء** (No tracking).

Data linked to you — كلها لغرض **App Functionality** فقط:

| الفئة | النوع |
|---|---|
| Contact Info | Name, Phone Number |
| User Content | Photos or Videos (إيصالات وصور المحادثات)، Emails or Text Messages (رسائل داخل التطبيق)، Other User Content (التقييمات والمنشورات) |
| Identifiers | User ID, Device ID |
| Purchases | Purchase History (الحجوزات) |

ليست مجمّعة: الموقع (يُستخدم على الجهاز فقط ولا يُحفظ)، الصوت (المكالمات مباشرة ولا تُسجَّل)، بيانات بطاقات الدفع.

> هذه الإجابات مطابقة لملف `ios/Runner/PrivacyInfo.xcprivacy`.

## Data safety (Google Play) — الإجابات

- **Does your app collect or share user data?** Yes — collect. **Shared:** No (مزوّدو الخدمة لا يُحسبون مشاركة).
- **Encrypted in transit:** Yes. **Users can request deletion:** Yes (داخل التطبيق + https://vibesiraq.com/delete-account).
- البيانات المجمّعة (كلها Required إلا الصور، والغرض App functionality + Account management):
  - Personal info: Name (اختياري)، Phone number
  - Photos and videos: Photos (اختياري — الإيصالات والمحادثات)
  - Messages: Other in-app messages
  - App activity: Other user-generated content (التقييمات)
  - Financial info: Purchase history (الحجوزات)
  - Device or other IDs
  - Location: Approximate/Precise — **غير مجمّع** (يُستخدم على الجهاز فقط لعرض القريب)
  - Audio: **غير مجمّع** (المكالمات لا تُسجَّل)

## الأذونات وأسبابها

| الإذن | السبب |
|---|---|
| الكاميرا / الصور | تصوير وإرفاق إيصال الدفع وصور التجربة |
| الموقع (أثناء الاستخدام) | عرض الأماكن القريبة |
| الميكروفون | الاتصال بالدعم من داخل التطبيق |

## ملاحظات للمراجع (App Review Notes)

أنشئ حساباً تجريبياً برقم تملكه ورمز من 6 أرقام وضعه في خانة Sign-in information، مع هذا النص:

> VIBES is a booking marketplace for farms, event halls and decoration teams in Iraq. Browsing works without an account. To test booking: sign in with the demo phone number and 6-digit PIN above, open any place, pick an available day on the calendar and tap "احجز الآن". Payment is a manual bank transfer or local payment gateway for a physical service (venue rental), confirmed by our staff — no digital goods are sold. Account deletion: Profile (ملفي) → حذف الحساب. User-generated content (reviews, guest posts, comments, chat): every item has a ⋯ menu to report it (reviewed by our team within 24 hours) or block the user (their content disappears immediately). The Terms include a zero-tolerance policy for objectionable content.
>
> Privacy Policy and Terms of Use are shown in full inside the app (Profile → Privacy Policy / Terms of Use, and the links on the sign-in screen), each with a link to the official web version. The app is for customers only; venue owners manage their places on a separate website (vibesiraq.com/owner) — there is no owner mode, no digital purchase and no external payment link inside the app.

### أصحاب الأماكن

- إدارة الأماكن **ليست داخل التطبيق**: انتقلت إلى موقع «بوابة الملّاك» https://vibesiraq.com/owner (هاتف وحاسوب). التطبيق يحتوي فقط رابطاً هادئاً إليها أسفل «ملفي».
- **قبل الرفع:** انشر الموقع (`bash scripts/deploy-server.sh --owner-only`) وتأكد أن الرابط يفتح، وإلا يجد المراجع رابطاً معطلاً (Guideline 2.1).
- لا حاجة لحساب مالك تجريبي للمراجعة بعد الآن.

---

## تطبيق الموظفين — تنبيه مهم

تطبيق الموظفين أداة داخلية (لا تسجيل للعامة). Apple ترفض عادةً التطبيقات الداخلية على المتجر العام، لذا:

- **iOS:** اطلب **Unlisted App Distribution** من Apple (https://developer.apple.com/support/unlisted-app-distribution/) — يُرفع عادياً لكن لا يظهر في البحث ويُثبَّت برابط مباشر. أو وزّعه عبر TestFlight.
- **Android:** استخدم مسار **Internal testing** في Google Play (حتى 100 مختبِر) — لا يحتاج مراجعة عامة.
- يطلب التطبيق «تجاهل تحسين البطارية» و«خدمة المقدمة للمكالمات» لاستقبال مكالمات الزبائن؛ في المسار العام يطلب Google تبريراً وفيديو، لذلك المسار الداخلي أنسب.

---

## قائمة التحقق قبل رفع iOS

- [ ] رمز Mapbox الحقيقي (السكربت يرفض الرمز التجريبي) — بدونه الخريطة فارغة. هو «Default public token» (يبدأ بـ `pk.`) من https://account.mapbox.com/access-tokens ، وهو نفسه `MAPBOX_ACCESS_TOKEN` في `/root/vibes/.env` على السيرفر.
- [ ] Xcode مسجّل الدخول بحساب Apple Developer (Settings → Accounts) — شهادة Apple Distribution تُنشأ تلقائياً عند الأرشفة.
- [ ] رقم البناء في `apps/mobile/pubspec.yaml` أكبر من آخر build في App Store Connect.
- [ ] نشر بوابة الملّاك وفتح https://vibesiraq.com/owner بنجاح.
- [ ] حساب تجريبي للمراجع (رقم + رمز من 6 أرقام) له حجز سابق واحد على الأقل، مكتوب في Sign-in information.
- [ ] لقطات شاشة iPhone 6.9" و6.5" (التطبيق iPhone فقط — لا لقطات iPad).
- [ ] App Privacy في App Store Connect مطابق للجدول أعلاه.
- [ ] نصوص أذونات الكاميرا/الصور/الموقع/الميكروفون مترجمة للعربية والإنجليزية (`ios/Runner/*.lproj/InfoPlist.strings`).

## قائمة التحقق قبل رفع Android

- [ ] `apps/mobile/android/key.properties` منسوخ من `~/vibes-keys/customer.key.properties` (السكربت يرفض البناء بدونه).
- [ ] versionCode (الرقم بعد + في `pubspec.yaml`) أكبر من آخر رفع في Play Console.
- [ ] Data safety مطابق للجدول أعلاه، ورابط حذف الحساب https://vibesiraq.com/delete-account.

## أرقام التواصل في التطبيق والموقع

- **رقم دعم VIBES** يظهر دائماً في صفحة المكان وصفحة الحجز (التطبيق والموقع) وفي تذييل كل صفحة على الموقع. يُضبط من لوحة الإدارة ← الإعدادات ← رقم الدعم (`supportPhone`). **غيّره للرقم الحقيقي قبل المراجعة.**
- **رقم صاحب المكان** لا يرسله الخادم في صفحة المكان ولا في المحادثات؛ يظهر فقط داخل صفحة الحجز بعد تأكيده (CONFIRMED) أو إتمامه (COMPLETED). القاعدة في `apps/api/src/common/utils/contact-privacy.ts`.
