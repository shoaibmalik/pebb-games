// For games that bring their own menus and controls instead of the shared shell (the 12+ games):
// the portal's mute button reaches the game, and Esc inside the game asks the portal to stop it.
// Many of these games use Esc themselves (back to their menu); pass canExit so Esc only closes the
// game when it is already on its own menu. It is checked before the game sees the key.
export function connectPortal(onMute: (muted: boolean) => void, canExit: () => boolean = () => true) {
  const inPortal = window.parent !== window;
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'pebblish') return;
    if (e.data.action === 'mute') onMute(true);
    if (e.data.action === 'unmute') onMute(false);
  });
  addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && inPortal && canExit()) window.parent.postMessage({ type: 'pebblish', event: 'exit' }, location.origin);
    },
    true, // capture: decide before the game's own Esc handler changes its state
  );
}
