// Same Portal as portal.js, on top of Playgama Bridge. construir.cjs puts it in the Playgama build in place of portal.js.
const Portal = (() => {
  const B = window.bridge, root = document.documentElement, KEY = 'bomba-1';
  root.style.visibility = 'hidden'; // Playgama wants nothing on screen before the Bridge is ready
  let level = 0, audio = true, saved = null;
  const send = (m, o) => { try { B.platform.sendMessage(m, o)?.catch?.(() => {}); } catch {} };
  const P = {
    busy: false, muted: false, paused: false, locale: 'en',
    // the game reads and writes synchronously: one read at startup, then a write only when something changed
    store: {
      getItem: () => saved,
      setItem(k, v) { if (v === saved) return; saved = v; B.storage.set(k, v).catch(e => console.warn('save', e)); },
    },
    async init() {
      await B.initialize();
      B.setGameLoadingProgress?.(10);
      const E = B.EVENT_NAME, sync = () => { P.muted = !audio || P.paused; };
      audio = B.platform.isAudioEnabled !== false; P.paused = !!B.platform.isPaused; sync();
      B.platform.on(E.AUDIO_STATE_CHANGED, on => { audio = on; sync(); });
      B.platform.on(E.PAUSE_STATE_CHANGED, on => { P.paused = on; sync(); });
      P.locale = B.platform.language || 'en';
      try { const v = (await B.storage.get([KEY]))[0]; saved = v && typeof v === 'object' ? JSON.stringify(v) : v; } catch (e) { console.warn('load', e); }
      B.setGameLoadingProgress?.(60);
    },
    loaded() { root.style.visibility = ''; B.setGameLoadingProgress?.(100); requestAnimationFrame(() => requestAnimationFrame(() => send('game_ready'))); },
    play() {},
    level(what, n) { if (what === 'started' && n === level) return; level = what === 'started' ? n : 0; send('level_' + what, { level: String(n) }); },
    party() { send('player_got_achievement'); },
    // the Bridge itself decides how often ads appear; a call that comes too early just fails
    due: () => !P.busy && !!B.advertisement.isInterstitialSupported,
    canReward: () => !P.busy && !!B.advertisement.isRewardedSupported,
    // resolves true only when the ad was watched to the end
    ad(type) {
      return new Promise(done => {
        const A = B.advertisement, video = type === 'rewarded', ev = B.EVENT_NAME[video ? 'REWARDED_STATE_CHANGED' : 'INTERSTITIAL_STATE_CHANGED'];
        let won = false, open = false;
        const end = () => { clearTimeout(limit); A.off(ev, on); P.busy = false; done(video ? won : open); };
        const on = s => { if (s === 'opened') { open = true; clearTimeout(limit); } if (s === 'rewarded') won = true; if (s === 'closed' || s === 'failed') end(); };
        const limit = setTimeout(end, 15000); // an ad that never answers must not block the game
        P.busy = true; A.on(ev, on);
        try { video ? A.showRewarded('double_coins') : A.showInterstitial('day_completed'); } catch { end(); }
      });
    },
  };
  return P;
})();
