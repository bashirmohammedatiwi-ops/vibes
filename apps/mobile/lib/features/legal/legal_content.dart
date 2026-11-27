// نصوص سياسة الخصوصية وشروط الاستخدام — مطابقة لصفحتي الموقع
// vibesiraq.com/privacy و vibesiraq.com/terms. أي تعديل هنا يُنقل للموقع أيضاً.
// (الملف مستثنى من فحص i18n: النسخة الإنجليزية مكتوبة هنا مباشرة.)

enum LegalKind { privacy, terms }

class LegalItem {
  const LegalItem(this.text, {this.lead});

  /// بداية عريضة اختيارية («بيانات الحساب:»)
  final String? lead;
  final String text;
}

class LegalSection {
  const LegalSection(
    this.heading, {
    this.paragraphs = const [],
    this.items = const [],
  });

  final String heading;
  final List<String> paragraphs;
  final List<LegalItem> items;
}

class LegalDoc {
  const LegalDoc({
    required this.title,
    required this.updated,
    required this.intro,
    required this.sections,
    required this.webPath,
  });

  final String title;
  final String updated;
  final String intro;
  final List<LegalSection> sections;
  final String webPath;
}

LegalDoc legalDoc(LegalKind kind, {required bool en}) => switch (kind) {
  LegalKind.privacy => en ? _privacyEn : _privacyAr,
  LegalKind.terms => en ? _termsEn : _termsAr,
};

// ═══════════════════════════ سياسة الخصوصية ═══════════════════════════

const _privacyAr = LegalDoc(
  title: 'سياسة الخصوصية',
  updated: 'آخر تحديث: 27 تشرين الثاني 2026',
  webPath: '/privacy',
  intro:
      'توضّح هذه السياسة كيف تتعامل منصة VIBES (تطبيق VIBES والموقع vibesiraq.com) مع بياناتك عند حجز المزارع وقاعات المناسبات وخدمات التزيين في العراق. باستخدامك المنصة فأنت توافق على هذه السياسة.',
  sections: [
    LegalSection(
      'البيانات التي نجمعها',
      items: [
        LegalItem(
          'رقم الهاتف، والاسم إن أدخلته، ورمز الدخول السري (نحفظه مشفّراً ولا يمكننا قراءته).',
          lead: 'بيانات الحساب:',
        ),
        LegalItem(
          'المكان، التاريخ والفترة، عدد الضيوف، الملاحظات، المبلغ وكوبون الخصم.',
          lead: 'بيانات الحجز:',
        ),
        LegalItem(
          'صورة إيصال التحويل التي ترفعها، وحالة الدفع. لا نجمع أرقام بطاقاتك؛ الدفع الإلكتروني يتم عبر بوابات الدفع (زين كاش، كي كارد) مباشرة.',
          lead: 'بيانات الدفع:',
        ),
        LegalItem(
          'رسائلك وصورك مع الدعم أو مع صاحب المكان المرتبطة بحجوزاتك.',
          lead: 'المحادثات:',
        ),
        LegalItem(
          'عند الاتصال بالدعم أو بصاحب المكان من داخل التطبيق نستخدم الميكروفون أثناء المكالمة فقط، ونحفظ سجلها (الوقت والمدة) دون تسجيل الصوت.',
          lead: 'المكالمات الصوتية:',
        ),
        LegalItem(
          'عند إبلاغك عن محتوى أو حظر مستخدم نحفظ البلاغ ليراجعه فريقنا.',
          lead: 'البلاغات والحظر:',
        ),
        LegalItem(
          'فقط إذا سمحت به، لعرض الأماكن القريبة منك. لا نحفظ موقعك على خوادمنا.',
          lead: 'الموقع الجغرافي (اختياري):',
        ),
        LegalItem(
          'فقط عندما تختار إرفاق إيصال أو صورة.',
          lead: 'الصور والكاميرا (اختياري):',
        ),
        LegalItem(
          'معرّف الجهاز ونوعه لإدارة جلسات الدخول والإشعارات وتشخيص الأعطال.',
          lead: 'بيانات تقنية:',
        ),
        LegalItem(
          'ما تنشره من تقييمات وتجارب يظهر للمستخدمين الآخرين باسمك.',
          lead: 'التقييمات والمنشورات:',
        ),
      ],
    ),
    LegalSection(
      'كيف نستخدم بياناتك',
      items: [
        LegalItem('إنشاء حسابك وتسجيل دخولك وحماية جلساتك.'),
        LegalItem('إتمام الحجوزات والتحقق من الدفع وإصدار الفواتير.'),
        LegalItem('تمكين التواصل بينك وبين الدعم وأصحاب الأماكن.'),
        LegalItem('إرسال إشعارات حجوزاتك ورسائلك.'),
        LegalItem(
          'تحسين المنصة واقتراح أماكن مناسبة (مثل نديم مخطّط المناسبات).',
        ),
      ],
      paragraphs: [
        'لا نبيع بياناتك، ولا نستخدمها للإعلانات الموجّهة، ولا نتتبعك عبر تطبيقات أو مواقع أخرى.',
      ],
    ),
    LegalSection(
      'مع من نشارك البيانات',
      items: [
        LegalItem(
          'اسمك ورقمك وتفاصيل الحجز، لتنظيم مناسبتك.',
          lead: 'صاحب المكان الذي تحجزه:',
        ),
        LegalItem(
          'الاستضافة، بوابات الدفع، خدمة الخرائط، وخدمة ترجمة آلية (Anthropic) تترجم المحتوى العام فقط — أسماء الأماكن وأوصافها والتقييمات المنشورة — لعرضه بالإنجليزية، دون رقمك أو اسمك أو رسائلك. كل ذلك بالقدر اللازم لتقديم الخدمة فقط.',
          lead: 'مزوّدو الخدمة:',
        ),
        LegalItem('إذا طُلب ذلك قانونياً.', lead: 'الجهات الرسمية:'),
      ],
    ),
    LegalSection(
      'حماية البيانات والاحتفاظ بها',
      paragraphs: [
        'تُنقل البيانات مشفّرة (HTTPS)، ويُحفظ رمز الدخول مشفّراً. نحتفظ ببياناتك طالما حسابك قائم. عند حذف الحساب تُحذف بياناتك الشخصية، ونحتفظ فقط بسجلات الحجوزات المؤكدة والفواتير دون هويتك للأغراض المحاسبية والقانونية.',
      ],
    ),
    LegalSection(
      'حقوقك وحذف الحساب',
      paragraphs: [
        'يمكنك تعديل اسمك من «حسابي»، وحذف حسابك وبياناتك في أي وقت من داخل التطبيق (ملفي ← حذف الحساب) أو من صفحة حذف الحساب على vibesiraq.com/delete-account.',
      ],
    ),
    LegalSection(
      'الأطفال',
      paragraphs: [
        'المنصة موجّهة لمن هم في سن 18 فما فوق، ولا نجمع بيانات الأطفال عن قصد.',
      ],
    ),
    LegalSection(
      'التواصل',
      paragraphs: [
        'لأي سؤال عن خصوصيتك تواصل معنا من الدعم داخل التطبيق أو الموقع، أو على البريد support@vibesiraq.com. قد نحدّث هذه السياسة، وسننشر أي تغيير هنا وفي صفحة الموقع.',
      ],
    ),
  ],
);

