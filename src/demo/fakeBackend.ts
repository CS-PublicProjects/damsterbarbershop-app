import type {
  AppAppointment,
  AppConfig,
  AppCustomer,
  AppMessage,
  CancelledAppointment,
  CreateAppointmentRequest,
  DevicePlatform,
  InfoEmployee,
  InfoTask,
  Loyalty,
  Offer,
  UpdateMeRequest,
} from '../api/types';
import { amsterdamNow, amsterdamToday, now } from '../lib/clock';
import { priceLines } from '../lib/offers';

export const FAKE_CODE = '123456';

export type FakeState = {
  customer: AppCustomer;
  token: string | null;
  appointments: AppAppointment[];
  cancelled: CancelledAppointment[];
  loyalty: Loyalty;
  offers: Offer[];
  messages: AppMessage[];
  employees: InfoEmployee[];
  tasks: InfoTask[];
  availableDates: string[];
  timeslots: string[];
  config: AppConfig;
  device: { platform: DevicePlatform; token: string } | null;
};

export type FakeCall = {
  method: string;
  /** Het volledige pad, bijvoorbeeld `/api/v1/app/me`. */
  path: string;
  /** De ruwe querystring zonder `?`. */
  query: string;
  body: unknown;
  auth: string | null;
};

export type FakeBackend = {
  fetch: typeof fetch;
  state: FakeState;
  calls: FakeCall[];
  /**
   * Overschrijft één route eenmalig. `path` is het volledige pad, het pad zonder `/api/v1`
   * of een RegExp. Status 0 is een netwerkfout: de fetch gooit dan een TypeError.
   */
  fail(method: string, path: string | RegExp, status: number, code: string | null, detail?: string): void;
};

const API_PREFIX = '/api/v1';

function defaultState(): FakeState {
  const knippen: InfoTask = {
    id: 7,
    name: 'Knippen',
    price_in_cents: 3250,
    duration_in_minutes: 30,
    active: true,
    is_active: true,
    category: { id: 1, name: 'Knippen', position: 1, is_active: true },
  };
  const task = (id: number, name: string, price: number, minutes: number, cat: InfoTask['category']): InfoTask => ({
    id,
    name,
    price_in_cents: price,
    duration_in_minutes: minutes,
    active: true,
    is_active: true,
    category: cat,
  });
  const baardCat = { id: 2, name: 'Baard', position: 2, is_active: true };
  const kapper = { id: 4, name: 'Kujtim Shabani' };
  return {
    customer: {
      email: 'kees@example.nl',
      name: 'Kees de Vries',
      phone_number: '0612345678',
      known_names: ['Kees de Vries', 'Daan de Vries'],
      notifications: { reminder: true, loyalty: true, promotions: false },
      promotions_consent_at: null,
    },
    token: null,
    employees: [
      { id: 4, first_name: 'Kujtim', last_name: 'Shabani' },
      { id: 5, first_name: 'Ardit', last_name: 'Berisha' },
    ],
    tasks: [
      knippen,
      task(8, 'Knippen + Baard', 5000, 45, knippen.category),
      task(9, 'Baard trimmen', 2000, 15, baardCat),
    ],
    availableDates: ['2026-12-23', '2026-12-24', '2026-12-27'],
    timeslots: ['09:00:00', '10:40:00', '11:20:00', '14:00:00'],
    offers: [
      {
        id: 1,
        title: 'Ochtendknip',
        body: 'Knippen voor €28,50 in plaats van €32,50, tot 12 uur.',
        image_url: null,
        valid_from: '2026-12-23T09:00:00',
        valid_until: '2026-12-23T12:00:00',
        bookable_until: '2026-12-23T11:20:00',
        employee_ids: null,
        items: [{ task_id: 7, task_name: 'Knippen', price_in_cents: 2850, discount_in_cents: null }],
      },
    ],
    appointments: [
      {
        id: 123,
        time: '2026-12-22T12:30:00',
        end_time: '2026-12-22T13:00:00',
        employee: { ...kapper, avatar_url: null },
        customer_name: 'Kees de Vries',
        services: [{ id: 7, name: 'Knippen', price_in_cents: 2850, regular_price_in_cents: 3250 }],
        total_price_in_cents: 2850,
        offer: { id: 1, title: 'Ochtendknip' },
        source: 'APP',
        can_cancel: true,
        cancel_deadline: '2026-12-22T10:30:00',
        delay_minutes: null,
        expected_time: null,
        checked_in: false,
        loyalty_redeemed: false,
      },
      {
        id: 101,
        time: '2026-11-17T10:40:00',
        end_time: '2026-11-17T11:10:00',
        employee: { ...kapper, avatar_url: null },
        customer_name: 'Kees de Vries',
        services: [{ id: 7, name: 'Knippen', price_in_cents: 3250, regular_price_in_cents: null }],
        total_price_in_cents: 3250,
        offer: null,
        source: 'SITE',
        can_cancel: false,
        cancel_deadline: '2026-11-17T08:40:00',
        delay_minutes: null,
        expected_time: null,
        checked_in: true,
        loyalty_redeemed: false,
      },
    ],
    cancelled: [
      {
        appointment_id: 98,
        time: '2026-11-03T14:00:00',
        employee_name: 'Ardit Berisha',
        services: 'Knippen',
        cancelled_at: '2026-11-02T16:20:00',
        by_customer: false,
      },
    ],
    loyalty: {
      enabled: true,
      qr_payload: 'damster:card:abc',
      stamps: 7,
      stamps_required: 10,
      reward_text: 'gratis knipbeurt',
      full: false,
    },
    messages: [
      {
        id: 2,
        kind: 'OFFER',
        title: 'Ochtendknip',
        body: 'Morgenochtend knippen voor €28,50. Boek voor 11:20.',
        image_url: null,
        sent_at: '2026-12-22T08:00:00',
        offer_id: 1,
      },
      {
        id: 1,
        kind: 'MESSAGE',
        title: 'Openingstijden rond de feestdagen',
        body: 'Op eerste kerstdag zijn we gesloten. Tweede kerstdag zijn we vanaf 10:00 open.',
        image_url: null,
        sent_at: '2026-12-15T10:00:00',
        offer_id: null,
      },
    ],
    config: {
      min_version_ios: '1.0.0',
      min_version_android: '1.0.0',
      cancel_hours: 2,
      reminder_minutes: 30,
      loyalty_enabled: true,
      loyalty_stamps_required: 10,
      loyalty_reward_text: 'gratis knipbeurt',
      shop_phone: '+31616207474',
    },
    device: null,
  };
}

