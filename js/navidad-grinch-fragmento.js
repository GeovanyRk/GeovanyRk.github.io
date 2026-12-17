(() => {
  'use strict';

  const endpoint = 'https://geoarmy.duckdns.org/api/owner/v1/grinch-battle/fragment';
  const account = window.GeoArmyAccount;
  const marker = document.getElementById('gaGrinchFragment');
  const clue = document.getElementById('gaGrinchFragmentClue');
  const feedback = document.getElementById('gaGrinchFragmentFeedback');
  if (!account?.client || (!marker && !clue)) return;

  let generation = 0;
  let settings;
  let denied = false;
  let claiming = false;
  let lastTime = 0;
  let feedbackTimer;

  function show(status) {
    settings = status;
    if (marker) {
      marker.hidden = !status?.available;
      if (status?.available) {
        marker.style.setProperty('--fragment-x', status.x + '%');
        marker.style.setProperty('--fragment-y', status.y + '%');
        marker.dataset.color = status.color || 'ambar';
        feedback.style.setProperty('--fragment-x', status.x + '%');
        feedback.style.setProperty('--fragment-y', status.y + '%');
      }
    }
    if (clue) {
      clue.textContent = status?.clue ?? '';
      clue.hidden = !status?.clue;
    }
  }

  function announce(message, hit = false) {
    clearTimeout(feedbackTimer);
    feedback.toggleAttribute('data-hit', hit);
    feedback.textContent = message;
    feedbackTimer = setTimeout(() => { feedback.textContent = ''; }, 3500);
  }

  function send(path, token, date) {
    const headers = { Authorization: 'Bearer ' + token };
    const options = { headers, cache: 'no-store', signal: AbortSignal.timeout(9000) };
    if (date) {
      headers['Content-Type'] = 'application/json';
      options.method = 'POST';
      options.body = JSON.stringify({ date });
    }
    return fetch(endpoint + path, options);
  }

  async function refresh() {
    if (denied || claiming) return;
    const turn = ++generation;
    lastTime = Date.now();
    try {
      const { data } = await account.client.auth.getSession();
      const token = data.session?.access_token;
      if (!token || turn !== generation) return;
      const response = await send('', token);
      const status = response.ok ? await response.json() : null;
      if (turn !== generation) return;
      denied = [401, 403, 404].includes(response.status);
      show(status);
    } catch {
      if (turn === generation) show(null);
    }
  }

  marker?.addEventListener('click', async event => {
    event.stopPropagation();
    if (claiming || !settings?.available) return;
    claiming = true;
    marker.disabled = true;
    const { date } = settings;
    const turn = ++generation;
    try {
      const { data } = await account.client.auth.getSession();
      if (turn !== generation || !data.session?.access_token) return;
      const response = await send('/claim', data.session.access_token, date);
      const status = response.ok ? await response.json() : null;
      if (turn !== generation) return;
      show(status);
      const message = status
        ? (status.damage ? '−1.000 HP' : 'Ya recuperaste el fragmento de hoy.')
        : 'El fragmento ya no está disponible.';
      announce(message, status?.damage > 0);
    } catch {
      if (turn === generation) announce('No se pudo confirmar el reclamo. Inténtalo de nuevo.');
    } finally {
      claiming = false;
      marker.disabled = false;
      if (turn !== generation || !settings) void refresh();
    }
  });

  account.client.auth.onAuthStateChange(event => {
    if (['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT', 'TOKEN_REFRESHED'].includes(event)) {
      ++generation;
      denied = false;
      show(null);
      if (feedback) feedback.textContent = '';
      setTimeout(() => void refresh(), 0);
    }
  });

  setInterval(() => {
    if (!document.hidden && Date.now() - lastTime >= 30000) void refresh();
  }, 30000);
})();
