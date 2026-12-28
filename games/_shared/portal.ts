// For games that bring their own menus and controls instead of the shared shell (the 12+ games):
// the portal's mute button reaches the game, and Esc inside the game asks the portal to stop it.
export function connectPortal(onMute: (muted: boolean) => void) {
  const inPortal = window.parent !== window;
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'pebblish') return;
    if (e.data.action === 'mute') onMute(true);
    if (e.data.action === 'unmute') onMute(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && inPortal) window.parent.postMessage({ type: 'pebblish', event: 'exit' }, location.origin);
  });
}