const STATUS_TITLES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
};

function problem(status: number, code: string | null, detail?: string, field?: string): Response {
  const body: Record<string, unknown> = {
    type: 'about:blank',
    title: STATUS_TITLES[status] ?? 'Error',
    status,
  };
  if (detail !== undefined) body.detail = detail;
  if (code !== null) body.code = code;
  if (field !== undefined) body.field = field;
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/problem+json' },
  });
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const empty = (status: number) => new Response(null, { status });

// Tijden zijn lokale tijd zonder zone; rekenen doen we daarom in UTC op dezelfde cijfers.
function shiftMinutes(time: string, minutes: number): string {
  const d = new Date(`${time}Z`);
  d.setUTCMinutes(d.getUTCMinutes() + minutes);
  return d.toISOString().slice(0, 19);
}

const normalizeSlot = (t: string) => (t.length === 5 ? `${t}:00` : t);

type AppService = AppAppointment['services'][number];

type Pricing = { services: AppService[]; offer: AppAppointment['offer'] };

function priceServices(
  tasks: InfoTask[],
  ctx: { employeeId: number | null; time: string; now: string; offers: Offer[] },
): Pricing {
  const lines = priceLines(
    tasks.map((t) => ({ id: t.id ?? 0, name: t.name ?? '', price_in_cents: t.price_in_cents ?? 0 })),
    ctx,
  );
  const offerId = lines.find((l) => l.offerId !== null)?.offerId ?? null;
  const offer = ctx.offers.find((o) => o.id === offerId);
  return {
    services: lines.map((l) => ({
      id: l.taskId,
      name: l.name,
      price_in_cents: l.priceInCents,
      regular_price_in_cents: l.regularPriceInCents,
    })),
    offer: offer ? { id: offer.id, title: offer.title } : null,
  };
}

function cleanPhone(raw: string): string | null {
  const stripped = raw.replace(/[\s\-()]/g, '');
  return /^\+?[0-9]{9,15}$/.test(stripped) ? stripped : null;
}

