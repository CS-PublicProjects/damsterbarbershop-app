import type { AppAppointment, InfoTask } from '../api/types';
import { amsterdamNow, amsterdamToday } from '../lib/clock';
import type { FakeState } from './fakeBackend';

const DAY = 86_400_000;

/** Rekent met kalenderdagen ('yyyy-MM-dd') zonder tijdzone-effecten. */
function addDays(date: string, days: number): string {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() + days * DAY).toISOString().slice(0, 10);
}

const isSunday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() === 0;

function addMinutes(time: string, minutes: number): string {
  return new Date(new Date(`${time}Z`).getTime() + minutes * 60_000).toISOString().slice(0, 19);
}

/** Voorbeelddata relatief aan `at`, voor de demomodus en de winkelscreenshots. */
export function demoSeed(at: Date, scenario: string | undefined = process.env.EXPO_PUBLIC_DEMO_SCENARIO): FakeState {
  const cardFull = scenario === 'kaart-vol';
  const today = amsterdamToday(at);
  const nowLocal = amsterdamNow(at);
  const cancelHours = 2;

  const availableDates: string[] = [];
  for (let n = 1; availableDates.length < 8; n += 1) {
    const day = addDays(today, n);
    if (!isSunday(day)) availableDates.push(day);
  }
  const offerDay = availableDates[0];

  const knippenCat = { id: 1, name: 'Knippen', position: 1, is_active: true };
  const baardCat = { id: 2, name: 'Baard', position: 2, is_active: true };
  const task = (id: number, name: string, price: number, minutes: number, category: InfoTask['category']): InfoTask => ({
    id,
    name,
    price_in_cents: price,
    duration_in_minutes: minutes,
    active: true,
    is_active: true,
    category,
  });

  const kujtim = { id: 4, name: 'Kujtim Shabani', avatar_url: null };
  const ardit = { id: 5, name: 'Ardit Berisha', avatar_url: null };

  const appointment = (
    id: number,
    time: string,
    employee: AppAppointment['employee'],
    customerName: string,
    service: { id: number; name: string; price: number; minutes: number },
    source: AppAppointment['source'],
    extra: Partial<AppAppointment> = {},
  ): AppAppointment => {
    const deadline = addMinutes(time, -cancelHours * 60);
    return {
      id,
      time,
      end_time: addMinutes(time, service.minutes),
      employee,
      customer_name: customerName,
      services: [
        { id: service.id, name: service.name, price_in_cents: service.price, regular_price_in_cents: null },
      ],
      total_price_in_cents: service.price,
      offer: null,
      source,
      can_cancel: nowLocal < deadline,
      cancel_deadline: deadline,
      delay_minutes: null,
      expected_time: null,
      checked_in: false,
      loyalty_redeemed: false,
      ...extra,
    };
  };

  const knippen = { id: 7, name: 'Knippen', price: 3250, minutes: 30 };
  const knippenBaard = { id: 8, name: 'Knippen + Baard', price: 5000, minutes: 45 };

  return {
    customer: {
      email: 'klant@example.nl',
      name: 'Daan de Vries',
      phone_number: '0612345678',
      known_names: ['Daan de Vries', 'Sem de Vries'],
      notifications: { reminder: true, loyalty: true, promotions: false },
      promotions_consent_at: null,
    },
    token: null,
    employees: [
      { id: 4, first_name: 'Kujtim', last_name: 'Shabani' },
      { id: 5, first_name: 'Ardit', last_name: 'Berisha' },
    ],
    tasks: [
      task(7, 'Knippen', 3250, 30, knippenCat),
      task(8, 'Knippen + Baard', 5000, 45, knippenCat),
      task(9, 'Baard trimmen', 2000, 15, baardCat),
      task(10, 'Kinderknipbeurt', 2500, 30, knippenCat),
    ],
    availableDates,
    timeslots: ['09:00:00', '09:40:00', '10:40:00', '11:20:00', '13:00:00', '14:00:00', '15:20:00', '16:40:00'],
    offers: [
      {
        id: 1,
        title: 'Ochtendknip',
        body: 'Elke ochtend tot 12 uur knippen voor €28,50 in plaats van €32,50.',
        image_url: null,
        valid_from: `${offerDay}T09:00:00`,
        valid_until: `${offerDay}T12:00:00`,
        bookable_until: `${offerDay}T11:20:00`,
        employee_ids: null,
        items: [{ task_id: 7, task_name: 'Knippen', price_in_cents: 2850, discount_in_cents: null }],
      },
    ],
    appointments: [
      appointment(210, `${today}T14:30:00`, kujtim, 'Daan de Vries', knippen, 'APP'),
      appointment(205, `${addDays(today, -21)}T10:40:00`, kujtim, 'Daan de Vries', knippenBaard, 'APP', {
        checked_in: true,
      }),
      appointment(198, `${addDays(today, -49)}T16:40:00`, ardit, 'Sem de Vries', knippen, 'SITE', {
        checked_in: true,
      }),
    ],
    cancelled: [
      {
        appointment_id: 190,
        time: `${addDays(today, -35)}T13:00:00`,
        employee_name: 'Ardit Berisha',
        services: 'Knippen',
        cancelled_at: `${addDays(today, -36)}T19:45:00`,
        by_customer: true,
      },
    ],
    loyalty: {
      enabled: true,
      qr_payload: 'damster:card:5d2f9a1c',
      stamps: cardFull ? 10 : 7,
      stamps_required: 10,
      reward_text: 'gratis knipbeurt',
      full: cardFull,
    },
    messages: [
      {
        id: 2,
        kind: 'OFFER',
        title: 'Ochtendknip',
        body: 'Knippen voor €28,50 in plaats van €32,50. Boek voor 11:20.',
        image_url: null,
        sent_at: `${today}T08:00:00`,
        offer_id: 1,
      },
      {
        id: 1,
        kind: 'MESSAGE',
        title: 'Openingstijden rond de feestdagen',
        body: 'Op eerste kerstdag zijn we gesloten. Op tweede kerstdag zijn we vanaf 10:00 open.',
        image_url: null,
        sent_at: `${addDays(today, -6)}T10:00:00`,
        offer_id: null,
      },
    ],
    config: {
      min_version_ios: '1.0.0',
      min_version_android: '1.0.0',
      cancel_hours: cancelHours,
      reminder_minutes: 30,
      loyalty_enabled: true,
      loyalty_stamps_required: 10,
      loyalty_reward_text: 'gratis knipbeurt',
      shop_phone: '+31616207474',
    },
    device: null,
  };
}
