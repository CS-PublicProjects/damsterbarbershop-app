import type { AppAppointment } from '../api/types';

export type BookingStep = 'kapper' | 'dienst' | 'tijd' | 'controleren' | 'klaar';

export type BookingState = {
  step: BookingStep;
  /** `undefined`: nog niet gekozen; `null`: geen voorkeur. */
  employeeId: number | null | undefined;
  taskIds: number[];
  date: string | null;
  time: string | null;
  customerName: string;
  result: AppAppointment | null;
};

export type BookingAction =
  | { type: 'chooseEmployee'; employeeId: number | null }
  | { type: 'toggleTask'; taskId: number }
  /** De diensten van de gekozen kapper zijn geladen: alles wat hij niet aanbiedt valt weg. */
  | { type: 'keepTasks'; taskIds: number[] }
  | { type: 'chooseDate'; date: string }
  | { type: 'chooseTime'; time: string }
  | { type: 'setName'; name: string }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'booked'; appointment: AppAppointment }
  | { type: 'slotTaken' }
  | { type: 'reset'; customerName: string };

export function initialBooking(customerName: string): BookingState {
  return { step: 'kapper', employeeId: undefined, taskIds: [], date: null, time: null, customerName, result: null };
}

export function canContinue(s: BookingState): boolean {
  switch (s.step) {
    case 'kapper':
      return s.employeeId !== undefined;
    case 'dienst':
      return s.taskIds.length >= 1;
    case 'tijd':
      return s.date !== null && s.time !== null;
    case 'controleren':
      return s.customerName.trim().length > 0;
    default:
      return false;
  }
}

/** 'yyyy-MM-ddTHH:mm:00'; alleen aanroepen met een gekozen datum en tijd. */
export function desiredTime(s: BookingState): string {
  return `${s.date}T${s.time}`;
}

const NEXT: Partial<Record<BookingStep, BookingStep>> = {
  kapper: 'dienst',
  dienst: 'tijd',
  tijd: 'controleren',
};
const BACK: Partial<Record<BookingStep, BookingStep>> = {
  dienst: 'kapper',
  tijd: 'dienst',
  controleren: 'tijd',
};

export function bookingReducer(s: BookingState, a: BookingAction): BookingState {
  switch (a.type) {
    case 'chooseEmployee':
      return { ...s, employeeId: a.employeeId, date: null, time: null };
    case 'toggleTask':
      return {
        ...s,
        taskIds: s.taskIds.includes(a.taskId) ? s.taskIds.filter((id) => id !== a.taskId) : [...s.taskIds, a.taskId],
        date: null,
        time: null,
      };
    case 'keepTasks': {
      const taskIds = s.taskIds.filter((id) => a.taskIds.includes(id));
      if (taskIds.length === s.taskIds.length) return s;
      // Datum en tijd hoorden bij de oude diensten; voorbij de dienststap moet er opnieuw gekozen worden.
      const later = s.step === 'tijd' || s.step === 'controleren';
      const step = later ? (taskIds.length > 0 ? 'tijd' : 'dienst') : s.step;
      return { ...s, step, taskIds, date: null, time: null };
    }
    case 'chooseDate':
      return { ...s, date: a.date, time: null };
    case 'chooseTime':
      return { ...s, time: a.time };
    case 'setName':
      return { ...s, customerName: a.name };
    case 'next': {
      const step = NEXT[s.step];
      return step && canContinue(s) ? { ...s, step } : s;
    }
    case 'back': {
      const step = BACK[s.step];
      return step ? { ...s, step } : s;
    }
    case 'booked':
      return { ...s, step: 'klaar', result: a.appointment };
    case 'slotTaken':
      return { ...s, step: 'tijd', time: null };
    case 'reset':
      return initialBooking(a.customerName);
  }
}
