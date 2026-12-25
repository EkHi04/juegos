// CrazyGames SDK in one place. Without the SDK (private link, local file) everything here is a harmless no-op.
const Portal = (() => {
  const EVERY = 180; // seconds between ads; CrazyGames uses the same interval
  let sdk = null, playing = false, last = 0;
  const now = () => performance.now() / 1000;
  const P = {
    ads: null, // null until a first request shows whether ads work here (they are off during Basic Launch)
    busy: false, muted: false, paused: false, locale: navigator.language || 'en', store: null,
    async init() {
      try { P.store = localStorage; } catch {}
      if (!window.CrazyGames) return;
      try {
        const S = window.CrazyGames.SDK;
        await S.init();
        if (S.environment === 'disabled') return;
        sdk = S;
        sdk.game.loadingStart();
        P.muted = !!sdk.game.settings.muteAudio;
        sdk.game.addSettingsChangeListener(s => { P.muted = !!s.muteAudio; });
        P.locale = sdk.user.systemInfo.locale || P.locale;
      } catch (e) { console.warn('SDK', e); }
      try { sdk.data.getItem('x'); P.store = sdk.data; } catch {} // throws if progress saving was not ticked when submitting
    },
    loaded() { try { sdk && sdk.game.loadingStop(); } catch {} },
    play(on) { if (on === playing) return; playing = on; try { sdk && (on ? sdk.game.gameplayStart() : sdk.game.gameplayStop()); } catch {} },
    level() {},
    party() { try { sdk && sdk.game.happytime(); } catch {} },
    due: () => !!sdk && P.ads !== false && !P.busy && now() - last > EVERY,
    canReward: () => !!sdk && P.ads === true && !P.busy && now() - last > EVERY / 2,
    // resolves true only when the ad was watched to the end
    ad(type) {
      return new Promise(done => {
        P.busy = true;
        const end = ok => { P.busy = false; done(ok); };
        try {
          sdk.ad.requestAd(type, {
            adStarted: () => { P.ads = true; },
            adFinished: () => { P.ads = true; last = now(); end(true); },
            adError: e => { P.ads = !['adsDisabled', 'adblock'].includes(e && e.code); if (type === 'midgame') last = now(); end(false); },
          });
        } catch { P.ads = false; end(false); }
      });
    },
  };
  return P;
})();
window.Portal = Portal;
