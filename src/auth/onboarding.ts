export function nextRouteAfterLogin(onboarded: boolean): '/gegevens' | '/' {
  return onboarded ? '/' : '/gegevens';
}
