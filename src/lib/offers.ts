import type { Offer } from '../api/types';
import { formatPrice } from './format';

export type PricedLine = {
  taskId: number;
  name: string;
  priceInCents: number;
  regularPriceInCents: number | null;
  offerId: number | null;
};

type Match = { price: number; offer: Offer };

/** Alle vergelijkingen gaan op naïeve ISO-strings, die lexicografisch sorteerbaar zijn. */
function employeeMatches(o: Offer, employeeId: number | null): boolean {
  if (o.employee_ids === null) return true;
  return employeeId !== null && o.employee_ids.includes(employeeId);
}

function bookable(o: Offer, now: string): boolean {
  return now <= o.bookable_until;
}

export function offerApplies(o: Offer, employeeId: number | null, time: string, now: string): boolean {
  return bookable(o, now) && o.valid_from <= time && time < o.valid_until && employeeMatches(o, employeeId);
}

function offerPrice(o: Offer, taskId: number, regular: number | undefined): number | null {
  const item = o.items.find((i) => i.task_id === taskId);
  if (!item) return null;
  if (item.price_in_cents !== null) return item.price_in_cents;
  if (item.discount_in_cents !== null && regular !== undefined) return Math.max(0, regular - item.discount_in_cents);
  return null;
}

function lowest(offers: Offer[], taskId: number, regular: number | undefined, applies: (o: Offer) => boolean): Match | null {
  let best: Match | null = null;
  for (const o of offers) {
    if (!applies(o)) continue;
    const price = offerPrice(o, taskId, regular);
    if (price !== null && (best === null || price < best.price)) best = { price, offer: o };
  }
  return best;
}

export function priceLines(
  tasks: { id: number; name: string; price_in_cents: number }[],
  ctx: { employeeId: number | null; time: string; now: string; offers: Offer[] },
): PricedLine[] {
  return tasks.map((t) => {
    const best = lowest(ctx.offers, t.id, t.price_in_cents, (o) =>
      offerApplies(o, ctx.employeeId, ctx.time, ctx.now),
    );
    return best
      ? {
          taskId: t.id,
          name: t.name,
          priceInCents: best.price,
          regularPriceInCents: t.price_in_cents,
          offerId: best.offer.id,
        }
      : { taskId: t.id, name: t.name, priceInCents: t.price_in_cents, regularPriceInCents: null, offerId: null };
  });
}

/** Hint op de dienststap, vóór er een tijd is gekozen: het tijdvak telt dus niet mee. */
export function offerHint(
  taskId: number,
  employeeId: number | null,
  offers: Offer[],
  now: string,
  regularPriceInCents?: number,
): string | null {
  // Zonder gewone prijs geeft een korting zonder vaste prijs geen hint.
  const best = lowest(offers, taskId, regularPriceInCents, (o) => bookable(o, now) && employeeMatches(o, employeeId));
  return best ? `Aanbieding: ${formatPrice(best.price)} (${best.offer.title})` : null;
}

export function slotHasOffer(
  taskIds: number[],
  employeeId: number | null,
  time: string,
  offers: Offer[],
  now: string,
): boolean {
  return offers.some(
    (o) => offerApplies(o, employeeId, time, now) && o.items.some((i) => taskIds.includes(i.task_id)),
  );
}