const _privacyEn = LegalDoc(
  title: 'Privacy Policy',
  updated: 'Last updated: 27 November 2026',
  webPath: '/privacy',
  intro:
      'This policy explains how VIBES (the VIBES app and vibesiraq.com) handles your data when you book farms, event halls and decoration services in Iraq. By using the platform you agree to this policy.',
  sections: [
    LegalSection(
      'Data we collect',
      items: [
        LegalItem(
          'Your phone number, your name if you enter it, and your sign-in PIN (stored hashed — we cannot read it).',
          lead: 'Account data:',
        ),
        LegalItem(
          'The place, date and time slot, number of guests, notes, amount and discount coupon.',
          lead: 'Booking data:',
        ),
        LegalItem(
          'The transfer receipt photo you upload and the payment status. We do not collect card numbers; online payments go directly through payment gateways (Zain Cash, Qi Card).',
          lead: 'Payment data:',
        ),
        LegalItem(
          'Your messages and photos with support or with the place owner related to your bookings.',
          lead: 'Conversations:',
        ),
        LegalItem(
          'When you call support or a place owner from inside the app we use the microphone only during the call, and keep a log (time and duration) without recording audio.',
          lead: 'Voice calls:',
        ),
        LegalItem(
          'When you report content or block a user we keep the report for our team to review.',
          lead: 'Reports and blocking:',
        ),
        LegalItem(
          'Only if you allow it, to show places near you. We do not store your location on our servers.',
          lead: 'Location (optional):',
        ),
        LegalItem(
          'Only when you choose to attach a receipt or a photo.',
          lead: 'Photos and camera (optional):',
        ),
        LegalItem(
          'Device identifier and model, to manage sign-in sessions and notifications and to diagnose problems.',
          lead: 'Technical data:',
        ),
        LegalItem(
          'Reviews and experiences you publish are shown to other users under your name.',
          lead: 'Reviews and posts:',
        ),
      ],
    ),
    LegalSection(
      'How we use your data',
      items: [
        LegalItem(
          'To create your account, sign you in and protect your sessions.',
        ),
        LegalItem('To complete bookings, verify payments and issue invoices.'),
        LegalItem('To let you communicate with support and place owners.'),
        LegalItem('To send notifications about your bookings and messages.'),
        LegalItem(
          'To improve the platform and suggest suitable places (such as Nadeem, the event planner).',
        ),
      ],
      paragraphs: [
        'We do not sell your data, use it for targeted advertising, or track you across other apps or websites.',
      ],
    ),
    LegalSection(
      'Who we share data with',
      items: [
        LegalItem(
          'Your name, number and booking details, to organise your event.',
          lead: 'The owner of the place you book:',
        ),
        LegalItem(
          'Hosting, payment gateways, the map service, and a machine-translation service (Anthropic) that translates public content only (place names and descriptions, published reviews) for English display, never your number, name or messages. All only as needed to provide the service.',
          lead: 'Service providers:',
        ),
        LegalItem('When legally required.', lead: 'Authorities:'),
      ],
    ),
    LegalSection(
      'Security and retention',
      paragraphs: [
        'Data is transmitted encrypted (HTTPS) and your PIN is stored hashed. We keep your data while your account exists. When you delete your account your personal data is deleted; we keep only confirmed booking and invoice records without your identity for accounting and legal purposes.',
      ],
    ),
    LegalSection(
      'Your rights and account deletion',
      paragraphs: [
        'You can edit your name from your account, and delete your account and data at any time inside the app (Profile → Delete account) or at vibesiraq.com/delete-account.',
      ],
    ),
    LegalSection(
      'Children',
      paragraphs: [
        'The platform is intended for people aged 18 and over, and we do not knowingly collect children\'s data.',
      ],
    ),
    LegalSection(
      'Contact',
      paragraphs: [
        'For any privacy question contact us through support in the app or on the website, or email support@vibesiraq.com. We may update this policy and will publish any change here and on the website.',
      ],
    ),
  ],
);

