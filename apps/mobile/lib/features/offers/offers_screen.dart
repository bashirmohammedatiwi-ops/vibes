import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/i18n/i18n.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../shared/data/marketplace_providers.dart';
import '../../shared/widgets/maison_chrome.dart';
import '../../shared/widgets/maison_shapes.dart';
import '../../shared/widgets/vibes_widgets.dart';
import '../booking/booking_providers.dart';

class OffersScreen extends ConsumerWidget {
  const OffersScreen({super.key, this.highlightId});

  final String? highlightId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final offers = ref.watch(offersProvider);
    return Scaffold(
      body: MaisonWash(
        child: Column(
          children: [
            MaisonPageHeader(
              title: 'العروض الخاصة'.tr,
              kicker: 'مختارات الموسم'.tr,
              onBack: () => context.pop(),
            ),
            Expanded(
              child: offers.when(
                loading: () => ListView(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
                  children: const [
                    ShimmerBox(height: 176, radius: VibesRadius.md),
                    SizedBox(height: 10),
                    ShimmerBox(height: 176, radius: VibesRadius.md),
                  ],
                ),
                error: (e, _) => ErrorCanvas(
                  message: maisonError(e),
                  onRetry: () => ref.invalidate(offersProvider),
                ),
                data: (list) {
                  if (list.isEmpty) {
                    return EmptyCanvas(
                      icon: Icons.local_offer_outlined,
                      title: 'لا عروض حالياً'.tr,
                      subtitle: 'عندما يرسل المالك سعراً خاصاً سيظهر هنا'.tr,
                    );
                  }
                  final rows = [...list];
                  final hid = highlightId;
                  if (hid != null && hid.isNotEmpty) {
                    rows.sort((a, b) {
                      if (a.id == hid) return -1;
                      if (b.id == hid) return 1;
                      return 0;
                    });
                  }
                  return ListView.separated(
                    padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
                    itemCount: rows.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (context, i) {
                      final o = rows[i];
                      final pending = o.status == 'PENDING';
                      final statusColor = pending
                          ? Vibes.teal
                          : o.status == 'ACCEPTED'
                          ? SemanticColors.success
                          : Vibes.inkTertiary;
                      return FolioPanel(
                        railColor: statusColor,
                        borderColor: highlightId == o.id
                            ? Vibes.teal.withValues(alpha: .55)
                            : null,
                        shadows: Vibes.card,
                        child: Padding(
                          padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      o.propertyName ?? 'عرض سعر'.tr,
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleSmall
                                          ?.copyWith(
                                            fontWeight: FontWeight.w800,
                                          ),
                                    ),
                                  ),
                                  StatusPill(
                                    label: pending
                                        ? 'بانتظار الرد'.tr
                                        : o.status == 'ACCEPTED'
                                        ? 'مقبول'.tr
                                        : 'منتهٍ'.tr,
                                    color: statusColor,
                                    compact: true,
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              PriceText(o.amount, compact: true),
                              if (o.startDate != null && o.endDate != null) ...[
                                const SizedBox(height: 4),
                                Text(
                                  '${_short(o.startDate!)} → ${_short(o.endDate!.subtract(const Duration(days: 1)))}',
                                  style: Theme.of(context).textTheme.labelSmall,
                                ),
                              ],
                              if (o.message.isNotEmpty) ...[
                                const SizedBox(height: 6),
                                Text(o.message),
                              ],
                              if (pending) ...[
                                const SizedBox(height: 12),
                                Row(
                                  children: [
                                    Expanded(
                                      child: VibesButton(
                                        label: 'قبول العرض'.tr,
                                        onPressed: () async {
                                          try {
                                            final data = await ref
                                                .read(apiClientProvider)
                                                .post(
                                                  '/api/offers/${o.id}/respond',
                                                  body: {'accept': true},
                                                );
                                            ref.invalidate(offersProvider);
                                            ref.invalidate(myBookingsProvider);
                                            final booking = data is Map
                                                ? data['booking']
                                                : null;
                                            final bookingId = booking is Map
                                                ? booking['id'] as String?
                                                : null;
                                            if (!context.mounted) return;
                                            if (bookingId != null) {
                                              context.push(
                                                '/booking/$bookingId',
                                              );
                                            } else {
                                              ScaffoldMessenger.of(
                                                context,
                                              ).showSnackBar(
                                                SnackBar(
                                                  content: Text(
                                                    'تم قبول العرض وإنشاء الحجز' // i18n-ok
                                                        .tr,
                                                  ),
                                                ),
                                              );
                                            }
                                          } catch (e) {
                                            if (!context.mounted) return;
                                            ScaffoldMessenger.of(
                                              context,
                                            ).showSnackBar(
                                              SnackBar(
                                                content: Text(maisonError(e)),
                                              ),
                                            );
                                          }
                                        },
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    VibesButton(
                                      label: 'رفض'.tr,
                                      small: true,
                                      ghost: true,
                                      expanded: false,
                                      onPressed: () async {
                                        await ref
                                            .read(apiClientProvider)
                                            .post(
                                              '/api/offers/${o.id}/respond',
                                              body: {'accept': false},
                                            );
                                        ref.invalidate(offersProvider);
                                      },
                                    ),
                                  ],
                                ),
                              ],
                              if (o.bookingId != null) ...[
                                const SizedBox(height: 8),
                                VibesButton(
                                  label: 'فتح الحجز'.tr,
                                  small: true,
                                  ghost: true,
                                  expanded: false,
                                  onPressed: () =>
                                      context.push('/booking/${o.bookingId}'),
                                ),
                              ],
                            ],
                          ),
                        ),
                      );
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

const _enMonths = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/// تاريخ قصير: «4/11» بالعربية و«Nov 4» بالإنجليزية.
String _short(DateTime d) =>
    I18n.isEn ? '${_enMonths[d.month - 1]} ${d.day}' : '${d.day}/${d.month}';
