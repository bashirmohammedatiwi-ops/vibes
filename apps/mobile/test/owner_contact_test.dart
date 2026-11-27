import 'package:flutter_test/flutter_test.dart';
import 'package:vibes/shared/models/models.dart';

Map<String, dynamic> _booking(String status, [Map<String, dynamic>? contact]) => {
  'id': 'b1',
  'propertyId': 'p1',
  'startDate': '2026-12-01T00:00:00.000Z',
  'endDate': '2026-12-02T00:00:00.000Z',
  'status': status,
  'property': {'name': 'مزرعة', 'phone': null, 'whatsapp': null},
  'ownerContact': contact,
};

void main() {
  test('no owner contact before the booking is confirmed', () {
    final b = Booking.fromJson(_booking('PENDING'));
    expect(b.ownerContact, isNull);
  });

  test('confirmed booking exposes the owner number', () {
    final b = Booking.fromJson(
      _booking('CONFIRMED', {'name': 'بشير', 'phone': '9647735567009', 'placePhone': null, 'whatsapp': null}),
    );
    expect(b.ownerContact?.hasNumber, isTrue);
    expect(b.ownerContact?.callNumber, '9647735567009');
    expect(b.ownerContact?.whatsappNumber, '9647735567009');
  });

  test('place numbers take priority when set', () {
    const c = OwnerContact(name: 'x', phone: '9647700000001', placePhone: '07701112233', whatsapp: '07709998877');
    expect(c.callNumber, '07701112233');
    expect(c.whatsappNumber, '07709998877');
  });
}
