// A short vibration on Android phones. iPhone browsers have no vibration API, so this does nothing there.
export function buzz(ms = 10) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  navigator.vibrate?.(ms);
}