// ═══════════════════════════ شروط الاستخدام ═══════════════════════════

const _termsAr = LegalDoc(
  title: 'شروط الاستخدام',
  updated: 'آخر تحديث: 27 تشرين الثاني 2026',
  webPath: '/terms',
  intro:
      'مرحباً بك في VIBES. باستخدامك التطبيق أو الموقع vibesiraq.com فأنت توافق على هذه الشروط وعلى سياسة الخصوصية.',
  sections: [
    LegalSection(
      'الحساب',
      items: [
        LegalItem(
          'تسجّل برقم هاتفك ورمز سري من 6 أرقام. أنت مسؤول عن سرية رمزك وعن أي نشاط في حسابك.',
        ),
        LegalItem('يجب أن تكون في سن 18 فما فوق، وأن تكون معلوماتك صحيحة.'),
        LegalItem('يمكنك حذف حسابك في أي وقت من داخل التطبيق.'),
      ],
    ),
    LegalSection(
      'الحجز والدفع',
      items: [
        LegalItem(
          'طلب الحجز يحجز الموعد مؤقتاً، ولا يصبح مؤكداً إلا بعد الدفع ومراجعته.',
        ),
        LegalItem(
          'الأسعار المعروضة يحددها أصحاب الأماكن، والسعر النهائي هو المعروض عند تأكيد الحجز.',
        ),
        LegalItem(
          'يجب الالتزام بعدد الضيوف وأوقات الفترة المحجوزة وقواعد المكان.',
        ),
      ],
    ),
    LegalSection(
      'الإلغاء والاسترداد',
      paragraphs: [
        'يمكنك إلغاء الحجز غير المدفوع من صفحة الحجز. إلغاء الحجز المؤكد يتم بطلب يُراجَع وفق سياسة الإلغاء المعروضة في التطبيق، وقد يُسترد المبلغ كاملاً أو جزئياً حسب موعد الإلغاء.',
      ],
    ),
    LegalSection(
      'المحتوى والسلوك',
      items: [
        LegalItem(
          'التقييمات والصور والمنشورات والرسائل يجب أن تكون صادقة ولائقة.',
        ),
        LegalItem(
          'يُمنع المحتوى الجنسي أو العنيف أو الكاره أو المضايق أو المضلل. يمكنك الإبلاغ عن أي محتوى أو حظر أي مستخدم من داخل التطبيق، ونراجع البلاغات خلال 24 ساعة، فنحذف المحتوى المخالف ونوقف حساب صاحبه.',
          lead: 'لا تسامح إطلاقاً مع المحتوى المسيء أو المستخدمين المسيئين:',
        ),
        LegalItem(
          'يُمنع استخدام المنصة لأي غرض غير قانوني أو مسيء، أو محاولة التلاعب بالأسعار أو الحجوزات.',
        ),
      ],
    ),
    LegalSection(
      'أصحاب الأماكن',
      paragraphs: [
        'يُدير أصحاب المزارع والقاعات حجوزاتهم وتقويمهم وأسعارهم من «بوابة الملّاك» على vibesiraq.com/owner، بعد أن يتحقق فريق VIBES من ملكية المكان ويربطه بحسابهم. صاحب المكان مسؤول عن دقة معلومات مكانه وأسعاره وعن الالتزام بالحجوزات المؤكدة.',
      ],
    ),
    LegalSection(
      'المسؤولية',
      paragraphs: [
        'VIBES وسيط يربطك بأصحاب الأماكن. صاحب المكان مسؤول عن المكان وخدماته، ونحن نساعد في حل أي مشكلة عبر الدعم ونظام النزاعات.',
      ],
    ),
    LegalSection(
      'التعديلات',
      paragraphs: [
        'قد نحدّث هذه الشروط، واستمرارك في استخدام المنصة بعد التحديث يعني موافقتك عليها.',
      ],
    ),
  ],
);

