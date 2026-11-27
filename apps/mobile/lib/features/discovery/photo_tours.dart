import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/i18n/i18n.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/world_theme.dart';
import '../../core/utils/vibes_net_image.dart';
import '../../shared/data/property_providers.dart';
import '../../shared/models/models.dart';
import '../../shared/widgets/vibes_widgets.dart';
import '../../shared/widgets/world_ui.dart';

/// جولات بالصور — تظهر في «استكشف» حين لا توجد جولات فيديو بعد،
/// فلا يبقى التبويب فارغاً: كل مكان صفحة كاملة بصوره وسعره وزر الحجز.
class PhotoTours extends ConsumerWidget {
  const PhotoTours({super.key, required this.empty, this.world});

  /// ما يُعرض إن لم توجد أماكن بصور أصلاً (رسالة «لا جولات»).
  final Widget empty;

  /// العالم المختار (farm / hall / decoration) أو الكل.
  final String? world;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ref
        .watch(propertiesProvider(null))
        .when(
          loading: () => const ColoredBox(color: Colors.black),
          error: (_, _) => empty,
          data: (all) {
            final places = all
                .where((p) => world == null || p.type.name == world)
                .where((p) => p.media.any((m) => m.kind == MediaKind.image))
                .toList();
            if (places.isEmpty) return empty;
            return PageView.builder(
              scrollDirection: Axis.vertical,
              itemCount: places.length,
              onPageChanged: (_) => HapticFeedback.selectionClick(),
              itemBuilder: (context, i) => _PhotoTourPage(place: places[i]),
            );
          },
        );
  }
}

class _PhotoTourPage extends StatefulWidget {
  const _PhotoTourPage({required this.place});

  final Property place;

  @override
  State<_PhotoTourPage> createState() => _PhotoTourPageState();
}

class _PhotoTourPageState extends State<_PhotoTourPage> {
  int _photo = 0;

  num get _fromPrice {
    final p = widget.place;
    final prices = <num>[
      p.pricePerDay,
      if (p.priceMorningShift != null) p.priceMorningShift!,
      if (p.priceEveningShift != null) p.priceEveningShift!,
    ].where((v) => v > 0).toList()..sort();
    return prices.isEmpty ? p.pricePerDay : prices.first;
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.place;
    final palette = context.world;
    final photos = p.media
        .where((m) => m.kind == MediaKind.image)
        .map((m) => m.posterUrl ?? m.url)
        .take(8)
        .toList();
    final place = [p.cityName, p.provinceName].whereType<String>().join(' · ');
    final bottom = MediaQuery.paddingOf(context).bottom;

    return Stack(
      fit: StackFit.expand,
      children: [
        const ColoredBox(color: Colors.black),
        PageView.builder(
          itemCount: photos.length,
          onPageChanged: (i) => setState(() => _photo = i),
          itemBuilder: (context, i) => VibesNetImage(
            url: photos[i],
            fit: BoxFit.cover,
            memCacheWidth: 1080,
          ),
        ),
        // تظليل لقراءة النص
        const IgnorePointer(
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Color(0x66000000),
                  Color(0x00000000),
                  Color(0x00000000),
                  Color(0xE6000000),
                ],
                stops: [0, .22, .48, 1],
              ),
            ),
          ),
        ),
        Positioned(
          left: 20,
          right: 20,
          bottom: 104 + bottom,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              if (photos.length > 1)
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Row(
                    children: [
                      for (var i = 0; i < photos.length; i++)
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          margin: const EdgeInsetsDirectional.only(end: 5),
                          width: i == _photo ? 18 : 6,
                          height: 6,
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(
                              alpha: i == _photo ? 1 : .45,
                            ),
                            borderRadius: BorderRadius.circular(6),
                          ),
                        ),
                    ],
                  ),
                ),
              Text(
                'جولة بالصور'.tr,
                style: TextStyle(
                  fontFamily: VibesFont.ui,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w800,
                  color: palette.accentLight,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                p.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontFamily: VibesFont.ui,
                  fontSize: 26,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                  height: 1.25,
                ),
              ),
              if (place.isNotEmpty || p.capacity > 0) ...[
                const SizedBox(height: 6),
                // قطع منفصلة: أسماء المدن عربية دائماً فلا تختلط بنص إنجليزي
                Wrap(
                  spacing: 14,
                  runSpacing: 4,
                  children: [
                    if (place.isNotEmpty)
                      _Meta(icon: Icons.place_outlined, text: place),
                    if (p.capacity > 0)
                      _Meta(
                        icon: Icons.groups_rounded,
                        text: '{n} ضيف'.trN(p.capacity),
                      ),
                  ],
                ),
              ],
              if (_fromPrice > 0) ...[
                const SizedBox(height: 10),
                PriceText(_fromPrice, onDark: true),
              ],
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: _GlassButton(
                      label: 'تفاصيل المكان'.tr,
                      icon: Icons.photo_library_outlined,
                      onTap: () => context.push('/property/${p.id}'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: WorldButton(
                      label: 'احجز الآن'.tr,
                      icon: Icons.event_available_rounded,
                      height: 50,
                      onTap: () => context.push('/book/${p.id}'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _GlassButton extends StatelessWidget {
  const _GlassButton({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white.withValues(alpha: .14),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: Colors.white.withValues(alpha: .28)),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: SizedBox(
          height: 50,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 18, color: Colors.white),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontFamily: VibesFont.ui,
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Meta extends StatelessWidget {
  const _Meta({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 16, color: Colors.white.withValues(alpha: .8)),
        const SizedBox(width: 4),
        Text(
          text,
          style: TextStyle(
            fontFamily: VibesFont.ui,
            fontSize: 13.5,
            fontWeight: FontWeight.w700,
            color: Colors.white.withValues(alpha: .85),
          ),
        ),
      ],
    );
  }
}
