import { BookingStatus, UserRole } from '@prisma/client';
import {
  maskMessageForBroadcast,
  maskPersonFor,
  ownerContactVisible,
  withoutPlaceContact,
} from './contact-privacy';

describe('contact privacy', () => {
  const owner = { id: 'owner', role: UserRole.PROVIDER, phone: '9647700000001', name: 'مالك' };
  const staff = { id: 'staff', role: UserRole.STAFF, phone: '9647700000002', name: 'دعم' };
  const customer = { id: 'cust', role: UserRole.CUSTOMER, phone: '9647700000003', name: 'زبون' };

  it('shows owner contact only for confirmed or completed bookings', () => {
    expect(ownerContactVisible(BookingStatus.CONFIRMED)).toBe(true);
    expect(ownerContactVisible(BookingStatus.COMPLETED)).toBe(true);
    for (const s of [BookingStatus.PENDING, BookingStatus.AWAITING_PAYMENT, BookingStatus.CANCELLED, BookingStatus.DISPUTED]) {
      expect(ownerContactVisible(s)).toBe(false);
    }
    expect(ownerContactVisible(null)).toBe(false);
  });

  it('removes place phone and whatsapp', () => {
    expect(withoutPlaceContact({ name: 'x', phone: '1', whatsapp: '2' })).toEqual({ name: 'x', phone: null, whatsapp: null });
  });

  it('hides the owner and staff phone from customers in chat', () => {
    expect(maskPersonFor(customer, owner)?.phone).toBeNull();
    expect(maskPersonFor(customer, staff)?.phone).toBeNull();
    expect(maskPersonFor(customer, customer)?.phone).toBe(customer.phone);
  });

  it('keeps the customer phone for the owner, and everything for staff', () => {
    expect(maskPersonFor(owner, customer)?.phone).toBe(customer.phone);
    expect(maskPersonFor(staff, owner)?.phone).toBe(owner.phone);
    expect(maskPersonFor(owner, owner)?.phone).toBe(owner.phone);
  });

  it('never broadcasts a non-customer sender phone', () => {
    const fromOwner = maskMessageForBroadcast({ id: 'm', body: 'hi', sender: owner });
    expect(fromOwner.sender.phone).toBeNull();
    expect(fromOwner.sender.name).toBe('مالك');
    const fromCustomer = maskMessageForBroadcast({ id: 'm', sender: customer });
    expect(fromCustomer.sender.phone).toBe(customer.phone);
    expect(maskMessageForBroadcast({ type: 'call-ended' })).toEqual({ type: 'call-ended' });
  });
});
