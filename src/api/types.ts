import type { components } from './schema.generated';

type Schemas = components['schemas'];

export type AppCustomer = Schemas['AppCustomer'];
export type NotificationPrefs = Schemas['NotificationPrefs'];
export type AppConfig = Schemas['AppConfig'];
export type AppAppointment = Schemas['AppAppointment'];
export type AppAppointmentsResponse = Schemas['AppAppointmentsResponse'];
export type CancelledAppointment = Schemas['CancelledAppointment'];
export type CreateAppointmentRequest = Schemas['CreateAppointmentRequest'];
export type UpdateMeRequest = Schemas['UpdateMeRequest'];
export type Loyalty = Schemas['Loyalty'];
export type Offer = Schemas['Offer'];
export type OfferItem = Schemas['OfferItem'];
export type AppMessage = Schemas['AppMessage'];
export type InfoEmployee = Schemas['ProfileResponseDto'];
export type InfoTask = Schemas['TaskResponseDto'];
export type DevicePlatform = Schemas['DeviceRequest']['platform'];
