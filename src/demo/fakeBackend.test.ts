/** @jest-environment node */
import { createApi, type Api } from '../api/client';
import { ApiError } from '../api/errors';
import { amsterdamNow, setNow } from '../lib/clock';
import { createFakeBackend, FAKE_CODE, type FakeBackend } from './fakeBackend';
import { demoSeed } from './seed';

const TODAY = new Date('2026-12-22T09:00:00+01:00');

function setup(seed?: Parameters<typeof createFakeBackend>[0], signedIn = true) {
  setNow(() => TODAY);
  const backend = createFakeBackend({ ...(signedIn ? { token: 'tok' } : {}), ...seed });
  const onUnauthenticated = jest.fn();
  const api = createApi({
    baseUrl: 'https://api.test',
    fetch: backend.fetch,
    getToken: async () => backend.state.token,
    onUnauthenticated,
  });
  return { backend, api, onUnauthenticated };
}

async function rejection(p: Promise<unknown>): Promise<ApiError> {
  try {
    await p;
  } catch (e) {
    return e as ApiError;
  }
  throw new Error('verwachtte een fout');
}

const book = (api: Api, time = '2026-12-23T10:40:00', employee: number | null = 4) =>
  api.createAppointment({
    customer_name: 'Daan de Vries',
    employee,
    customer_desired_tasks: [7],
    customer_desired_time: time,
  });

