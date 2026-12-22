import createClient, { type Middleware } from 'openapi-fetch';
import { toApiError } from './errors';
import type { components, paths } from './schema.generated';
import type {
  AppAppointment,
  AppAppointmentsResponse,
  AppConfig,
  AppCustomer,
  AppMessage,
  CreateAppointmentRequest,
  DevicePlatform,
  InfoEmployee,
  InfoTask,
  Loyalty,
  Offer,
  UpdateMeRequest,
} from './types';

export type ApiOptions = {
  baseUrl: string;
  fetch?: typeof fetch;
  getToken: () => Promise<string | null>;
  onUnauthenticated: () => void;
};

type Schemas = components['schemas'];

export interface Api {
  requestCode(email: string): Promise<void>;
  verifyCode(
    email: string,
    code: string,
    deviceName?: string,
  ): Promise<{ token: string; customer: AppCustomer }>;
  logout(): Promise<void>;
  getConfig(): Promise<AppConfig>;
  getMe(): Promise<AppCustomer>;
  updateMe(body: UpdateMeRequest): Promise<AppCustomer>;
  deleteMe(): Promise<void>;
  putDevice(platform: DevicePlatform, token: string): Promise<void>;
  deleteDevice(): Promise<void>;
  getAppointments(): Promise<AppAppointmentsResponse>;
  createAppointment(body: CreateAppointmentRequest): Promise<AppAppointment>;
  cancelAppointment(id: number): Promise<void>;
  getLoyalty(): Promise<Loyalty>;
  getOffers(): Promise<Offer[]>;
  getMessages(): Promise<AppMessage[]>;
  getEmployees(): Promise<InfoEmployee[]>;
  getTasks(employeeId: number | null): Promise<InfoTask[]>;
  getAvailableDates(taskIds: number[], employeeId: number | null): Promise<string[]>;
  getTimeslots(taskIds: number[], employeeId: number | null, date: string): Promise<string[]>;
}

type Result<T> = { data?: T; error?: unknown; response: Response };

export function createApi(o: ApiOptions): Api {
  // Bij een 401 weten we pas na het verzoek of er een token meeging.
  const sent = new WeakSet<Request>();

  const auth: Middleware = {
    async onRequest({ request }) {
      const token = await o.getToken();
      if (token) {
        request.headers.set('Authorization', `Bearer ${token}`);
        sent.add(request);
      }
      return request;
    },
    onResponse({ request, response }) {
      if (response.status === 401 && sent.has(request)) o.onUnauthenticated();
      return undefined;
    },
  };

  const client = createClient<paths>({
    baseUrl: o.baseUrl,
    fetch: o.fetch,
    querySerializer: { array: { style: 'form', explode: false } },
  });
  client.use(auth);

  async function run<T>(call: () => Promise<Result<T>>): Promise<T> {
    let r: Result<T>;
    try {
      r = await call();
    } catch {
      throw toApiError(null, null);
    }
    if (r.response.ok) return r.data as T;
    throw toApiError(r.response, r.error);
  }

  const idParam = (n: number) => ({ params: { path: { id: n } } });

  return {
    requestCode: (email) =>
      run(() => client.POST('/api/v1/app/auth/code', { body: { email } })).then(() => undefined),
    verifyCode: (email, code, deviceName) =>
      run(() =>
        client.POST('/api/v1/app/auth/verify', {
          body: { email, code, ...(deviceName ? { device_name: deviceName } : {}) },
        }),
      ) as Promise<{ token: string; customer: AppCustomer }>,
    logout: () => run(() => client.POST('/api/v1/app/auth/logout')).then(() => undefined),
    getConfig: () => run(() => client.GET('/api/v1/app/config')) as Promise<AppConfig>,
    getMe: () => run(() => client.GET('/api/v1/app/me')) as Promise<AppCustomer>,
    updateMe: (body) => run(() => client.PUT('/api/v1/app/me', { body })) as Promise<AppCustomer>,
    deleteMe: () => run(() => client.DELETE('/api/v1/app/me')).then(() => undefined),
    putDevice: (platform, token) =>
      run(() => client.PUT('/api/v1/app/device', { body: { platform, token } })).then(
        () => undefined,
      ),
    deleteDevice: () => run(() => client.DELETE('/api/v1/app/device')).then(() => undefined),
    getAppointments: () =>
      run(() => client.GET('/api/v1/app/appointments')) as Promise<AppAppointmentsResponse>,
    createAppointment: (body) =>
      // Het contract eist `employee: null` voor "geen voorkeur"; springdoc kent geen null.
      run(() =>
        client.POST('/api/v1/app/appointments', {
          body: body as unknown as Schemas['AppBookingRequestDto'],
        }),
      ) as Promise<AppAppointment>,
    cancelAppointment: (id) =>
      run(() => client.DELETE('/api/v1/app/appointments/{id}', idParam(id))).then(() => undefined),
    getLoyalty: () => run(() => client.GET('/api/v1/app/loyalty')) as Promise<Loyalty>,
    getOffers: () => run(() => client.GET('/api/v1/app/offers')) as Promise<Offer[]>,
    getMessages: () => run(() => client.GET('/api/v1/app/messages')) as Promise<AppMessage[]>,
    getEmployees: () =>
      run(() => client.GET('/api/v1/info/employees')).then((l) => [...(l ?? [])]) as Promise<
        InfoEmployee[]
      >,
    getTasks: (employeeId) =>
      run(() =>
        client.GET('/api/v1/info/tasks', {
          params: { query: employeeId === null ? {} : { employee_id: employeeId } },
        }),
      ).then((l) => [...(l ?? [])]) as Promise<InfoTask[]>,
    getAvailableDates: (taskIds, employeeId) =>
      run(() =>
        client.GET('/api/v1/info/appointments', {
          params: {
            query: {
              desiredTasks: taskIds,
              ...(employeeId === null ? {} : { userId: employeeId }),
            },
          },
        }),
      ).then((l) => [...(l ?? [])]),
    getTimeslots: (taskIds, employeeId, date) =>
      run(() =>
        client.GET('/api/v1/info/timeslots', {
          params: {
            query: {
              desiredTasks: taskIds,
              desiredDate: date,
              ...(employeeId === null ? {} : { userId: employeeId }),
            },
          },
        }),
      ).then((l) => [...(l ?? [])]),
  };
}
