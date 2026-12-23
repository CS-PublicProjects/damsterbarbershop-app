import type { Offer } from '../api/types';
import { offerApplies, offerHint, priceLines, slotHasOffer } from './offers';

const offer = (over: Partial<Offer> = {}): Offer => ({
  id: 1,
  title: 'Ochtendknip',
  body: '',
  image_url: null,
  valid_from: '2026-12-22T09:00:00',
  valid_until: '2026-12-22T12:00:00',
  bookable_until: '2026-12-22T11:20:00',
  employee_ids: null,
  items: [{ task_id: 7, task_name: 'Knippen', price_in_cents: 2850, discount_in_cents: null }],
  ...over,
});

const tasks = [{ id: 7, name: 'Knippen', price_in_cents: 3250 }];
const ctx = (over: Record<string, unknown> = {}) => ({
  employeeId: 4 as number | null,
  time: '2026-12-22T10:00:00',
  now: '2026-12-22T08:00:00',
  offers: [offer()],
  ...over,
});

describe('priceLines', () => {
  it('geeft een vaste prijs binnen het tijdvak', () => {
    expect(priceLines(tasks, ctx())).toEqual([
      { taskId: 7, name: 'Knippen', priceInCents: 2850, regularPriceInCents: 3250, offerId: 1 },
    ]);
  });

  it('rekent korting in centen en gaat nooit onder 0', () => {
    const o = offer({ items: [{ task_id: 7, task_name: 'Knippen', price_in_cents: null, discount_in_cents: 5000 }] });
    expect(priceLines(tasks, ctx({ offers: [o] }))[0].priceInCents).toBe(0);
    const o2 = offer({ items: [{ task_id: 7, task_name: 'Knippen', price_in_cents: null, discount_in_cents: 500 }] });
    expect(priceLines(tasks, ctx({ offers: [o2] }))[0].priceInCents).toBe(2750);
  });

  it('laat de laagste winnen bij overlap', () => {
    const b = offer({
      id: 2,
      items: [{ task_id: 7, task_name: 'Knippen', price_in_cents: null, discount_in_cents: 500 }],
    });
    const lines = priceLines(tasks, ctx({ offers: [offer(), b] }));
    expect(lines[0]).toMatchObject({ priceInCents: 2750, offerId: 2, regularPriceInCents: 3250 });
  });

  it('geeft de gewone prijs buiten het tijdvak, op de eindtijd en na bookable_until', () => {
    const plain = { priceInCents: 3250, regularPriceInCents: null, offerId: null };
    expect(priceLines(tasks, ctx({ time: '2026-12-22T12:00:00' }))[0]).toMatchObject(plain);
    expect(priceLines(tasks, ctx({ time: '2026-12-22T08:59:00' }))[0]).toMatchObject(plain);
    expect(priceLines(tasks, ctx({ now: '2026-12-22T11:21:00' }))[0]).toMatchObject(plain);
  });

  it('geldt nog op bookable_until zelf en vanaf valid_from', () => {
    expect(priceLines(tasks, ctx({ now: '2026-12-22T11:20:00', time: '2026-12-22T09:00:00' }))[0].offerId).toBe(1);
  });

  it('geeft diensten buiten de aanbieding de gewone prijs', () => {
    const lines = priceLines([...tasks, { id: 8, name: 'Baard', price_in_cents: 2000 }], ctx());
    expect(lines[1]).toMatchObject({ priceInCents: 2000, offerId: null });
  });

  it('beperkt tot bepaalde kappers', () => {
    const o = offer({ employee_ids: [4] });
    expect(priceLines(tasks, ctx({ offers: [o], employeeId: 4 }))[0].offerId).toBe(1);
    expect(priceLines(tasks, ctx({ offers: [o], employeeId: 5 }))[0].offerId).toBeNull();
    expect(priceLines(tasks, ctx({ offers: [o], employeeId: null }))[0].offerId).toBeNull();
  });

  it('laat geen voorkeur alleen de aanbiedingen voor alle kappers toepassen', () => {
    expect(priceLines(tasks, ctx({ employeeId: null }))[0].offerId).toBe(1);
  });
});

describe('offerApplies', () => {
  it('controleert het tijdvak, bookable_until en de kapper', () => {
    expect(offerApplies(offer(), 4, '2026-12-22T10:00:00', '2026-12-22T08:00:00')).toBe(true);
    expect(offerApplies(offer(), 4, '2026-12-22T12:00:00', '2026-12-22T08:00:00')).toBe(false);
    expect(offerApplies(offer(), 4, '2026-12-22T10:00:00', '2026-12-22T11:21:00')).toBe(false);
    expect(offerApplies(offer({ employee_ids: [5] }), 4, '2026-12-22T10:00:00', '2026-12-22T08:00:00')).toBe(false);
  });
});

describe('offerHint', () => {
  it('toont de laagste aanbiedingsprijs', () => {
    expect(offerHint(7, 4, [offer()], '2026-12-22T08:00:00')).toBe('Aanbieding: €28,50 (Ochtendknip)');
    const b = offer({ id: 2, title: 'Actie', items: [{ task_id: 7, task_name: 'Knippen', price_in_cents: 2500, discount_in_cents: null }] });
    expect(offerHint(7, 4, [offer(), b], '2026-12-22T08:00:00')).toBe('Aanbieding: €25,00 (Actie)');
  });

  it('negeert het tijdvak maar niet bookable_until, kapper of dienst', () => {
    expect(offerHint(7, 4, [offer()], '2026-12-21T08:00:00')).not.toBeNull();
    expect(offerHint(7, 4, [offer()], '2026-12-22T11:21:00')).toBeNull();
    expect(offerHint(7, 5, [offer({ employee_ids: [4] })], '2026-12-22T08:00:00')).toBeNull();
    expect(offerHint(7, null, [offer({ employee_ids: [4] })], '2026-12-22T08:00:00')).toBeNull();
    expect(offerHint(9, 4, [offer()], '2026-12-22T08:00:00')).toBeNull();
  });

  it('geeft een hint voor een korting als de gewone prijs bekend is', () => {
    const discount = offer({
      items: [{ task_id: 7, task_name: 'Knippen', price_in_cents: null, discount_in_cents: 500 }],
    });
    expect(offerHint(7, 4, [discount], '2026-12-22T08:00:00', 3250)).toBe('Aanbieding: €27,50 (Ochtendknip)');
    expect(offerHint(7, 4, [discount], '2026-12-22T08:00:00')).toBeNull();
  });

  it('geeft null zonder aanbiedingen', () => {
    expect(offerHint(7, 4, [], '2026-12-22T08:00:00')).toBeNull();
  });
});

describe('slotHasOffer', () => {
  it('is waar als een gekozen dienst op dat moment een aanbieding heeft', () => {
    expect(slotHasOffer([7, 9], 4, '2026-12-22T10:00:00', [offer()], '2026-12-22T08:00:00')).toBe(true);
    expect(slotHasOffer([9], 4, '2026-12-22T10:00:00', [offer()], '2026-12-22T08:00:00')).toBe(false);
    expect(slotHasOffer([7], 4, '2026-12-22T13:00:00', [offer()], '2026-12-22T08:00:00')).toBe(false);
  });
});
