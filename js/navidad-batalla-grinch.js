'use strict';

const api = 'https://geoarmy.duckdns.org/api/owner/v1/grinch-battle';
const account = window.GeoArmyAccount;
const battle = document.querySelector('#battle');
const notice = document.querySelector('#notice');
const login = document.querySelector('#login');
const toggle = document.querySelector('#toggle');
const bar = document.querySelector('#bar');
const attack = document.querySelector('#attack');
const number = new Intl.NumberFormat('es-ES', { minimumGroupingDigits: 1 });
let generation = 0;
let busy = false;
let phase;
let ownerAccess = false;
let publicAccess = false;
let clearAttack;

function show(snapshot) {
  const { hp, maxHp, lastAttack } = snapshot;
  phase = snapshot.phase;
  document.querySelector('#state').textContent = {
    paused: 'En pausa', active: 'En combate', finished: 'Grinch derrotado', closed: 'Evento cerrado',
  }[phase];
  const remaining = hp / maxHp;
  document.querySelector('#hp').textContent = number.format(hp) + ' / ' + number.format(maxHp) + ' HP';
  document.querySelector('#percent').textContent = number.format(Math.round(remaining * 1000) / 10) + '%';
  bar.max = maxHp;
  bar.value = hp;
  bar.style.setProperty('--health', remaining > .6 ? '#8ce280' : remaining > .25 ? '#ffc857' : '#fc6470');
  const timeLeft = lastAttack ? lastAttack.at + 5000 - Date.now() : 0;
  clearTimeout(clearAttack);
  attack.textContent = timeLeft > 0 ? lastAttack.attacker + ' · −' + number.format(lastAttack.damage) + ' HP' : '';
  if (timeLeft > 0) clearAttack = setTimeout(() => { attack.textContent = ''; }, timeLeft);
  toggle.hidden = !ownerAccess || phase === 'finished' || phase === 'closed';
  toggle.textContent = phase === 'paused' ? 'Reanudar' : 'Pausar';
  battle.hidden = false;
  notice.hidden = true;
}

function message(text) {
  notice.textContent = text;
  notice.hidden = false;
}

async function readProgress() {
  return fetch(api + '/public', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
}

async function request(action, checkOwner = false) {
  const turn = ++generation;
  try {
    if (!action) {
      const response = await readProgress();
      const snapshot = response.ok ? await response.json() : null;
      if (turn !== generation) return;
      publicAccess = Boolean(snapshot);
      if (snapshot) {
        login.hidden = true;
        show(snapshot);
        if (!checkOwner) return;
      } else if (response.status !== 404) {
        message('Progreso temporalmente no disponible.');
        return;
      }
    }
    const { data } = account?.client ? await account.client.auth.getSession() : {};
    if (turn !== generation) return;
    const token = data?.session?.access_token;
    if (!token) {
      ownerAccess = false;
      toggle.hidden = true;
      if (!publicAccess) {
        battle.hidden = true;
        login.hidden = !account?.client;
        message('Inicia sesión para comprobar el acceso.');
      }
      return;
    }
    login.hidden = true;
    const response = await fetch(api + (action ? '/' + action : ''), {
      method: action ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token },
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    const snapshot = response.ok ? await response.json() : null;
    if (turn !== generation) return;
    if (snapshot) {
      ownerAccess = true;
      show(snapshot);
    } else {
      ownerAccess = false;
      toggle.hidden = true;
      if (action || !publicAccess || response.status >= 500) {
        if (response.status === 409) message('El combate ya terminó.');
        else if (response.status === 401) message('Sesión caducada. Vuelve a iniciar sesión.');
        else if (response.status === 403) message('Los controles requieren acceso OWNER.');
        else message('Los controles OWNER no están disponibles en este momento.');
      }
    }
  } catch {
    if (turn !== generation) return;
    if (action || !publicAccess) message('No se pudo conectar con el servidor del combate.');
    else if (checkOwner) message('No se pudo verificar el acceso OWNER.');
  }
}

login.addEventListener('click', () => account.signInWithTwitch(location.pathname).catch(() => {
  notice.textContent = 'No se pudo iniciar sesión.';
}));
toggle.addEventListener('click', async () => {
  busy = true;
  toggle.disabled = true;
  try {
    await request(phase === 'paused' ? 'resume' : 'pause');
  } finally {
    toggle.disabled = false;
    busy = false;
  }
});

if (account?.client) {
  account.client.auth.onAuthStateChange(event => {
    if (['SIGNED_OUT', 'SIGNED_IN', 'INITIAL_SESSION', 'TOKEN_REFRESHED'].includes(event)) {
      ++generation;
      ownerAccess = false;
      toggle.hidden = true;
      setTimeout(() => { if (!busy) void request(undefined, true); }, 0);
    }
  });
}
void request(undefined, true);
async function poll() {
  if (!document.hidden && !busy) await request();
  setTimeout(poll, 5000);
}
setTimeout(poll, 5000);
