import type { components } from './schema.generated';

type Schemas = components['schemas'];

/**
 * Springdoc zet nergens `required` en kent geen `nullable`. Het contract levert elk veld altijd
 * (zo nodig als `null`). `Strict` haalt `undefined` weg; `Over` zet de nullable velden en de
 * geneste schema's terug op hun contractvorm.
 */
type Strict<T, Over extends object = object> = Omit<
  { [K in keyof T]-?: NonNullable<T[K]> },
  keyof Over
> &
  Over;

export type NotificationPrefs = Strict<Schemas['AppNotifications']>;
export type AppCustomer = Strict<
  Schemas['AppCustomer'],
  {
    name: string | null;
    phone_number: string | null;
    promotions_consent_at: string | null;
    notifications: NotificationPrefs;
  }
>;
export type AppConfig = Strict<Schemas['AppConfig']>;
export type AppEmployee = Strict<Schemas['AppEmployeeDto'], { avatar_url: string | null }>;
export type AppService = Strict<
  Schemas['AppServiceLineDto'],
  { regular_price_in_cents: number | null }
>;
export type AppOfferRef = Strict<Schemas['AppOfferRefDto']>;
export type AppAppointment = Strict<
  Schemas['AppAppointment'],
  {
    employee: AppEmployee;
    customer_name: string | null;
    services: AppService[];
    offer: AppOfferRef | null;
    delay_minutes: number | null;
    expected_time: string | null;
  }
>;
// De kolommen van een geannuleerde afspraak zijn nullable in de API (RevokedAppointment).
export type CancelledAppointment = Strict<
  Schemas['AppCancelledAppointment'],
  { employee_name: string | null; services: string | null }
>;
export type AppAppointmentsResponse = {
  upcoming: AppAppointment[];
  past: AppAppointment[];
  cancelled: CancelledAppointment[];
};
export type CreateAppointmentRequest = Strict<
  Schemas['AppBookingRequestDto'],
  { employee: number | null; customer_desired_tasks: number[] }
>;
export type UpdateMeRequest = Strict<
  Schemas['AppProfileRequestDto'],
  { notifications: NotificationPrefs }
>;
export type Loyalty = Strict<Schemas['AppLoyalty']>;
export type OfferItem = Strict<
  Schemas['AppOfferItem'],
  { price_in_cents: number | null; discount_in_cents: number | null }
>;
export type Offer = Strict<
  Schemas['AppOffer'],
  { image_url: string | null; employee_ids: number[] | null; items: OfferItem[] }
>;
export type AppMessage = Strict<
  Schemas['AppMessage'],
  { image_url: string | null; offer_id: number | null }
>;
export type InfoEmployee = Schemas['ProfileResponseDto'];
export type InfoTask = Schemas['TaskResponseDto'];
export type DevicePlatform = 'IOS' | 'ANDROID';
