import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/constants/api_constants.dart';
import '../../core/i18n/i18n.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/world_theme.dart';
import '../../shared/widgets/maison_chrome.dart';
import 'legal_content.dart';

/// سياسة الخصوصية / شروط الاستخدام — تُعرض كاملة داخل التطبيق
/// مع رابط النسخة الرسمية على الموقع.
class LegalScreen extends StatelessWidget {
  const LegalScreen({super.key, required this.kind});

  final LegalKind kind;

  @override
  Widget build(BuildContext context) {
    final doc = legalDoc(kind, en: I18n.isEn);
    final url = '${ApiConstants.server}${doc.webPath}';
    final p = context.world;
    final ink = VibesTheme.textPrimaryOf(context);
    final ink2 = VibesTheme.textSecondaryOf(context);
    final body = TextStyle(
      fontFamily: VibesFont.ui,
      fontSize: 14.5,
      height: 1.85,
      color: ink2,
    );
    final strong = body.copyWith(fontWeight: FontWeight.w800, color: ink);

    return Scaffold(
      body: MaisonWash(
        child: Column(
          children: [
            MaisonPageHeader(
              title: doc.title,
              kicker: 'VIBES',
              onBack: () =>
                  context.canPop() ? context.pop() : context.go('/profile'),
            ),
            Expanded(
              child: SelectionArea(
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(20, 4, 20, 36),
                  children: [
                    Text(
                      doc.updated,
                      style: TextStyle(
                        fontFamily: VibesFont.ui,
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: VibesTheme.textTertiaryOf(context),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(doc.intro, style: body),
                    for (final s in doc.sections) ...[
                      const SizedBox(height: 22),
                      Row(
                        children: [
                          Container(
                            width: 4,
                            height: 20,
                            decoration: BoxDecoration(
                              color: p.accent,
                              borderRadius: BorderRadius.circular(4),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              s.heading,
                              style: TextStyle(
                                fontFamily: VibesFont.ui,
                                fontSize: 17,
                                fontWeight: FontWeight.w900,
                                color: ink,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      for (final item in s.items)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 6),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: const EdgeInsets.only(top: 11),
                                child: Container(
                                  width: 5,
                                  height: 5,
                                  decoration: BoxDecoration(
                                    color: p.accentDeep,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text.rich(
                                  TextSpan(
                                    children: [
                                      if (item.lead != null)
                                        TextSpan(
                                          text: '${item.lead} ',
                                          style: strong,
                                        ),
                                      TextSpan(text: item.text),
                                    ],
                                  ),
                                  style: body,
                                ),
                              ),
                            ],
                          ),
                        ),
                      for (final para in s.paragraphs)
                        Padding(
                          padding: const EdgeInsets.only(top: 2, bottom: 6),
                          child: Text(para, style: body),
                        ),
                    ],
                    const SizedBox(height: 28),
                    _WebLinkCard(url: url),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _WebLinkCard extends StatelessWidget {
  const _WebLinkCard({required this.url});

  final String url;

  @override
  Widget build(BuildContext context) {
    final p = context.world;
    final display = url.replaceFirst(RegExp(r'^https?://'), '');
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: VibesTheme.surfaceOf(context),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: p.accent.withValues(alpha: .18)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.public_rounded, size: 20, color: p.accentDeep),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'النسخة الرسمية على الموقع'.tr,
                  style: TextStyle(
                    fontFamily: VibesFont.ui,
                    fontSize: 14,
                    fontWeight: FontWeight.w900,
                    color: VibesTheme.textPrimaryOf(context),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Directionality(
            textDirection: TextDirection.ltr,
            child: Text(
              display,
              style: TextStyle(
                fontFamily: VibesFont.ui,
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
                color: p.accentDeep,
                decoration: TextDecoration.underline,
              ),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: FilledButton.icon(
                  onPressed: () => launchUrl(
                    Uri.parse(url),
                    mode: LaunchMode.inAppBrowserView,
                  ),
                  icon: const Icon(Icons.open_in_new_rounded, size: 18),
                  label: Text(
                    'فتح في المتصفح'.tr,
                    style: TextStyle(
                      fontFamily: VibesFont.ui,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              OutlinedButton.icon(
                // الثيم يجعل الأزرار بعرض كامل — هنا داخل صف فنحدد العرض
                style: OutlinedButton.styleFrom(minimumSize: const Size(0, 48)),
                onPressed: () async {
                  await Clipboard.setData(ClipboardData(text: url));
                  if (!context.mounted) return;
                  ScaffoldMessenger.of(
                    context,
                  ).showSnackBar(SnackBar(content: Text('تم نسخ الرابط'.tr)));
                },
                icon: const Icon(Icons.copy_rounded, size: 18),
                label: Text(
                  'نسخ'.tr,
                  style: TextStyle(
                    fontFamily: VibesFont.ui,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
