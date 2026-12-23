import type { AppAppointment } from '../api/types';
import { bookingReducer, canContinue, desiredTime, initialBooking, type BookingState } from './booking';

const base = (over: Partial<BookingState> = {}): BookingState => ({ ...initialBooking('Kees'), ...over });
const appointment = { id: 1 } as AppAppointment;

describe('bookingReducer', () => {
  it('begint bij de kapper met de naam ingevuld', () => {
    expect(initialBooking('Kees')).toEqual({
      step: 'kapper',
      employeeId: undefined,
      taskIds: [],
      date: null,
      time: null,
      customerName: 'Kees',
      result: null,
    });
  });

  it('wist bij een andere kapper datum en tijd maar houdt de diensten', () => {
    const s = base({ employeeId: 4, taskIds: [7], date: '2026-12-22', time: '10:40:00' });
    const out = bookingReducer(s, { type: 'chooseEmployee', employeeId: 5 });
    expect(out).toMatchObject({ employeeId: 5, taskIds: [7], date: null, time: null });
  });

  it('wist bij een dienst aan- of uitzetten datum en tijd', () => {
    const s = base({ taskIds: [7], date: '2026-12-22', time: '10:40:00' });
    const on = bookingReducer(s, { type: 'toggleTask', taskId: 8 });
    expect(on).toMatchObject({ taskIds: [7, 8], date: null, time: null });
    const off = bookingReducer(on, { type: 'toggleTask', taskId: 7 });
    expect(off.taskIds).toEqual([8]);
  });

  it('keepTasks laat alleen diensten staan die de kapper aanbiedt', () => {
    const s = base({ step: 'dienst', employeeId: 5, taskIds: [7, 8] });
    expect(bookingReducer(s, { type: 'keepTasks', taskIds: [7, 9] })).toMatchObject({ step: 'dienst', taskIds: [7] });
  });

  it('keepTasks geeft dezelfde staat terug als er niets wegvalt', () => {
    const s = base({ step: 'tijd', taskIds: [7], date: '2026-12-22', time: '10:40:00' });
    expect(bookingReducer(s, { type: 'keepTasks', taskIds: [7, 8, 9] })).toBe(s);
  });

  it('keepTasks wist datum en tijd en gaat terug als er later iets wegvalt', () => {
    const s = base({ step: 'controleren', taskIds: [7, 8], date: '2026-12-22', time: '10:40:00' });
    expect(bookingReducer(s, { type: 'keepTasks', taskIds: [7] })).toMatchObject({
      step: 'tijd',
      taskIds: [7],
      date: null,
      time: null,
    });
    expect(bookingReducer({ ...s, step: 'tijd' }, { type: 'keepTasks', taskIds: [9] })).toMatchObject({
      step: 'dienst',
      taskIds: [],
    });
  });

  it('wist de tijd bij een andere datum', () => {
    const s = base({ date: '2026-12-22', time: '10:40:00' });
    expect(bookingReducer(s, { type: 'chooseDate', date: '2026-12-23' })).toMatchObject({
      date: '2026-12-23',
      time: null,
    });
  });

  it('kiest een tijd en zet een naam', () => {
    expect(bookingReducer(base(), { type: 'chooseTime', time: '10:40:00' }).time).toBe('10:40:00');
    expect(bookingReducer(base(), { type: 'setName', name: 'Daan' }).customerName).toBe('Daan');
  });

  it('gaat met next alleen verder als het kan', () => {
    expect(bookingReducer(base(), { type: 'next' }).step).toBe('kapper');
    const s = base({ employeeId: null });
    const d = bookingReducer(s, { type: 'next' });
    expect(d.step).toBe('dienst');
    expect(bookingReducer(d, { type: 'next' }).step).toBe('dienst');
    const t = bookingReducer({ ...d, taskIds: [7] }, { type: 'next' });
    expect(t.step).toBe('tijd');
    const c = bookingReducer({ ...t, date: '2026-12-22', time: '10:40:00' }, { type: 'next' });
    expect(c.step).toBe('controleren');
    expect(bookingReducer(c, { type: 'next' }).step).toBe('controleren');
    expect(bookingReducer({ ...c, customerName: '  ' }, { type: 'next' }).step).toBe('controleren');
  });

  it('gaat met back een stap terug, maar niet voorbij de kapper en niet uit klaar', () => {
    expect(bookingReducer(base({ step: 'kapper' }), { type: 'back' }).step).toBe('kapper');
    expect(bookingReducer(base({ step: 'dienst' }), { type: 'back' }).step).toBe('kapper');
    expect(bookingReducer(base({ step: 'tijd' }), { type: 'back' }).step).toBe('dienst');
    expect(bookingReducer(base({ step: 'controleren' }), { type: 'back' }).step).toBe('tijd');
    expect(bookingReducer(base({ step: 'klaar' }), { type: 'back' }).step).toBe('klaar');
  });

  it('komt alleen via booked bij klaar', () => {
    const out = bookingReducer(base({ step: 'controleren' }), { type: 'booked', appointment });
    expect(out).toMatchObject({ step: 'klaar', result: appointment });
    expect(bookingReducer(base({ step: 'klaar' }), { type: 'next' }).step).toBe('klaar');
  });

  it('gaat bij slotTaken terug naar tijd en wist de tijd', () => {
    const s = base({ step: 'controleren', date: '2026-12-22', time: '10:40:00' });
    expect(bookingReducer(s, { type: 'slotTaken' })).toMatchObject({ step: 'tijd', time: null, date: '2026-12-22' });
  });

  it('zet bij reset alles terug', () => {
    const s = base({ step: 'klaar', employeeId: 4, taskIds: [7], result: appointment });
    expect(bookingReducer(s, { type: 'reset', customerName: 'Daan' })).toEqual(initialBooking('Daan'));
  });
});

describe('canContinue', () => {
  it('eist per stap het nodige', () => {
    expect(canContinue(base({ step: 'kapper' }))).toBe(false);
    expect(canContinue(base({ step: 'kapper', employeeId: null }))).toBe(true);
    expect(canContinue(base({ step: 'kapper', employeeId: 4 }))).toBe(true);
    expect(canContinue(base({ step: 'dienst' }))).toBe(false);
    expect(canContinue(base({ step: 'dienst', taskIds: [7] }))).toBe(true);
    expect(canContinue(base({ step: 'tijd', date: '2026-12-22' }))).toBe(false);
    expect(canContinue(base({ step: 'tijd', time: '10:40:00' }))).toBe(false);
    expect(canContinue(base({ step: 'tijd', date: '2026-12-22', time: '10:40:00' }))).toBe(true);
    expect(canContinue(base({ step: 'controleren', customerName: '  ' }))).toBe(false);
    expect(canContinue(base({ step: 'controleren', customerName: ' Kees ' }))).toBe(true);
    expect(canContinue(base({ step: 'klaar' }))).toBe(false);
  });
});

describe('desiredTime', () => {
  it('plakt datum en tijd aan elkaar', () => {
    expect(desiredTime(base({ date: '2026-12-22', time: '10:40:00' }))).toBe('2026-12-22T10:40:00');
  });
});
