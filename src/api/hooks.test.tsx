import { useEffect } from 'react';
import { Text } from 'react-native';
import { act, screen, waitFor } from '@testing-library/react-native';
import { createFakeBackend } from '../demo/fakeBackend';
import { renderWithProviders } from '../../test/render';
import { loadQr } from '../lib/qrCache';
import {
  useAppointments,
  useAvailableDates,
  useCancelAppointment,
  useConfig,
  useCreateAppointment,
  useDeleteAccount,
  useEmployees,
  useLoyalty,
  useMe,
  useMessages,
  useOffers,
  useTasks,
  useTimeslots,
  useUpdateMe,
} from './hooks';
import { qk } from './queryKeys';

function Probe({ q }: { q: { isSuccess: boolean; isError: boolean; fetchStatus: string } }) {
  return <Text testID="s">{q.isSuccess ? 'ok' : q.isError ? 'fout' : q.fetchStatus}</Text>;
}
const ok = () => waitFor(() => expect(screen.getByTestId('s').children).toContain('ok'));

describe('query hooks', () => {
  const cases: [string, () => { isSuccess: boolean; isError: boolean; fetchStatus: string }, string][] = [
    ['useConfig', () => useConfig(), '/api/v1/app/config'],
    ['useMe', () => useMe(), '/api/v1/app/me'],
    ['useAppointments', () => useAppointments(), '/api/v1/app/appointments'],
    ['useOffers', () => useOffers(), '/api/v1/app/offers'],
    ['useMessages', () => useMessages(), '/api/v1/app/messages'],
    ['useEmployees', () => useEmployees(), '/api/v1/info/employees'],
    ['useTasks', () => useTasks(null), '/api/v1/info/tasks'],
    ['useAvailableDates', () => useAvailableDates([7], null), '/api/v1/info/appointments'],
    ['useTimeslots', () => useTimeslots([7], null, '2026-12-22'), '/api/v1/info/timeslots'],
  ];
  it.each(cases)('%s laadt zijn endpoint', async (_n, hook, path) => {
    function C() {
      return <Probe q={hook()} />;
    }
    const { backend } = await renderWithProviders(<C />, { signedIn: true });
    await ok();
    expect(backend.calls.some((c) => c.path === path)).toBe(true);
  });

  it('useTasks met een kapper stuurt employee_id mee', async () => {
    function C() {
      return <Probe q={useTasks(3)} />;
    }
    const { backend } = await renderWithProviders(<C />);
    await ok();
    expect(backend.calls.find((c) => c.path === '/api/v1/info/tasks')?.query).toContain('employee_id=3');
  });

  it('useTimeslots zonder datum en useAvailableDates zonder diensten zijn uitgeschakeld', async () => {
    function C() {
      return (
        <>
          <Text testID="a">{useTimeslots([7], null, null).fetchStatus}</Text>
          <Text testID="b">{useAvailableDates([], null).fetchStatus}</Text>
        </>
      );
    }
    const { backend } = await renderWithProviders(<C />, { signedIn: true });
    expect(screen.getByTestId('a').children).toContain('idle');
    expect(screen.getByTestId('b').children).toContain('idle');
    expect(backend.calls).toHaveLength(0);
  });

  it('useLoyalty bewaart de QR na succes', async () => {
    function C() {
      return <Probe q={useLoyalty()} />;
    }
    const { backend } = await renderWithProviders(<C />, { signedIn: true });
    await ok();
    expect(await loadQr()).toBe(backend.state.loyalty.qr_payload);
  });

  it('useLoyalty bewaart niets als qr_payload null is', async () => {
    function C() {
      return <Probe q={useLoyalty()} />;
    }
    const backend = createFakeBackend();
    backend.state.loyalty = { ...backend.state.loyalty, qr_payload: null as unknown as string };
    await renderWithProviders(<C />, { backend, signedIn: true });
    await ok();
    expect(await loadQr()).toBeNull();
  });
});

const backend0 = () => createFakeBackend();

describe('mutation hooks', () => {
  const held: { m: Mutations | null } = { m: null };
  const mm = () => held.m as Mutations;
  type Mutations = {
    update: ReturnType<typeof useUpdateMe>;
    create: ReturnType<typeof useCreateAppointment>;
    cancel: ReturnType<typeof useCancelAppointment>;
    del: ReturnType<typeof useDeleteAccount>;
  };
  function C() {
    const all = {
      update: useUpdateMe(),
      create: useCreateAppointment(),
      cancel: useCancelAppointment(),
      del: useDeleteAccount(),
    };
    useEffect(() => {
      held.m = all;
    });
    return null;
  }

  it('useUpdateMe zet me in de cache', async () => {
    const { queryClient } = await renderWithProviders(<C />, { signedIn: true });
    await act(async () => {
      await mm().update.mutateAsync({ name: 'Nieuwe Naam', phone_number: '0612345678', notifications: { ...backend0().state.customer.notifications } });
    });
    expect((queryClient.getQueryData(qk.me) as { name: string }).name).toBe('Nieuwe Naam');
  });

  it('useCreateAppointment maakt afspraken en me ongeldig', async () => {
    const { queryClient, backend } = await renderWithProviders(<C />, { signedIn: true });
    queryClient.setQueryData(qk.appointments, {});
    queryClient.setQueryData(qk.me, {});
    const spy = jest.spyOn(queryClient, 'invalidateQueries');
    await act(async () => {
      await mm().create.mutateAsync({ customer_name: 'Kees', employee: backend.state.employees[0].id as number, customer_desired_tasks: [7], customer_desired_time: '2026-12-22T10:40:00' });
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.appointments });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.me });
    expect(backend.calls.some((c) => c.method === 'POST' && c.path === '/api/v1/app/appointments')).toBe(true);
  });

  it.each(['create', 'cancel'] as const)(
    'na %s worden de beschikbare dagen en tijden opnieuw geladen',
    async (which) => {
      const { queryClient, backend } = await renderWithProviders(<C />, { signedIn: true });
      queryClient.setQueryData(qk.dates([7], null), ['2026-12-23']);
      queryClient.setQueryData(qk.slots([7], 4, '2026-12-23'), ['10:40:00']);
      queryClient.setQueryData(qk.employees, []);
      await act(async () => {
        if (which === 'create') {
          await mm().create.mutateAsync({ customer_name: 'Kees', employee: 4, customer_desired_tasks: [7], customer_desired_time: '2026-12-23T10:40:00' });
        } else {
          await mm().cancel.mutateAsync(backend.state.appointments[0].id);
        }
      });
      expect(queryClient.getQueryState(qk.dates([7], null))?.isInvalidated).toBe(true);
      expect(queryClient.getQueryState(qk.slots([7], 4, '2026-12-23'))?.isInvalidated).toBe(true);
      expect(queryClient.getQueryState(qk.employees)?.isInvalidated).toBe(false);
    },
  );

  it('useCancelAppointment maakt afspraken ongeldig', async () => {
    const { queryClient, backend } = await renderWithProviders(<C />, { signedIn: true });
    const spy = jest.spyOn(queryClient, 'invalidateQueries');
    const id = backend.state.appointments[0].id;
    await act(async () => {
      await mm().cancel.mutateAsync(id);
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.appointments });
  });

  it('useDeleteAccount roept DELETE /me aan', async () => {
    const { backend } = await renderWithProviders(<C />, { signedIn: true });
    await act(async () => {
      await mm().del.mutateAsync();
    });
    expect(backend.calls.some((c) => c.method === 'DELETE' && c.path === '/api/v1/app/me')).toBe(true);
  });
});
