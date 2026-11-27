import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vibes/core/i18n/i18n.dart';
import 'package:vibes/core/theme/app_theme.dart';
import 'package:vibes/core/theme/world_theme.dart';
import 'package:vibes/features/legal/legal_content.dart';
import 'package:vibes/features/legal/legal_screen.dart';

Widget _app(Widget child) {
  final theme = Appearance.isDark ? VibesTheme.dark() : VibesTheme.light();
  return MaterialApp(
    theme: applyWorld(theme, WorldPalette.farm),
    locale: Locale(I18n.locale),
    supportedLocales: const [Locale('ar'), Locale('en')],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: child,
  );
}

void main() {
  tearDown(() {
    I18n.locale = 'ar';
    Appearance.isDark = false;
  });

  test('Arabic and English documents have the same structure', () {
    for (final kind in LegalKind.values) {
      final ar = legalDoc(kind, en: false);
      final en = legalDoc(kind, en: true);
      expect(ar.webPath, en.webPath);
      expect(ar.sections.length, en.sections.length);
      for (var i = 0; i < ar.sections.length; i++) {
        expect(ar.sections[i].items.length, en.sections[i].items.length);
        expect(ar.sections[i].paragraphs.length, en.sections[i].paragraphs.length);
      }
    }
  });

  for (final kind in LegalKind.values) {
    for (final locale in ['ar', 'en']) {
      for (final dark in [false, true]) {
        testWidgets('${kind.name} renders in full with web link: $locale ${dark ? 'dark' : 'light'}', (tester) async {
          I18n.locale = locale;
          Appearance.isDark = dark;
          await tester.binding.setSurfaceSize(const Size(360, 800));
          addTearDown(() => tester.binding.setSurfaceSize(null));
          await tester.pumpWidget(_app(LegalScreen(kind: kind)));
          await tester.pump(const Duration(milliseconds: 300));
          expect(tester.takeException(), isNull);

          final doc = legalDoc(kind, en: locale == 'en');
          expect(find.text(doc.title), findsOneWidget);

          // آخر قسم ورابط الموقع موجودان في نهاية الصفحة
          await tester.scrollUntilVisible(find.textContaining('vibesiraq.com${doc.webPath}'), 400);
          expect(find.text(doc.sections.last.heading), findsOneWidget);
          expect(tester.takeException(), isNull);
        });
      }
    }
  }
}
