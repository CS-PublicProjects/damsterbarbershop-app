import { useEffect, useReducer, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ApiError } from '../api/errors';
import {
  useAvailableDates,
  useCreateAppointment,
  useEmployees,
  useMe,
  useOffers,
  useTasks,
  useTimeslots,
} from '../api/hooks';
import type { AppCustomer } from '../api/types';
import { amsterdamNow, now } from '../lib/clock';
import {
  bookingReducer,
  canContinue,
  desiredTime,
  initialBooking,
  type BookingAction,
  type BookingStep,
} from '../lib/booking';
import { priceLines } from '../lib/offers';
import { groupServices } from '../lib/services';
import { colors, fonts } from '../theme/tokens';
import { Button } from '../ui/Button';
import { ErrorText } from '../ui/ErrorText';
import { Screen } from '../ui/Screen';
import { BarberStep, employeeName } from './booking/BarberStep';
import { Confirmation } from './booking/Confirmation';
import { DateTimeStep } from './booking/DateTimeStep';
import { ReviewStep } from './booking/ReviewStep';
import { ServiceStep } from './booking/ServiceStep';

const STEPS: { step: BookingStep; label: string; title: string }[] = [
  { step: 'kapper', label: 'Kapper', title: 'Kies een kapper' },
  { step: 'dienst', label: 'Dienst', title: 'Kies diensten' },
  { step: 'tijd', label: 'Datum & tijd', title: 'Kies datum & tijd' },
  { step: 'controleren', label: 'Controleren', title: 'Controleren' },
];

const EMPLOYEES_ERROR = 'Er is een fout opgetreden bij het laden van de kappers. Probeer het later opnieuw.';

function defaultName(me: AppCustomer | undefined): string {
  return me?.name ?? me?.known_names[0] ?? '';
}

function knownNames(me: AppCustomer | undefined): string[] {
  if (!me) return [];
  return me.name && !me.known_names.includes(me.name) ? [me.name, ...me.known_names] : me.known_names;
}

function Progress({ step }: { step: BookingStep }) {
  const index = STEPS.findIndex((s) => s.step === step);
  return (
    <View style={styles.progress}>
      {STEPS.map((s, i) => (
        <Text key={s.step} style={[styles.progressLabel, i <= index && styles.progressActive]}>
          {s.label}
        </Text>
      ))}
    </View>
  );
}

