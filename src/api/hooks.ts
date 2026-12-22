import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qrEpoch, saveQrIfCurrent } from '../lib/qrCache';
import { useApi } from './ApiProvider';
import { qk } from './queryKeys';
import type { CreateAppointmentRequest, UpdateMeRequest } from './types';

export function useConfig() {
  const api = useApi();
  return useQuery({ queryKey: qk.config, queryFn: () => api.getConfig() });
}

export function useMe() {
  const api = useApi();
  return useQuery({ queryKey: qk.me, queryFn: () => api.getMe() });
}

export function useAppointments() {
  const api = useApi();
  return useQuery({ queryKey: qk.appointments, queryFn: () => api.getAppointments() });
}

export function useLoyalty() {
  const api = useApi();
  return useQuery({
    queryKey: qk.loyalty,
    queryFn: async () => {
      const since = qrEpoch();
      const loyalty = await api.getLoyalty();
      if (loyalty.qr_payload != null) await saveQrIfCurrent(loyalty.qr_payload, since);
      return loyalty;
    },
  });
}

export function useOffers() {
  const api = useApi();
  return useQuery({ queryKey: qk.offers, queryFn: () => api.getOffers() });
}

export function useMessages() {
  const api = useApi();
  return useQuery({ queryKey: qk.messages, queryFn: () => api.getMessages() });
}

export function useEmployees() {
  const api = useApi();
  return useQuery({ queryKey: qk.employees, queryFn: () => api.getEmployees() });
}

export function useTasks(employeeId: number | null) {
  const api = useApi();
  return useQuery({ queryKey: qk.tasks(employeeId), queryFn: () => api.getTasks(employeeId) });
}

export function useAvailableDates(taskIds: number[], employeeId: number | null) {
  const api = useApi();
  return useQuery({
    queryKey: qk.dates(taskIds, employeeId),
    queryFn: () => api.getAvailableDates(taskIds, employeeId),
    enabled: taskIds.length > 0,
  });
}

export function useTimeslots(taskIds: number[], employeeId: number | null, date: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: qk.slots(taskIds, employeeId, date ?? ''),
    queryFn: () => api.getTimeslots(taskIds, employeeId, date as string),
    enabled: taskIds.length > 0 && date !== null,
  });
}

export function useUpdateMe() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateMeRequest) => api.updateMe(body),
    onSuccess: (customer) => qc.setQueryData(qk.me, customer),
  });
}

/** Een geboekte of vrijgekomen tijd: dagen en tijden op de achtergrond opnieuw laden, zonder erop te wachten. */
function invalidateAvailability(qc: ReturnType<typeof useQueryClient>): void {
  void qc.invalidateQueries({ queryKey: ['info', 'dates'] });
  void qc.invalidateQueries({ queryKey: ['info', 'slots'] });
}

export function useCreateAppointment() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateAppointmentRequest) => api.createAppointment(body),
    onSuccess: () => {
      invalidateAvailability(qc);
      return Promise.all([
        qc.invalidateQueries({ queryKey: qk.appointments }),
        qc.invalidateQueries({ queryKey: qk.me }),
      ]);
    },
  });
}

export function useCancelAppointment() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.cancelAppointment(id),
    onSuccess: () => {
      invalidateAvailability(qc);
      return qc.invalidateQueries({ queryKey: qk.appointments });
    },
  });
}

export function useDeleteAccount() {
  const api = useApi();
  return useMutation({ mutationFn: () => api.deleteMe() });
}
