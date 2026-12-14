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
let clearAttack;

function show(snapshot) {
  const { hp, maxHp, lastAttack } = snapshot;
  phase = snapshot.phase;
  document.querySelector('#state').textContent = {
    paused: 'En pausa · OWNER', active: 'Reanudado · OWNER', finished: 'Grinch derrotado',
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
  toggle.hidden = phase === 'finished';
  toggle.textContent = phase === 'paused' ? 'Reanudar' : 'Pausar';
  battle.hidden = false;
  notice.hidden = true;
}

async function request(action) {
  const turn = ++generation;
  try {
    const { data } = await account.client.auth.getSession();
    if (turn !== generation) return;
    const token = data.session?.access_token;
    login.hidden = Boolean(token);
    if (!token) {
      battle.hidden = true;
      notice.hidden = false;
      notice.textContent = 'Inicia sesión para comprobar el acceso.';
      return;
    }
    const response = await fetch(api + (action ? '/' + action : ''), {
      method: action ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token },
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error([401, 403].includes(response.status) ? 'Acceso exclusivo OWNER.' : '');
    const snapshot = await response.json();
    if (turn === generation) show(snapshot);
  } catch (error) {
    if (turn !== generation) return;
    battle.hidden = true;
    notice.hidden = false;
    notice.textContent = error.message === 'Acceso exclusivo OWNER.' ? error.message : 'No se pudo consultar el combate.';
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
    if (event === 'SIGNED_OUT' || event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
      ++generation;
      battle.hidden = true;
      setTimeout(() => { void request(); }, 0);
    }
  });
  async function poll() {
    if (!document.hidden && !busy) await request();
    setTimeout(poll, 5000);
  }
  setTimeout(poll, 5000);
} else {
  notice.textContent = 'No se pudo cargar la sesión de GEO ARMY.';
}