export default function BookingScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const me = useMe();
  const employees = useEmployees();
  const offers = useOffers();
  const create = useCreateAppointment();
  const [state, dispatch] = useReducer(bookingReducer, '', initialBooking);
  const [error, setError] = useState<unknown>(null);
  const [other, setOther] = useState(false);
  const submitting = useRef(false);

  const employeeId = state.employeeId ?? null;
  const tasks = useTasks(employeeId);
  const dates = useAvailableDates(state.taskIds, employeeId);
  const slots = useTimeslots(state.taskIds, employeeId, state.date);

  // Na een andere kapper vallen diensten weg die hij niet aanbiedt; anders zouden ze ongeprijsd mee geboekt worden.
  useEffect(() => {
    if (!tasks.data) return;
    dispatch({
      type: 'keepTasks',
      taskIds: tasks.data.flatMap((t) => (t.id === undefined ? [] : [t.id])),
    });
  }, [tasks.data]);

  const act = (action: BookingAction) => {
    setError(null);
    dispatch(action);
  };

  // De accountnaam is de voorselectie zolang de klant zelf niets koos; zonder bekende naam opent het veld Naam.
  const customerName = other ? state.customerName : state.customerName || defaultName(me.data);
  const showOther = other || (!!me.data && defaultName(me.data) === '');

  const nowLocal = amsterdamNow(now());
  const offerList = offers.data ?? [];
  const chosenTasks = (tasks.data ?? [])
    .filter((t) => t.id !== undefined && state.taskIds.includes(t.id))
    .map((t) => ({
      id: t.id as number,
      name: t.name ?? '',
      price_in_cents: t.price_in_cents ?? 0,
    }));

  // Geboekt wordt precies wat geprijsd in Controleren staat.
  const bookable = chosenTasks.length > 0 && chosenTasks.length === state.taskIds.length;

  async function submit() {
    if (submitting.current || !bookable || state.date === null || state.time === null) return;
    submitting.current = true;
    setError(null);
    try {
      const appointment = await create.mutateAsync({
        customer_name: customerName.trim(),
        employee: state.employeeId ?? null,
        customer_desired_tasks: state.taskIds.filter((id) => chosenTasks.some((t) => t.id === id)),
        customer_desired_time: desiredTime(state),
      });
      dispatch({ type: 'booked', appointment });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'slot_unavailable') {
        dispatch({ type: 'slotTaken' });
        void queryClient.invalidateQueries({ queryKey: ['info', 'slots'] });
        void queryClient.invalidateQueries({ queryKey: ['info', 'dates'] });
      }
      setError(e);
    } finally {
      submitting.current = false;
    }
  }

  if (state.step === 'klaar' && state.result) {
    return (
      <Screen>
        <Confirmation
          appointment={state.result}
          onDone={() => {
            dispatch({ type: 'reset', customerName: '' });
            setOther(false);
            router.replace('/');
          }}
        />
      </Screen>
    );
  }

  const current = STEPS.find((s) => s.step === state.step) ?? STEPS[0];
  const employee = (employees.data ?? []).find((e) => e.id === state.employeeId);
  const hasPhone = !!me.data?.phone_number;
  const onReview = state.step === 'controleren';
  const chosenEmployeeName = employee ? employeeName(employee) : employees.data?.length ? 'Geen voorkeur' : '';

  return (
    <Screen title={current.title}>
      <Progress step={state.step} />

      {state.step === 'kapper' ? (
        employees.isError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {EMPLOYEES_ERROR}
          </Text>
        ) : (
          <BarberStep
            employees={employees.data ?? []}
            selected={state.employeeId}
            onSelect={(employeeId) => act({ type: 'chooseEmployee', employeeId })}
          />
        )
      ) : null}

      {state.step === 'dienst' ? (
        <>
          <ErrorText error={tasks.error} />
          <ServiceStep
            groups={groupServices(tasks.data ?? [])}
            selected={state.taskIds}
            employeeId={employeeId}
            offers={offerList}
            now={nowLocal}
            onToggle={(taskId) => act({ type: 'toggleTask', taskId })}
          />
        </>
      ) : null}

      {state.step === 'tijd' ? (
        <DateTimeStep
          dates={dates.data}
          datesError={dates.error}
          slots={state.date ? slots.data : undefined}
          date={state.date}
          time={state.time}
          taskIds={state.taskIds}
          employeeId={employeeId}
          offers={offerList}
          now={nowLocal}
          error={error}
          onDate={(date) => act({ type: 'chooseDate', date })}
          onTime={(time) => act({ type: 'chooseTime', time })}
        />
      ) : null}

      {onReview && state.date && state.time ? (
        <ReviewStep
          employeeName={chosenEmployeeName}
          date={state.date}
          time={state.time}
          lines={priceLines(chosenTasks, {
            employeeId,
            time: desiredTime(state),
            now: nowLocal,
            offers: offerList,
          })}
          names={knownNames(me.data)}
          customerName={customerName}
          other={showOther}
          onOther={setOther}
          profile={
            me.data
              ? { status: 'ready', email: me.data.email, phone: me.data.phone_number }
              : me.isError
                ? { status: 'error', error: me.error }
                : { status: 'loading' }
          }
          error={error}
          onName={(name) => {
            setError(null);
            dispatch({ type: 'setName', name });
          }}
          onAddPhone={() => router.push('/kaart/profiel')}
        />
      ) : null}

      <View style={styles.actions}>
        {onReview ? (
          <Button
            title="Afspraak maken"
            onPress={() => void submit()}
            disabled={!hasPhone || !bookable || !canContinue({ ...state, customerName })}
            loading={create.isPending}
          />
        ) : (
          <Button title="Volgende" onPress={() => act({ type: 'next' })} disabled={!canContinue(state)} />
        )}
        {state.step !== 'kapper' ? (
          <Button variant="tekst" title="Terug" disabled={create.isPending} onPress={() => act({ type: 'back' })} />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: {
    color: colors.gedempt,
    fontFamily: fonts.tekst,
    fontSize: 13,
  },
  progressActive: { color: colors.licht, fontFamily: fonts.tekstVet },
  error: {
    color: colors.fout,
    fontFamily: fonts.tekst,
    fontSize: 15,
    lineHeight: 21,
  },
  actions: { gap: 8 },
});
