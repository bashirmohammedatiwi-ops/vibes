import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/i18n/i18n.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/world_theme.dart';
import '../../features/auth/auth_controller.dart';

/// رقم دعم أجواء — ظاهر دائماً في صفحات المكان والحجز.
/// (رقم صاحب المكان لا يظهر إلا داخل الحجز بعد تأكيده.)
/// الرقم يُضبط من لوحة الإدارة ← الإعدادات (supportPhone).
class SupportContactStrip extends ConsumerWidget {
  const SupportContactStrip({super.key, this.compact = false});

  /// نسخة مضغوطة بلا إطار — داخل بطاقة أخرى.
  final bool compact;

  static String digits(String v) {
    var d = v.replaceAll(RegExp(r'\D'), '');
    if (d.startsWith('0')) d = '964${d.substring(1)}';
    return d;
  }

  static String display(String v) {
    final d = digits(v);
    if (d.startsWith('964') && d.length == 13) {
      final local = '0${d.substring(3)}';
      return '${local.substring(0, 4)} ${local.substring(4, 7)} ${local.substring(7)}';
    }
    return v;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(appSettingsProvider).value;
    final raw = settings?.supportPhone?.trim();
    if (raw == null || raw.isEmpty) return const SizedBox.shrink();
    final email = settings?.supportEmail?.trim() ?? '';
    final number = digits(raw);
    final p = context.world;

    Widget action(IconData icon, String tooltip, VoidCallback onTap) => Tooltip(
      message: tooltip,
      child: InkResponse(
        onTap: () {
          HapticFeedback.selectionClick();
          onTap();
        },
        radius: 26,
        child: Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: p.accentDeep.withValues(alpha: .09),
            border: Border.all(color: p.accentDeep.withValues(alpha: .18)),
          ),
          child: Icon(icon, size: 19, color: p.accentDeep),
        ),
      ),
    );

    final row = Row(
      children: [
        Container(
          width: 38,
          height: 38,
          decoration: BoxDecoration(
            color: p.accentFaint,
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(
            Icons.support_agent_rounded,
            size: 21,
            color: p.accentDeep,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'دعم أجواء — للاستفسار والحجز'.tr,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontFamily: VibesFont.ui,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w800,
                  color: Vibes.inkSecondary,
                ),
              ),
              Directionality(
                textDirection: TextDirection.ltr,
                child: Text(
                  display(raw),
                  style: TextStyle(
                    fontFamily: VibesFont.ui,
                    fontSize: 15,
                    fontWeight: FontWeight.w900,
                    color: Vibes.ink,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ),
            ],
          ),
        ),
        action(
          Icons.call_rounded,
          'اتصال'.tr,
          () => launchUrl(Uri.parse('tel:+$number')),
        ),
        const SizedBox(width: 8),
        action(
          Icons.forum_rounded,
          'واتساب'.tr,
          () => launchUrl(
            Uri.parse('https://wa.me/$number'),
            mode: LaunchMode.externalApplication,
          ),
        ),
        if (email.isNotEmpty) ...[
          const SizedBox(width: 8),
          action(
            Icons.mail_outline_rounded,
            email,
            () => launchUrl(Uri.parse('mailto:$email')),
          ),
        ],
      ],
    );

    if (compact) return row;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Vibes.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: p.accent.withValues(alpha: .12)),
      ),
      child: row,
    );
  }
}
