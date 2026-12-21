import { PermissionsAndroid, Platform } from 'react-native';
import { getApps } from '@react-native-firebase/app';
import {
  AuthorizationStatus,
  deleteToken,
  getInitialNotification,
  getToken,
  hasPermission,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  requestPermission,
} from '@react-native-firebase/messaging';
import type { Api } from '../api/client';
import { createPushService } from './push';

const setPlatform = (os: 'ios' | 'android', version: number | string) => {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
  Object.defineProperty(Platform, 'Version', { configurable: true, get: () => version });
};

const mocked = <T extends (...a: never[]) => unknown>(f: T) => f as unknown as jest.Mock;
const fakeApi = () => ({ putDevice: jest.fn().mockResolvedValue(undefined) }) as unknown as Api & {
  putDevice: jest.Mock;
};

beforeEach(() => {
  mocked(getApps).mockReturnValue([{}]);
  setPlatform('ios', '18.0');
});

describe('createPushService zonder Firebase-app', () => {
  it('is no-op zonder Firebase-app', async () => {
    mocked(getApps).mockReturnValue([]);
    const s = createPushService();
    expect(s.isAvailable()).toBe(false);
    await s.register(fakeApi());
    await s.unregister();
    expect(await s.getPermission()).toBe('undetermined');
    expect(await s.requestPermission()).toBe('undetermined');
    expect(await s.getInitialOpened()).toBeNull();
    s.onForegroundMessage(() => undefined)();
    s.onOpened(() => undefined)();
    expect(getToken).not.toHaveBeenCalled();
    expect(onMessage).not.toHaveBeenCalled();
    expect(getInitialNotification).not.toHaveBeenCalled();
  });
});

describe('toestemming', () => {
  it('requestPermission op Android 13+ vraagt POST_NOTIFICATIONS', async () => {
    setPlatform('android', 33);
    const request = jest
      .spyOn(PermissionsAndroid, 'request')
      .mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
    expect(await createPushService().requestPermission()).toBe('granted');
    expect(request).toHaveBeenCalledWith(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    request.mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);
    expect(await createPushService().requestPermission()).toBe('denied');
    request.mockRestore();
  });

  it('op Android onder 13 is toestemming vanzelf gegeven', async () => {
    setPlatform('android', 31);
    const request = jest.spyOn(PermissionsAndroid, 'request');
    expect(await createPushService().requestPermission()).toBe('granted');
    expect(await createPushService().getPermission()).toBe('granted');
    expect(request).not.toHaveBeenCalled();
    request.mockRestore();
  });

  it('getPermission op Android 13+ controleert POST_NOTIFICATIONS', async () => {
    setPlatform('android', 34);
    const check = jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    expect(await createPushService().getPermission()).toBe('undetermined');
    check.mockResolvedValue(true);
    expect(await createPushService().getPermission()).toBe('granted');
    check.mockRestore();
  });

  it.each([
    [AuthorizationStatus.AUTHORIZED, 'granted'],
    [AuthorizationStatus.PROVISIONAL, 'granted'],
    [AuthorizationStatus.DENIED, 'denied'],
    [AuthorizationStatus.NOT_DETERMINED, 'undetermined'],
  ])('op iOS komt de status van RNFB: %s', async (status, expected) => {
    mocked(requestPermission).mockResolvedValue(status);
    mocked(hasPermission).mockResolvedValue(status);
    const s = createPushService();
    expect(await s.requestPermission()).toBe(expected);
    expect(await s.getPermission()).toBe(expected);
  });
});

describe('registreren', () => {
  it('geeft het token door met het platform en abonneert één keer op verversen', async () => {
    mocked(getToken).mockResolvedValue('tok-1');
    const s = createPushService();
    const api = fakeApi();
    await s.register(api);
    await s.register(api);
    expect(api.putDevice).toHaveBeenCalledWith('IOS', 'tok-1');
    expect(onTokenRefresh).toHaveBeenCalledTimes(1);
    const refresh = mocked(onTokenRefresh).mock.calls[0][1] as (t: string) => void;
    refresh('tok-2');
    expect(api.putDevice).toHaveBeenLastCalledWith('IOS', 'tok-2');
  });

  it('gebruikt ANDROID op Android en negeert een mislukte verversing', async () => {
    setPlatform('android', 34);
    mocked(getToken).mockResolvedValue('tok-a');
    const api = fakeApi();
    await createPushService().register(api);
    expect(api.putDevice).toHaveBeenCalledWith('ANDROID', 'tok-a');
    api.putDevice.mockRejectedValue(new Error('offline'));
    (mocked(onTokenRefresh).mock.calls[0][1] as (t: string) => void)('x');
    await Promise.resolve();
  });

  it('abonneert niet meer op verversen als unregister tijdens register loopt', async () => {
    let release: (t: string) => void = () => undefined;
    mocked(getToken).mockImplementationOnce(() => new Promise((r) => (release = r)));
    const s = createPushService();
    const pending = s.register(fakeApi());
    await s.unregister();
    release('late');
    await pending;
    expect(onTokenRefresh).not.toHaveBeenCalled();
  });

  it('unregister stopt het verversen en verwijdert het lokale token', async () => {
    mocked(getToken).mockResolvedValue('tok-1');
    const off = jest.fn();
    mocked(onTokenRefresh).mockReturnValue(off);
    const s = createPushService();
    await s.register(fakeApi());
    await s.unregister();
    expect(off).toHaveBeenCalled();
    expect(deleteToken).toHaveBeenCalledTimes(1);
  });
});

describe('berichten', () => {
  it('zet RemoteMessage om naar tekst en string-data', async () => {
    const s = createPushService();
    const cb = jest.fn();
    s.onForegroundMessage(cb);
    (mocked(onMessage).mock.calls[0][1] as (m: unknown) => void)({
      notification: { title: 'T', body: 'B' },
      data: { type: 'STAMP', n: 3, o: { a: 1 } },
    });
    (mocked(onMessage).mock.calls[0][1] as (m: unknown) => void)({});
    expect(cb).toHaveBeenNthCalledWith(1, {
      title: 'T',
      body: 'B',
      data: { type: 'STAMP', n: '3' },
    });
    expect(cb).toHaveBeenNthCalledWith(2, { title: null, body: null, data: {} });

    const op = jest.fn();
    s.onOpened(op);
    (mocked(onNotificationOpenedApp).mock.calls[0][1] as (m: unknown) => void)({
      data: { type: 'OFFER' },
    });
    expect(op).toHaveBeenCalledWith({ type: 'OFFER' });

    mocked(getInitialNotification).mockResolvedValueOnce({ data: { type: 'MESSAGE' } });
    expect(await s.getInitialOpened()).toEqual({ type: 'MESSAGE' });
    mocked(getInitialNotification).mockResolvedValueOnce(null);
    expect(await s.getInitialOpened()).toBeNull();
  });
});
