import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/i18n/i18n.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../shared/models/models.dart';
import '../../shared/widgets/maison_chrome.dart';
import '../../shared/widgets/maison_shapes.dart';
import '../../shared/widgets/vibes_widgets.dart';
import '../chat/call_screen.dart';
import '../property/place_experience_ui.dart';
import 'provider_data.dart';
import 'provider_ui.dart';
import '../../core/theme/world_theme.dart';
import '../property/shift_calendar_ui.dart';

final providerBookingDetailProvider = FutureProvider.family<Booking, String>((
  ref,
  id,
) async {
  final data = await ref
      .watch(apiClientProvider)
      .get('/api/provider/bookings/$id');
  return Booking.fromJson(data as Map<String, dynamic>);
});

class ProviderBookingDetailScreen extends ConsumerWidget {
  const ProviderBookingDetailScreen({super.key, required this.bookingId});

  final String bookingId;

  Future<void> _setStatus(
    BuildContext context,
    WidgetRef ref,
    String status,
    Booking booking,
  ) async {
    if (status == 'CANCELLED') {
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          backgroundColor: Vibes.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
          ),
          title: Text(
            'إلغاء هذا الحجز؟'.tr,
            style: TextStyle(
              fontFamily: VibesFont.ui,
              fontWeight: FontWeight.w900,
            ),
          ),
          content: Text(
            'سيُبلَّغ الضيف ويعود اليوم متاحاً في التقويم.'.tr,
            style: TextStyle(fontFamily: VibesFont.ui, height: 1.5),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              style: TextButton.styleFrom(foregroundColor: ownerNavy),
              child: Text('تراجع'.tr),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              style: FilledButton.styleFrom(
                backgroundColor: SemanticColors.danger,
                shape: const StadiumBorder(),
              ),
              child: Text('نعم، إلغاء'.tr),
            ),
          ],
        ),
      );
      if (ok != true) return;
    }
    HapticFeedback.mediumImpact();
    try {
      final client = ref.read(apiClientProvider);
      if (booking.isExternal && status == 'CANCELLED') {
        await cancelExternalBooking(client, booking.id);
      } else {
        await updateBookingStatus(client, booking.id, status);
      }
      ref.invalidate(providerBookingDetailProvider(bookingId));
      ref.invalidate(providerOverviewProvider);
      ref.invalidate(providerBookingsProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              status == 'CONFIRMED' ? 'تم تأكيد الحجز'.tr : 'تم إلغاء الحجز'.tr,
            ),
          ),
        );
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(maisonError(e))));
      }
    }
  }

  Future<void> _openChat(BuildContext context, WidgetRef ref) async {
    try {
      final data = await ref
          .read(apiClientProvider)
          .post('/api/conversations/booking', body: {'bookingId': bookingId});
      final id = (data as Map<String, dynamic>)['id'] as String?;
      if (context.mounted && id != null) context.push('/chat/$id');
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(maisonError(e))));
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detail = ref.watch(providerBookingDetailProvider(bookingId));

    return Scaffold(
      backgroundColor: WorldPalette.owner.canvas,
      body: detail.when(
        loading: () => const Center(child: ThreadProgress(width: 120)),
        error: (e, _) => ErrorCanvas(
          message: maisonError(e),
          onRetry: () =>
              ref.invalidate(providerBookingDetailProvider(bookingId)),
        ),
        data: (booking) {
          final guest = booking.userName ?? booking.guestName ?? 'ضيف'.tr;
          final phone = booking.userPhone ?? booking.guestPhone;
          final pay = booking.payment;

          return Column(
            children: [
              MaisonPageHeader(
                title: 'تفاصيل الحجز'.tr,
                onBack: () => context.pop(),
              ),
              Expanded(
                child: RefreshIndicator(
                  color: ownerNavy,
                  onRefresh: () async =>
                      ref.invalidate(providerBookingDetailProvider(bookingId)),
                  child: ListView(
                    physics: const AlwaysScrollableScrollPhysics(
                      parent: BouncingScrollPhysics(),
                    ),
                    padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
                    children: [
                      Row(
                        children: [
                          const OwnerBrassRule(),
                          const Spacer(),
                          if (booking.isExternal)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: ownerPaper,
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: ownerLine),
                              ),
                              child: Text(
                                'حجز خارجي'.tr,
                                style: TextStyle(
                                  fontFamily: VibesFont.ui,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: placeInk2,
                                ),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      GestureDetector(
                        onTap: () =>
                            context.push('/property/${booking.propertyId}'),
                        child: Text(
                          booking.propertyName ?? 'مكان'.tr,
                          style: TextStyle(
                            fontFamily: VibesFont.ui,
                            fontSize: 22,
                            fontWeight: FontWeight.w900,
                            color: ownerNavy,
                            decoration: TextDecoration.underline,
                            decorationColor: ownerGoldDeep,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      PlaceShiftBadge(
                        shift: booking.shift,
                        external: booking.isExternal,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        '${_dateAr(booking.startDate)} · $guest',
                        style: TextStyle(
                          fontFamily: VibesFont.ui,
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: placeInk2,
                          height: 1.5,
                        ),
                      ),
                      const SizedBox(height: 20),
                      _DetailCard(
                        children: [
                          _DetailRow(
                            label: 'الحالة'.tr,
                            value: booking.statusLabelAr,
                            valueColor: _statusColor(booking.status),
                          ),
                          _DetailRow(
                            label: 'المبلغ'.tr,
                            value: '{amount} د.ع'.trArgs({
                              'amount': PriceText.format(booking.ownerAmount),
                            }),
                            valueBold: true,
                          ),
                          if (booking.loyaltyDiscount > 0) ...[
                            _DetailRow(
                              label: 'خصم الولاء على المنصة'.tr,
                              value: '{amount} د.ع'.trArgs({
                                'amount': PriceText.format(
                                  booking.loyaltyDiscount,
                                ),
                              }),
                            ),
                            _DetailRow(
                              label: 'يدفع الزبون'.tr,
                              value: '{amount} د.ع'.trArgs({
                                'amount': PriceText.format(booking.totalPrice),
                              }),
                            ),
                          ],
                          if (booking.guests > 0)
                            _DetailRow(
                              label: 'الضيوف'.tr,
                              value: '${booking.guests}',
                            ),
                          if (pay != null)
                            _DetailRow(
                              label: 'الدفع'.tr,
                              value: pay.isPaid
                                  ? 'مدفوع'.tr
                                  : 'بانتظار الدفع'.tr,
                            ),
                          if (booking.invoiceNumber != null)
                            _DetailRow(
                              label: 'الفاتورة'.tr,
                              value: booking.invoiceNumber!,
                            ),
                        ],
                      ),
                      if (booking.notes != null &&
                          booking.notes!.trim().isNotEmpty) ...[
                        const SizedBox(height: 14),
                        _DetailCard(
                          children: [
                            Text(
                              'ملاحظات'.tr,
                              style: TextStyle(
                                fontFamily: VibesFont.ui,
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                                color: placeInk2,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              booking.notes!,
                              style: TextStyle(
                                fontFamily: VibesFont.ui,
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                                color: ownerNavy,
                                height: 1.55,
                              ),
                            ),
                          ],
                        ),
                      ],
                      const SizedBox(height: 18),
                      OwnerSectionTitle('تواصل مع الضيف'.tr),
                      Wrap(
                        spacing: 10,
                        runSpacing: 10,
                        children: [
                          if (phone != null) ...[
                            _ContactChip(
                              icon: Icons.call_outlined,
                              label: 'اتصال'.tr,
                              onTap: () => _launchTel(phone),
                            ),
                            _ContactChip(
                              icon: Icons.chat_outlined,
                              label: 'واتساب'.tr,
                              onTap: () => _launchWhatsApp(phone),
                            ),
                            _ContactChip(
                              icon: Icons.copy_outlined,
                              label: 'نسخ الرقم'.tr,
                              onTap: () {
                                Clipboard.setData(ClipboardData(text: phone));
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text('تم نسخ الرقم'.tr)),
                                );
                              },
                            ),
                          ],
                          if (!booking.isExternal)
                            _ContactChip(
                              icon: Icons.forum_outlined,
                              label: 'رسالة'.tr,
                              onTap: () => _openChat(context, ref),
                            ),
                          _ContactChip(
                            icon: Icons.videocam_outlined,
                            label: 'مكالمة بالتطبيق'.tr,
                            onTap: () =>
                                startCall(ref, context, bookingId: booking.id),
                          ),
                        ],
                      ),
                      if (booking.status == BookingStatus.pending &&
                          !booking.isExternal) ...[
                        const SizedBox(height: 24),
                        VibesButton(
                          label: 'تأكيد الحجز'.tr,
                          onPressed: () =>
                              _setStatus(context, ref, 'CONFIRMED', booking),
                        ),
                        const SizedBox(height: 10),
                        VibesButton(
                          label: 'رفض الحجز'.tr,
                          ghost: true,
                          onPressed: () =>
                              _setStatus(context, ref, 'CANCELLED', booking),
                        ),
                      ],
                      if (booking.isExternal &&
                          booking.status != BookingStatus.cancelled) ...[
                        const SizedBox(height: 24),
                        VibesButton(
                          label: 'إلغاء الحجز الخارجي'.tr,
                          ghost: true,
                          onPressed: () =>
                              _setStatus(context, ref, 'CANCELLED', booking),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  static String _dateAr(DateTime d) => ownerFullDate(d);

  static Color _statusColor(BookingStatus s) => switch (s) {
    BookingStatus.confirmed => SemanticColors.success,
    BookingStatus.completed => SemanticColors.success,
    BookingStatus.cancelled => SemanticColors.danger,
    _ => ownerGoldDeep,
  };

  static Future<void> _launchTel(String phone) async {
    final uri = Uri.parse('tel:$phone');
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  static Future<void> _launchWhatsApp(String phone) async {
    final uri = Uri.parse(
      'https://wa.me/${phone.replaceFirst(RegExp(r'^\+'), '')}',
    );
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }
}

class _DetailCard extends StatelessWidget {
  const _DetailCard({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: ownerPaper,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: ownerLine),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: children,
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({
    required this.label,
    required this.value,
    this.valueBold = false,
    this.valueColor,
  });

  final String label;
  final String value;
  final bool valueBold;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Text(
            label,
            style: TextStyle(
              fontFamily: VibesFont.ui,
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: placeInk2,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: TextStyle(
                fontFamily: VibesFont.ui,
                fontSize: valueBold ? 16 : 14,
                fontWeight: valueBold ? FontWeight.w900 : FontWeight.w800,
                color: valueColor ?? ownerNavy,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ContactChip extends StatelessWidget {
  const _ContactChip({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Vibes.surface,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: ownerLine),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 18, color: ownerNavy),
              const SizedBox(width: 6),
              Text(
                label,
                style: TextStyle(
                  fontFamily: VibesFont.ui,
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: ownerNavy,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
