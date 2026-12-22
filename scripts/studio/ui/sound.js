// The film's sound under the preview: the mix `mm sound` made (out/mix.wav), played by an <audio> that follows
// the transport. Only plain forward playback sounds; a pause, a step, a scrub and a shuttle are silent. The
// clock stays the transport's: the audio is put right when it drifts. A mix older than the story still plays,
// and the button says so.
const DRIFT = 0.12;   // seconds the sound may sit away from the picture before it is moved
const KEY = 'mm-studio-sound';

/** What the audio should do at film time `t`: { play, seek } (seek: the time to move to, or null). */
export function follow({ on, rate, t, at, paused, length }) {
  if (!on || rate !== 1 || !(t < length)) return { play: false, seek: null };
  return { play: true, seek: paused || Math.abs(at - t) > DRIFT ? t : null };
}

export function createSound({ button, transport, getSound, toast }) {
  const audio = new Audio();
  audio.preload = 'auto';
  let mix = null, on = true, blocked = false;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* no storage: on */ }

  function paint() {
    const heard = Boolean(mix) && on;
    button.setAttribute('aria-pressed', String(heard));
    button.disabled = !mix;
    button.title = !mix ? 'No sound has been made for this film yet: Export with the sound ticked, or run mm sound'
      : `${on ? 'Sound on' : 'Sound off'} (M)${mix.stale ? '. The sound is older than your last edit: export again to renew it' : ''}`;
    button.setAttribute('aria-label', !mix ? 'No sound yet' : on ? 'Sound on' : 'Sound off');
    button.dataset.stale = String(Boolean(mix?.stale));
  }
  function update() {
    if (!mix) return;
    const a = follow({ on, rate: transport.rate, t: transport.t, at: audio.currentTime, paused: audio.paused, length: audio.duration || Infinity });
    if (!a.play) { if (!audio.paused) audio.pause(); return; }
    if (a.seek != null) audio.currentTime = a.seek;
    if (audio.paused && !blocked) audio.play().catch((e) => { if (e?.name === 'NotAllowedError') { blocked = true; toast('The browser blocked the sound: press Play again.'); } });
  }
  async function refresh() {
    const r = await getSound().catch(() => null), next = r?.status === 200 ? r.body : null;
    if (next?.url !== mix?.url) { audio.pause(); if (next) audio.src = next.url; else audio.removeAttribute('src'); }
    mix = next;
    paint();
  }
  function toggle() {
    if (!mix) return;
    on = !on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* not kept */ }
    paint();
    update();
  }
  button.addEventListener('click', toggle);
  // a press is the gesture a browser asks for before it lets a page sound
  for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => { blocked = false; }, true);
  paint();
  return { update, refresh, toggle, state: () => ({ url: mix?.url ?? null, stale: Boolean(mix?.stale), on, paused: audio.paused, at: audio.currentTime }) };
}
