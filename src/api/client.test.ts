/** @jest-environment node */
import { createApi } from './client';

type Reply = { status?: number; body?: unknown; raw?: string };

function setup(reply: Reply = {}, token: string | null = null) {
  const requests: Request[] = [];
  const bodies: string[] = [];
  const fetchMock = jest.fn(async (input: Request) => {
    requests.push(input.clone());
    bodies.push(await input.clone().text());
    const status = reply.status ?? 200;
    if (reply.raw !== undefined) return new Response(reply.raw, { status });
    if (reply.body === undefined) return new Response(null, { status: status === 200 ? 204 : status });
    return new Response(JSON.stringify(reply.body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  const onUnauthenticated = jest.fn();
  const api = createApi({
    baseUrl: 'https://api.test',
    fetch: fetchMock as unknown as typeof fetch,
    getToken: async () => token,
    onUnauthenticated,
  });
  return { api, requests, bodies, fetchMock, onUnauthenticated };
}

describe('createApi', () => {
  it('requestCode post naar /api/v1/app/auth/code en accepteert 202 zonder body', async () => {
    const { api, requests, bodies } = setup({ status: 202 });

    await expect(api.requestCode('kees@example.nl')).resolves.toBeUndefined();

    expect(requests[0].method).toBe('POST');
    expect(new URL(requests[0].url).pathname).toBe('/api/v1/app/auth/code');
    expect(bodies[0]).toBe('{"email":"kees@example.nl"}');
    expect(requests[0].headers.get('Authorization')).toBeNull();
  });

  it('verifyCode stuurt device_name mee en geeft token en klant', async () => {
    const customer = { email: 'kees@example.nl', name: null };
    const { api, bodies } = setup({ body: { token: 'abc', customer } });

    const result = await api.verifyCode('kees@example.nl', '123456', 'iPhone van Kees');

    expect(JSON.parse(bodies[0])).toEqual({
      email: 'kees@example.nl',
      code: '123456',
      device_name: 'iPhone van Kees',
    });
    expect(result).toEqual({ token: 'abc', customer });
  });

  it('stuurt Bearer mee op app- én info-verzoeken als er een token is', async () => {
    const { api, requests } = setup({ body: [] }, 't0k');
    requests.length = 0;

    await api.getEmployees();
    await api.getAppointments().catch(() => undefined);

    expect(requests).toHaveLength(2);
    for (const r of requests) expect(r.headers.get('Authorization')).toBe('Bearer t0k');
    expect(new URL(requests[0].url).pathname).toBe('/api/v1/info/employees');
  });

  it('stuurt Bearer mee op getMe', async () => {
    const { api, requests } = setup({ body: { email: 'a@b.nl' } }, 't0k');
    await api.getMe();
    expect(requests[0].headers.get('Authorization')).toBe('Bearer t0k');
  });

  it('getTimeslots zet desiredTasks komma-gescheiden en laat userId weg bij geen voorkeur', async () => {
    const { api, requests } = setup({ body: ['09:00:00'] });

    await expect(api.getTimeslots([7, 2], null, '2026-12-22')).resolves.toEqual(['09:00:00']);
    await api.getTimeslots([7, 2], 4, '2026-12-22');

    const first = new URL(requests[0].url);
    expect(first.pathname).toBe('/api/v1/info/timeslots');
    expect(first.searchParams.get('desiredTasks')).toBe('7,2');
    expect(first.searchParams.get('desiredDate')).toBe('2026-12-22');
    expect(first.searchParams.has('userId')).toBe(false);
    expect(new URL(requests[1].url).searchParams.get('userId')).toBe('4');
  });

  it('getAvailableDates gebruikt info/appointments met dezelfde query', async () => {
    const { api, requests } = setup({ body: ['2026-12-22'] });

    await expect(api.getAvailableDates([7], null)).resolves.toEqual(['2026-12-22']);

    const url = new URL(requests[0].url);
    expect(url.pathname).toBe('/api/v1/info/appointments');
    expect(url.search).toBe('?desiredTasks=7');
  });

  it('getTasks(4) zet employee_id; getTasks(null) geen query', async () => {
    const { api, requests } = setup({ body: [] });

    await api.getTasks(4);
    await api.getTasks(null);

    expect(new URL(requests[0].url).search).toBe('?employee_id=4');
    expect(new URL(requests[1].url).search).toBe('');
  });

  it('cancelAppointment(123) doet DELETE /api/v1/app/appointments/123', async () => {
    const { api, requests } = setup({ status: 204 });

    await api.cancelAppointment(123);

    expect(requests[0].method).toBe('DELETE');
    expect(new URL(requests[0].url).pathname).toBe('/api/v1/app/appointments/123');
  });

  it('zet een ProblemDetail om in ApiError', async () => {
    const { api } = setup({
      status: 409,
      body: { detail: 'Dit tijdstip is net vergeven.', code: 'slot_unavailable' },
    });

    await expect(
      api.createAppointment({
        customer_name: 'Kees',
        employee: null,
        customer_desired_tasks: [7],
        customer_desired_time: '2026-12-22T12:30:00',
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'slot_unavailable',
      detail: 'Dit tijdstip is net vergeven.',
      field: null,
    });
  });

  it('geeft het veld uit een invalid_request door', async () => {
    const { api } = setup({
      status: 400,
      body: { detail: 'Naam is verplicht.', code: 'invalid_request', field: 'name' },
    });

    await expect(
      api.updateMe({
        name: '',
        phone_number: '0612345678',
        notifications: { reminder: true, loyalty: true, promotions: false },
      }),
    ).rejects.toMatchObject({ status: 400, code: 'invalid_request', field: 'name' });
  });

  it('geeft de vaste tekst bij een netwerkfout', async () => {
    const onUnauthenticated = jest.fn();
    const api = createApi({
      baseUrl: 'https://api.test',
      fetch: (async () => {
        throw new TypeError('Network request failed');
      }) as unknown as typeof fetch,
      getToken: async () => null,
      onUnauthenticated,
    });

    await expect(api.getConfig()).rejects.toMatchObject({
      status: 0,
      code: 'network',
      detail: 'Geen verbinding. Controleer je internet en probeer het opnieuw.',
    });
  });

  it('geeft de vaste tekst bij een fout zonder JSON', async () => {
    const { api } = setup({ status: 502, raw: '<html>Bad gateway</html>' });

    await expect(api.getConfig()).rejects.toMatchObject({
      status: 502,
      code: null,
      detail: 'Er ging iets mis. Probeer het later opnieuw.',
    });
  });

  it('roept onUnauthenticated aan bij 401 met token, niet zonder token', async () => {
    const reply = { status: 401, body: { detail: 'Niet ingelogd.', code: 'unauthenticated' } };
    const withToken = setup(reply, 't0k');
    await expect(withToken.api.getMe()).rejects.toMatchObject({ status: 401 });
    expect(withToken.onUnauthenticated).toHaveBeenCalledTimes(1);

    const withoutToken = setup(reply, null);
    await expect(withoutToken.api.verifyCode('a@b.nl', '000000')).rejects.toMatchObject({
      status: 401,
    });
    expect(withoutToken.onUnauthenticated).not.toHaveBeenCalled();
  });
});