const _termsEn = LegalDoc(
  title: 'Terms of Use',
  updated: 'Last updated: 27 November 2026',
  webPath: '/terms',
  intro:
      'Welcome to VIBES. By using the app or vibesiraq.com you agree to these terms and to the Privacy Policy.',
  sections: [
    LegalSection(
      'Account',
      items: [
        LegalItem(
          'You sign up with your phone number and a 6-digit PIN. You are responsible for keeping your PIN secret and for any activity on your account.',
        ),
        LegalItem(
          'You must be 18 or older and your information must be accurate.',
        ),
        LegalItem('You can delete your account at any time inside the app.'),
      ],
    ),
    LegalSection(
      'Booking and payment',
      items: [
        LegalItem(
          'A booking request holds the slot temporarily; it is confirmed only after payment is made and reviewed.',
        ),
        LegalItem(
          'Prices are set by place owners; the final price is the one shown when the booking is confirmed.',
        ),
        LegalItem(
          'You must respect the number of guests, the booked time slot and the place rules.',
        ),
      ],
    ),
    LegalSection(
      'Cancellation and refunds',
      paragraphs: [
        'You can cancel an unpaid booking from the booking page. Cancelling a confirmed booking is done by a request reviewed under the cancellation policy shown in the app, and the amount may be refunded fully or partly depending on when you cancel.',
      ],
    ),
    LegalSection(
      'Content and conduct',
      items: [
        LegalItem(
          'Reviews, photos, posts and messages must be honest and appropriate.',
        ),
        LegalItem(
          'Sexual, violent, hateful, harassing or misleading content is prohibited. You can report any content or block any user inside the app; we review reports within 24 hours, remove violating content and suspend the account that posted it.',
          lead: 'Zero tolerance for objectionable content or abusive users:',
        ),
        LegalItem(
          'Using the platform for any illegal or abusive purpose, or trying to manipulate prices or bookings, is prohibited.',
        ),
      ],
    ),
    LegalSection(
      'Place owners',
      paragraphs: [
        'Farm and hall owners manage their bookings, calendar and prices from the Owner Portal at vibesiraq.com/owner, after the VIBES team verifies ownership and links the place to their account. Owners are responsible for the accuracy of their place information and prices and for honouring confirmed bookings.',
      ],
    ),
    LegalSection(
      'Liability',
      paragraphs: [
        'VIBES is an intermediary connecting you with place owners. The owner is responsible for the place and its services; we help resolve any issue through support and the dispute system.',
      ],
    ),
    LegalSection(
      'Changes',
      paragraphs: [
        'We may update these terms; continuing to use the platform after an update means you accept it.',
      ],
    ),
  ],
);
