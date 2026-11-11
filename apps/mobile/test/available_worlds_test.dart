import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:vibes/features/home/home_sections.dart';
import 'package:vibes/shared/data/property_providers.dart';
import 'package:vibes/shared/models/models.dart';

Property _place(PropertyType type) =>
    Property(id: type.name, name: type.name, type: type);

ProviderContainer _container(FutureOr<List<Property>> Function() load) {
  final container = ProviderContainer(
    overrides: [propertiesProvider(null).overrideWith((ref) => load())],
  );
  addTearDown(container.dispose);
  return container;
}

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  group('الأقسام الظاهرة حسب الأماكن', () {
    test('المزارع فقط حين لا توجد قاعات ولا تزيين', () async {
      final c = _container(() => [_place(PropertyType.farm)]);
      await c.read(propertiesProvider(null).future);
      expect(c.read(availableWorldsProvider), [HomeSection.farm]);
    });

    test('القسم يظهر بعد إضافة أول مكان له', () async {
      final c = _container(
        () => [_place(PropertyType.farm), _place(PropertyType.decoration)],
      );
      await c.read(propertiesProvider(null).future);
      expect(c.read(availableWorldsProvider), [
        HomeSection.farm,
        HomeSection.decoration,
      ]);
    });

    test('قسم المزارع يختفي أيضاً إن خلا وفي غيره أماكن', () async {
      final c = _container(() => [_place(PropertyType.hall)]);
      await c.read(propertiesProvider(null).future);
      expect(c.read(availableWorldsProvider), [HomeSection.hall]);
    });

    test('بلا أي مكان يبقى قسم واحد', () async {
      final c = _container(() => <Property>[]);
      await c.read(propertiesProvider(null).future);
      expect(c.read(availableWorldsProvider), [HomeSection.farm]);
    });

    test('قبل وصول الأماكن تُستعمل آخر قائمة محفوظة', () async {
      final pending = Completer<List<Property>>();
      final c = _container(() => pending.future);
      expect(c.read(availableWorldsProvider), [HomeSection.farm]);
      c.read(knownWorldsProvider.notifier).state = [
        HomeSection.farm,
        HomeSection.hall,
      ];
      expect(c.read(availableWorldsProvider), [
        HomeSection.farm,
        HomeSection.hall,
      ]);
    });

    test('القائمة تُحفظ وتُقرأ في التشغيل التالي', () async {
      final c = _container(() => [_place(PropertyType.hall)]);
      await c.read(propertiesProvider(null).future);
      c.read(availableWorldsProvider);
      await Future<void>.delayed(Duration.zero);
      expect(await readKnownWorlds(), [HomeSection.hall]);
    });
  });
}
