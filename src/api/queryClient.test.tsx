import { AppState } from 'react-native';
import { focusManager } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { ApiError } from './errors';
import { createQueryClient, useAppStateFocus } from './queryClient';
import { qk } from './queryKeys';

type RetryFn = (count: number, error: unknown) => boolean;

describe('createQueryClient', () => {
  const retry = createQueryClient().getDefaultOptions().queries?.retry as RetryFn;

  it('probeert een 4xx niet opnieuw', () => {
    expect(retry(0, new ApiError(404, null, 'x'))).toBe(false);
    expect(retry(0, new ApiError(401, 'unauthenticated', 'x'))).toBe(false);
  });
  it('probeert andere fouten maximaal twee keer opnieuw', () => {
    expect(retry(0, new ApiError(500, null, 'x'))).toBe(true);
    expect(retry(1, new ApiError(0, 'network', 'x'))).toBe(true);
    expect(retry(2, new ApiError(500, null, 'x'))).toBe(false);
  });
  it('houdt data 30 seconden vers en de config een uur', () => {
    const c = createQueryClient();
    expect(c.getDefaultOptions().queries?.staleTime).toBe(30_000);
    expect(c.getQueryDefaults(qk.config).staleTime).toBe(3_600_000);
    expect(c.getQueryDefaults(qk.me).staleTime).toBeUndefined();
  });
  it('kan het opnieuw proberen uitzetten voor tests', () => {
    const r = createQueryClient({ retry: false }).getDefaultOptions().queries?.retry as RetryFn;
    expect(r(0, new ApiError(500, null, 'x'))).toBe(false);
  });
});

describe('useAppStateFocus', () => {
  it('koppelt de focus aan de AppState', async () => {
    let listener: (s: string) => void = () => undefined;
    const remove = jest.fn();
    const spy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation(((_: string, cb: (s: string) => void) => {
        listener = cb;
        return { remove };
      }) as never);
    const setFocused = jest.spyOn(focusManager, 'setFocused');
    function C() {
      useAppStateFocus();
      return null;
    }
    const view = await render(<C />);
    listener('background');
    listener('active');
    expect(setFocused).toHaveBeenNthCalledWith(1, false);
    expect(setFocused).toHaveBeenNthCalledWith(2, true);
    await view.unmount();
    expect(remove).toHaveBeenCalled();
    spy.mockRestore();
    setFocused.mockRestore();
  });
});