export function createFakeBackend(seed: Partial<FakeState> = {}): FakeBackend {
  const state: FakeState = { ...defaultState(), ...seed };
  const calls: FakeCall[] = [];
  const overrides: {
    method: string;
    path: string | RegExp;
    status: number;
    code: string | null;
    detail?: string;
  }[] = [];
  let sessions = 0;

  const matches = (o: (typeof overrides)[number], method: string, path: string) => {
    if (o.method !== method) return false;
    if (o.path instanceof RegExp) return o.path.test(path);
    return o.path === path || o.path === path.slice(API_PREFIX.length);
  };

  function nextId(): number {
    const ids = [...state.appointments.map((a) => a.id), ...state.cancelled.map((c) => c.appointment_id)];
    return Math.max(100, ...ids) + 1;
  }

  function createAppointment(b: CreateAppointmentRequest): Response {
    if (!state.customer.phone_number) {
      return problem(400, 'phone_required', 'Vul eerst je telefoonnummer in.', 'phone_number');
    }
    const tasks = (b.customer_desired_tasks ?? []).map((id) => state.tasks.find((t) => t.id === id));
    const employee =
      b.employee === null || b.employee === undefined
        ? state.employees[0]
        : state.employees.find((e) => e.id === b.employee);
    const time = b.customer_desired_time;
    if (
      !b.customer_name?.trim() ||
      tasks.length === 0 ||
      tasks.some((t) => !t) ||
      !employee ||
      typeof time !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(time)
    ) {
      return problem(400, 'invalid_request', 'De aanvraag is niet geldig.');
    }
    const start = time.length === 16 ? `${time}:00` : time;
    if (!state.timeslots.map(normalizeSlot).includes(start.slice(11))) {
      return problem(409, 'slot_unavailable', 'Deze tijd is helaas niet meer beschikbaar. Kies een andere tijd.');
    }
    const found = tasks as InfoTask[];
    const { services, offer } = priceServices(found, {
      employeeId: b.employee ?? null,
      time: start,
      now: amsterdamNow(now()),
      offers: state.offers,
    });
    const minutes = found.reduce((sum, t) => sum + (t.duration_in_minutes ?? 0), 0);
    const deadline = shiftMinutes(start, -state.config.cancel_hours * 60);
    const created: AppAppointment = {
      id: nextId(),
      time: start,
      end_time: shiftMinutes(start, minutes),
      employee: {
        id: employee.id ?? 0,
        name: `${employee.first_name ?? ''} ${employee.last_name ?? ''}`.trim(),
        avatar_url: null,
      },
      customer_name: b.customer_name.trim(),
      services,
      total_price_in_cents: services.reduce((sum, s) => sum + s.price_in_cents, 0),
      offer,
      source: 'APP',
      can_cancel: amsterdamNow(now()) < deadline,
      cancel_deadline: deadline,
      delay_minutes: null,
      expected_time: null,
      checked_in: false,
      loyalty_redeemed: false,
    };
    state.appointments = [...state.appointments, created];
    return json(created, 201);
  }

  function cancelAppointment(rawId: string): Response {
    const id = Number(rawId);
    const found = state.appointments.find((a) => a.id === id);
    if (!found) return problem(404, 'not_found', 'Deze afspraak bestaat niet.');
    if (!found.can_cancel) {
      return problem(
        409,
        'cancel_window_passed',
        'Je kunt deze afspraak niet meer in de app annuleren. Bel de zaak.',
      );
    }
    state.appointments = state.appointments.filter((a) => a.id !== id);
    state.cancelled = [
      {
        appointment_id: found.id,
        time: found.time,
        employee_name: found.employee.name,
        services: found.services.map((s) => s.name).join(', '),
        cancelled_at: amsterdamNow(now()),
        by_customer: true,
      },
      ...state.cancelled,
    ];
    return empty(204);
  }

  function updateMe(b: UpdateMeRequest): Response {
    if (typeof b?.name !== 'string' || !b.name.trim()) {
      return problem(400, 'invalid_request', 'Vul je naam in.', 'name');
    }
    const phone = typeof b.phone_number === 'string' ? cleanPhone(b.phone_number) : null;
    if (!phone) {
      return problem(400, 'invalid_phone', 'Dit telefoonnummer lijkt niet te kloppen.', 'phone_number');
    }
    const was = state.customer.notifications.promotions;
    state.customer = {
      ...state.customer,
      name: b.name.trim(),
      phone_number: phone,
      notifications: b.notifications,
      promotions_consent_at:
        b.notifications.promotions && !was
          ? amsterdamNow(now())
          : b.notifications.promotions
            ? state.customer.promotions_consent_at
            : null,
    };
    return json(state.customer);
  }

  function appointments(): Response {
    const today = amsterdamToday(now());
    const upcoming = state.appointments.filter((a) => a.time.slice(0, 10) >= today);
    const past = state.appointments.filter((a) => a.time.slice(0, 10) < today);
    return json({
      upcoming: [...upcoming].sort((a, b) => a.time.localeCompare(b.time)),
      past: [...past].sort((a, b) => b.time.localeCompare(a.time)),
      cancelled: state.cancelled,
    });
  }

  function handle(method: string, path: string, body: unknown, bodyOk: boolean, authed: boolean): Response {
    const route = path.startsWith(API_PREFIX) ? path.slice(API_PREFIX.length) : null;
    if (route === null) return problem(404, 'not_found', 'Onbekend adres.');

    // Publiek: alleen inloggen en de config. `info/**` is nooit beveiligd (contractpunt 10).
    const isPublic =
      route.startsWith('/info/') ||
      route === '/app/auth/code' ||
      route === '/app/auth/verify' ||
      route === '/app/config';
    if (!isPublic && !authed) {
      return problem(401, 'unauthenticated', 'Je bent niet ingelogd.');
    }
    if (!bodyOk) return problem(400, 'invalid_request', 'De aanvraag is niet geldig.');
    const b = (body ?? {}) as Record<string, unknown>;
    const key = `${method} ${route}`;

    switch (key) {
      case 'POST /app/auth/code':
        return empty(202);
      case 'POST /app/auth/verify': {
        if (b.code !== FAKE_CODE) {
          return problem(400, 'invalid_code', 'Deze code klopt niet of is verlopen.');
        }
        sessions += 1;
        state.token = `fake-token-${sessions}`;
        // Zoals de echte API: het account is dat van het e-mailadres waarmee is ingelogd.
        if (typeof b.email === 'string' && b.email.trim() !== '') {
          state.customer = { ...state.customer, email: b.email.trim().toLowerCase() };
        }
        return json({ token: state.token, customer: state.customer });
      }
      case 'POST /app/auth/logout':
        state.token = null;
        state.device = null;
        return empty(204);
      case 'GET /app/config':
        return json(state.config);
      case 'GET /app/me':
        return json(state.customer);
      case 'PUT /app/me':
        return updateMe(b as unknown as UpdateMeRequest);
      case 'DELETE /app/me':
        state.customer = {
          ...state.customer,
          name: null,
          phone_number: null,
          known_names: [],
          promotions_consent_at: null,
          notifications: { reminder: true, loyalty: true, promotions: false },
        };
        state.token = null;
        state.device = null;
        return empty(204);
      case 'PUT /app/device':
        state.device = { platform: b.platform as DevicePlatform, token: String(b.token) };
        return empty(204);
      case 'DELETE /app/device':
        state.device = null;
        return empty(204);
      case 'GET /app/appointments':
        return appointments();
      case 'POST /app/appointments':
        return createAppointment(b as unknown as CreateAppointmentRequest);
      case 'GET /app/loyalty':
        return json(state.loyalty);
      case 'GET /app/offers':
        return json(state.offers);
      case 'GET /app/messages':
        return json(state.messages);
      case 'GET /info/employees':
        return json(state.employees);
      case 'GET /info/tasks':
        return json(state.tasks);
      case 'GET /info/appointments':
        return json(state.availableDates);
      case 'GET /info/timeslots':
        return json(state.timeslots);
    }
    const cancel = /^DELETE \/app\/appointments\/(\d+)$/.exec(key);
    if (cancel) return cancelAppointment(cancel[1]);
    return problem(404, 'not_found', 'Onbekend adres.');
  }

  const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = new Request(input as RequestInfo, init);
    const url = new URL(request.url);
    const method = request.method.toUpperCase();
    const text = await request.text();
    let body: unknown = null;
    let bodyOk = true;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        bodyOk = false;
      }
    }
    const auth = request.headers.get('authorization');
    calls.push({ method, path: url.pathname, query: url.search.replace(/^\?/, ''), body, auth });

    const at = overrides.findIndex((o) => matches(o, method, url.pathname));
    if (at >= 0) {
      const [o] = overrides.splice(at, 1);
      if (o.status === 0) throw new TypeError('Network request failed');
      return problem(o.status, o.code, o.detail);
    }

    const authed = state.token !== null && auth === `Bearer ${state.token}`;
    return handle(method, url.pathname, body, bodyOk, authed);
  }) as typeof fetch;

  return {
    fetch: fakeFetch,
    state,
    calls,
    fail(method, path, status, code, detail) {
      overrides.push({ method: method.toUpperCase(), path, status, code, detail });
    },
  };
}
