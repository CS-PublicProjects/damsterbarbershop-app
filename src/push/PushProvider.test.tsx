import { Text } from 'react-native';
import { screen } from '@testing-library/react-native';
import { mockRouter, renderWithProviders } from '../../test/render';
import { usePush } from './PushProvider';
import { createPushService } from './push';

describe('PushProvider', () => {
  it('geeft de nep-service uit renderWithProviders door', async () => {
    function C() {
      return <Text testID="a">{String(usePush().isAvailable())}</Text>;
    }
    const { push } = await renderWithProviders(<C />);
    expect(screen.getByTestId('a').children).toContain('true');
    expect(push.getPermission).not.toHaveBeenCalled();
  });

  it('createPushService is een no-op zonder Firebase-app', async () => {
    const s = createPushService();
    expect(s.isAvailable()).toBe(false);
    expect(await s.getPermission()).toBe('undetermined');
    expect(await s.requestPermission()).toBe('undetermined');
    expect(await s.getInitialOpened()).toBeNull();
    await s.register({} as never);
    await s.unregister();
    s.onForegroundMessage(() => undefined)();
    s.onOpened(() => undefined)();
  });
});

describe('fakePush', () => {
  it('stuurt meldingen door aan abonnees tot ze zich afmelden', async () => {
    const { push } = await renderWithProviders(<Text>x</Text>);
    const fg = jest.fn();
    const op = jest.fn();
    const offFg = push.onForegroundMessage(fg);
    const offOp = push.onOpened(op);
    push.emitForeground({ title: 't', body: null, data: {} });
    push.emitOpened({ type: 'STAMP' });
    offFg();
    offOp();
    push.emitForeground({ title: 'u', body: null, data: {} });
    push.emitOpened({ type: 'STAMP' });
    expect(fg).toHaveBeenCalledTimes(1);
    expect(op).toHaveBeenCalledTimes(1);
    push.setInitialOpened({ type: 'OFFER' });
    expect(await push.getInitialOpened()).toEqual({ type: 'OFFER' });
    push.setRequestResult('denied');
    expect(await push.requestPermission()).toBe('denied');
    expect(await push.getPermission()).toBe('denied');
  });
});

describe('expo-router mock', () => {
  it('reset mockRouter tussen tests (deel 1)', () => {
    mockRouter.push('/x');
    expect(mockRouter.push).toHaveBeenCalledWith('/x');
  });
  it('reset mockRouter tussen tests (deel 2)', () => {
    expect(mockRouter.push).not.toHaveBeenCalled();
  });
});