describe('createFakeBackend', () => {
  it('verify zet het account op het e-mailadres waarmee is ingelogd (demo-seed)', async () => {
    const { api } = setup({ ...demoSeed(TODAY) }, false);
    const ok = await api.verifyCode('  Demo@DamsterBarbershop.nl ', FAKE_CODE);
    expect(ok.customer.email).toBe('demo@damsterbarbershop.nl');
    expect((await api.getMe()).email).toBe('demo@damsterbarbershop.nl');
  });

  it('verify accepteert alleen 123456', async () => {
    const { backend, api } = setup(undefined, false);

    const err = await rejection(api.verifyCode('kees@example.nl', '000000'));
    expect(err).toMatchObject({ status: 400, code: 'invalid_code' });
    expect(backend.state.token).toBeNull();

    const ok = await api.verifyCode('kees@example.nl', FAKE_CODE, 'iPhone van Kees');
    expect(ok.token).toBeTruthy();
    expect(backend.state.token).toBe(ok.token);
    expect(ok.customer.email).toBe('kees@example.nl');
    expect(backend.calls[1].body).toEqual({
      email: 'kees@example.nl',
      code: '123456',
      device_name: 'iPhone van Kees',
    });
  });

  it('requestCode geeft 202 en logout wist de sessie en het toestel', async () => {
    const { backend, api } = setup({ device: { platform: 'IOS', token: 'fcm' } });
    await expect(api.requestCode('kees@example.nl')).resolves.toBeUndefined();
    await api.logout();
    expect(backend.state.token).toBeNull();
    expect(backend.state.device).toBeNull();
  });

  it('app-endpoints zonder geldig token geven 401 unauthenticated', async () => {
    const { api, onUnauthenticated } = setup(undefined, false);
    const err = await rejection(api.getMe());
    expect(err).toMatchObject({ status: 401, code: 'unauthenticated' });
    expect(onUnauthenticated).not.toHaveBeenCalled(); // er ging geen token mee

    const wrong = createApi({
      baseUrl: 'https://api.test',
      fetch: setup({ token: 'goed' }).backend.fetch,
      getToken: async () => 'fout',
      onUnauthenticated,
    });
    await expect(wrong.getAppointments()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('config is publiek en info-routes geven nooit 401', async () => {
    const { backend, api } = setup(undefined, false);
    await expect(api.getConfig()).resolves.toMatchObject({ shop_phone: '+31616207474' });
    await expect(api.getEmployees()).resolves.toHaveLength(2);
    await expect(api.getTasks(null)).resolves.not.toHaveLength(0);
    await expect(api.getAvailableDates([7], 4)).resolves.toEqual([
      '2026-12-23',
      '2026-12-24',
      '2026-12-27',
    ]);
    await expect(api.getTimeslots([7], null, '2026-12-23')).resolves.toContain('10:40:00');
    expect(backend.calls.every((c) => c.auth === null)).toBe(true);
  });

  it('legt elk verzoek vast met methode, pad, query, body en auth', async () => {
    const { backend, api } = setup();
    await api.getTasks(4);
    await api.getAvailableDates([7, 8], 4);
    await api.getTimeslots([7, 8], null, '2026-12-23');
    await api.putDevice('ANDROID', 'fcm-1');

    expect(backend.calls[0]).toEqual({
      method: 'GET',
      path: '/api/v1/info/tasks',
      query: 'employee_id=4',
      body: null,
      auth: 'Bearer tok',
    });
    expect(backend.calls[1].query).toBe('desiredTasks=7,8&userId=4');
    expect(backend.calls[2].query).toBe('desiredTasks=7,8&desiredDate=2026-12-23');
    expect(backend.calls[3]).toMatchObject({
      method: 'PUT',
      path: '/api/v1/app/device',
      body: { platform: 'ANDROID', token: 'fcm-1' },
    });
    expect(backend.state.device).toEqual({ platform: 'ANDROID', token: 'fcm-1' });
    await api.deleteDevice();
    expect(backend.state.device).toBeNull();
  });

  it('getMe en updateMe werken, met validatie van telefoon en naam', async () => {
    const { backend, api } = setup();
    expect((await api.getMe()).name).toBe('Kees de Vries');

    const prefs = { reminder: true, loyalty: true, promotions: true };
    const me = await api.updateMe({
      name: 'Kees',
      phone_number: '06 1234-5678',
      notifications: prefs,
    });
    expect(me).toMatchObject({ name: 'Kees', phone_number: '0612345678', notifications: prefs });
    expect(me.promotions_consent_at).toBe('2026-12-22T09:00:00');
    expect(backend.state.customer).toEqual(me);

    expect(
      await rejection(api.updateMe({ name: 'Kees', phone_number: 'abc', notifications: prefs })),
    ).toMatchObject({ status: 400, code: 'invalid_phone', field: 'phone_number' });
    expect(
      await rejection(api.updateMe({ name: ' ', phone_number: '0612345678', notifications: prefs })),
    ).toMatchObject({ status: 400, code: 'invalid_request', field: 'name' });
  });

  it('getAppointments splitst op vandaag: upcoming oplopend, past aflopend', async () => {
    const { api } = setup();
    const list = await api.getAppointments();
    expect(list.upcoming.map((a) => a.id)).toEqual([123]);
    expect(list.past).toHaveLength(1);
    expect(list.past[0].time.startsWith('2026-11')).toBe(true);
    expect(list.cancelled).toHaveLength(1);
    expect(list.cancelled[0].by_customer).toBe(false);
  });

  it('createAppointment geeft 201 met AppAppointment en zet hem in upcoming', async () => {
    const { backend, api } = setup();
    const made = await book(api, '2026-12-23T14:00:00', null);

    expect(made).toMatchObject({
      time: '2026-12-23T14:00:00',
      end_time: '2026-12-23T14:30:00',
      employee: { id: 4, name: 'Kujtim Shabani' },
      customer_name: 'Daan de Vries',
      services: [{ id: 7, name: 'Knippen', price_in_cents: 3250, regular_price_in_cents: null }],
      total_price_in_cents: 3250,
      source: 'APP',
      can_cancel: true,
      checked_in: false,
    });
    expect(made.id).toBeGreaterThan(123);
    expect(backend.calls.at(-1)).toMatchObject({ method: 'POST', path: '/api/v1/app/appointments' });

    const { upcoming } = await api.getAppointments();
    expect(upcoming.map((a) => a.id)).toEqual([123, made.id]);
  });

  it('createAppointment rekent de aanbiedingsprijs uit het contract', async () => {
    const { api } = setup();
    const made = await book(api, '2026-12-23T10:40:00', null);
    expect(made).toMatchObject({
      services: [{ id: 7, name: 'Knippen', price_in_cents: 2850, regular_price_in_cents: 3250 }],
      total_price_in_cents: 2850,
      offer: { id: 1, title: 'Ochtendknip' },
    });
    const outside = await book(api, '2026-12-23T14:00:00', 4);
    expect(outside).toMatchObject({ total_price_in_cents: 3250, offer: null });
  });

  it('createAppointment kiest de gevraagde kapper en weigert onbekende taken', async () => {
    const { api } = setup();
    expect((await book(api, '2026-12-23T10:40:00', 5)).employee.id).toBe(5);
    await expect(
      api.createAppointment({
        customer_name: 'Daan',
        employee: 4,
        customer_desired_tasks: [999],
        customer_desired_time: '2026-12-23T10:40:00',
      }),
    ).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
  });

  it('createAppointment zonder telefoonnummer geeft 400 phone_required', async () => {
    const { backend, api } = setup();
    backend.state.customer = { ...backend.state.customer, phone_number: null };
    await expect(book(api)).rejects.toMatchObject({
      status: 400,
      code: 'phone_required',
      field: 'phone_number',
    });
  });

  it('createAppointment op een tijd buiten timeslots geeft 409 slot_unavailable', async () => {
    const { backend, api } = setup();
    const err = await rejection(book(api, '2026-12-23T10:41:00'));
    expect(err).toMatchObject({ status: 409, code: 'slot_unavailable' });
    expect(backend.state.appointments.map((a) => a.id)).not.toContain(124);
  });

  it('cancelAppointment: 404 onbekend, 409 buiten de grens, anders naar cancelled', async () => {
    const { backend, api } = setup();
    expect(await rejection(api.cancelAppointment(999))).toMatchObject({
      status: 404,
      code: 'not_found',
    });

    const late = await book(api);
    backend.state.appointments = backend.state.appointments.map((a) =>
      a.id === late.id ? { ...a, can_cancel: false } : a,
    );
    expect(await rejection(api.cancelAppointment(late.id))).toMatchObject({
      status: 409,
      code: 'cancel_window_passed',
    });
    expect(backend.state.appointments.some((a) => a.id === late.id)).toBe(true);

    await api.cancelAppointment(123);
    expect(backend.state.appointments.some((a) => a.id === 123)).toBe(false);
    expect(backend.state.cancelled[0]).toMatchObject({
      appointment_id: 123,
      time: '2026-12-22T12:30:00',
      employee_name: 'Kujtim Shabani',
      services: 'Knippen',
      cancelled_at: amsterdamNow(TODAY),
      by_customer: true,
    });
  });

  it('loyalty, offers en messages komen uit de state', async () => {
    const { api } = setup();
    expect(await api.getLoyalty()).toMatchObject({ stamps: 7, stamps_required: 10, full: false });
    const offers = await api.getOffers();
    expect(offers[0]).toMatchObject({ title: 'Ochtendknip', bookable_until: '2026-12-23T11:20:00' });
    expect(offers[0].items[0]).toMatchObject({ task_id: 7, price_in_cents: 2850 });
    const messages = await api.getMessages();
    expect(messages.map((m) => m.kind)).toEqual(['OFFER', 'MESSAGE']);
  });

  it('deleteMe wist klant, token en device', async () => {
    const { backend, api } = setup({ device: { platform: 'IOS', token: 'fcm' } });
    await api.deleteMe();
    expect(backend.state.token).toBeNull();
    expect(backend.state.device).toBeNull();
    expect(backend.state.customer).toMatchObject({ name: null, phone_number: null, known_names: [] });
    await expect(api.getMe()).rejects.toMatchObject({ status: 401 });
  });

  it('fail() overschrijft één route eenmalig', async () => {
    const { backend, api } = setup();
    backend.fail('GET', '/api/v1/app/loyalty', 500, 'boom', 'Kapot');

    expect(await rejection(api.getLoyalty())).toMatchObject({
      status: 500,
      code: 'boom',
      detail: 'Kapot',
    });
    await expect(api.getLoyalty()).resolves.toMatchObject({ stamps: 7 });
  });

  it('fail() accepteert een pad zonder /api/v1, een RegExp en een lege code', async () => {
    const { backend, api } = setup();
    backend.fail('get', '/app/me', 503, null);
    backend.fail('GET', /\/info\/tasks$/, 500, 'x');

    expect(await rejection(api.getMe())).toMatchObject({ status: 503, code: null });
    expect(await rejection(api.getTasks(null))).toMatchObject({ status: 500, code: 'x' });
    await expect(api.getTasks(null)).resolves.not.toHaveLength(0);
    // een andere methode of route blijft ongemoeid
    backend.fail('POST', '/app/me', 500, 'x');
    await expect(api.getMe()).resolves.toBeDefined();
  });

  it('fail() met status 0 is een netwerkfout', async () => {
    const { backend, api } = setup();
    backend.fail('GET', '/api/v1/app/config', 0, null);
    expect(await rejection(api.getConfig())).toMatchObject({ status: 0, code: 'network' });
    await expect(api.getConfig()).resolves.toBeDefined();
  });

  it('antwoordt op een onbekende route met 404 en op ongeldige JSON met 400 invalid_request', async () => {
    const { backend } = setup();
    const missing = await backend.fetch('https://api.test/api/v1/app/nergens', {
      headers: { Authorization: 'Bearer tok' },
    });
    expect(missing.status).toBe(404);

    const bad = await backend.fetch('https://api.test/api/v1/app/auth/verify', {
      method: 'POST',
      body: '{kapot',
    });
    expect(bad.status).toBe(400);
    expect(bad.headers.get('content-type')).toContain('application/problem+json');
    expect(await bad.json()).toMatchObject({ code: 'invalid_request' });
  });

  it('staat een seed toe en kan met demoSeed draaien', async () => {
    setNow(() => new Date('2026-12-22T09:00:00+01:00'));
    const backend: FakeBackend = createFakeBackend({ ...demoSeed(TODAY), token: 'tok' });
    const api = createApi({
      baseUrl: 'https://api.test',
      fetch: backend.fetch,
      getToken: async () => 'tok',
      onUnauthenticated: jest.fn(),
    });
    await expect(api.getLoyalty()).resolves.toMatchObject({ stamps: 7 });
  });
});

describe('demoSeed', () => {
  const at = new Date('2026-12-22T09:00:00+01:00');

  it('zet bij scenario kaart-vol de stempelkaart vol en laat de standaard ongemoeid', () => {
    expect(demoSeed(at, 'kaart-vol').loyalty).toMatchObject({ stamps: 10, stamps_required: 10, full: true });
    expect(demoSeed(at, undefined).loyalty).toMatchObject({ stamps: 7, full: false });
    expect(demoSeed(at, 'onbekend').loyalty).toMatchObject({ stamps: 7, full: false });
  });

  it('heeft vandaag om 14:30 een afspraak, 7 van 10 stempels en de aanbieding Ochtendknip', () => {
    const s = demoSeed(at);
    expect(s.appointments.some((a) => a.time === '2026-12-22T14:30:00')).toBe(true);
    expect(s.loyalty).toMatchObject({ enabled: true, stamps: 7, stamps_required: 10 });

    const offer = s.offers.find((o) => o.title === 'Ochtendknip');
    expect(offer).toBeDefined();
    expect(offer!.items[0]).toMatchObject({ task_name: 'Knippen', price_in_cents: 2850 });
    expect(s.tasks.find((t) => t.id === offer!.items[0].task_id)).toMatchObject({
      name: 'Knippen',
      price_in_cents: 3250,
    });
    expect(offer!.valid_from > '2026-12-22T23:59:59').toBe(true);
    expect(s.availableDates[0] > '2026-12-22').toBe(true);
    expect(s.availableDates).toContain(offer!.valid_from.slice(0, 10));
    expect(s.messages.length).toBeGreaterThanOrEqual(2);
  });

  it('is relatief aan het gegeven moment en toont geen "test" of "demo" in teksten', () => {
    const s = demoSeed(new Date('2027-03-10T20:00:00Z'));
    expect(s.appointments.some((a) => a.time === '2027-03-10T14:30:00')).toBe(true);
    expect(s.availableDates[0] > '2027-03-10').toBe(true);
    expect(JSON.stringify(s).toLowerCase()).not.toMatch(/test|demo/);
  });

  it('tijdstippen in de seed hebben nooit een tijdzone', () => {
    const s = demoSeed(at);
    for (const a of s.appointments) expect(a.time).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/);
  });
});
