import type { QueryKey } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import type { PushData } from './push';

export type PushRoute = '/' | '/afspraken' | '/kaart' | '/kaart/berichten';

const TABLE: Record<string, { route: PushRoute; keys: QueryKey[] }> = {
  CONFIRMATION: { route: '/afspraken', keys: [qk.appointments, qk.me] },
  REMINDER: { route: '/', keys: [qk.appointments] },
  DELAY: { route: '/', keys: [qk.appointments] },
  CANCELLED_BY_SHOP: { route: '/afspraken', keys: [qk.appointments] },
  STAMP: { route: '/kaart', keys: [qk.loyalty] },
  CARD_FULL: { route: '/kaart', keys: [qk.loyalty] },
  OFFER: { route: '/kaart/berichten', keys: [qk.offers, qk.messages] },
  MESSAGE: { route: '/kaart/berichten', keys: [qk.messages] },
};

const FALLBACK = { route: '/' as PushRoute, keys: [qk.appointments] as QueryKey[] };

function entry(data: PushData) {
  const type = data.type;
  return typeof type === 'string' && Object.hasOwn(TABLE, type) ? TABLE[type] : FALLBACK;
}

/** Hoofdlettergevoelig; een onbekend of ontbrekend type gaat naar Vandaag. */
export function routeForPush(data: PushData): PushRoute {
  return entry(data).route;
}

export function queryKeysForPush(data: PushData): QueryKey[] {
  return [...entry(data).keys];
}
