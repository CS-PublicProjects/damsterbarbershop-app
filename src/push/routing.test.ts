import { qk } from '../api/queryKeys';
import { queryKeysForPush, routeForPush } from './routing';

describe('routeForPush', () => {
  it.each([
    ['CONFIRMATION', '/afspraken', [qk.appointments, qk.me]],
    ['REMINDER', '/', [qk.appointments]],
    ['DELAY', '/', [qk.appointments]],
    ['CANCELLED_BY_SHOP', '/afspraken', [qk.appointments]],
    ['STAMP', '/kaart', [qk.loyalty]],
    ['CARD_FULL', '/kaart', [qk.loyalty]],
    ['OFFER', '/kaart/berichten', [qk.offers, qk.messages]],
    ['MESSAGE', '/kaart/berichten', [qk.messages]],
  ])('%s gaat naar %s', (type, route, keys) => {
    expect(routeForPush({ type })).toBe(route);
    expect(queryKeysForPush({ type })).toEqual(keys);
  });

  it('valt terug op Vandaag', () => {
    for (const data of [{}, { type: 'NIEUW_TYPE' }, { type: 'stamp' }]) {
      expect(routeForPush(data)).toBe('/');
      expect(queryKeysForPush(data)).toEqual([qk.appointments]);
    }
  });
});
