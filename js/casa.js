// Hora do pôr do sol no ponto do chalé, calculada pela posição real do sol (equações da NOAA). Horário de Brasília, sem horário de verão.
const c = document.getElementById('ceu');
if (c) {
  const lat = +c.dataset.lat, lng = +c.dataset.lng, rad = Math.PI / 180, dia = 864e5, hoje = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) + 'T12:00Z');
  /** Minutos depois da meia-noite, em Brasília. */
  function poe(d) {
    const T = (d.getTime() / dia + 2440587.5 + 9.8 / 24 - 2451545) / 36525, L = (280.46646 + T * (36000.76983 + T * .0003032)) % 360, M = 357.52911 + T * (35999.05029 - .0001537 * T), e = .016708634 - T * .000042037;
    const C = Math.sin(M * rad) * (1.914602 - T * .004817) + Math.sin(2 * M * rad) * .019993 + Math.sin(3 * M * rad) * .000289, om = 125.04 - 1934.136 * T, lam = L + C - .00569 - .00478 * Math.sin(om * rad), ob = 23.439291 - T * .0130042 + .00256 * Math.cos(om * rad), dec = Math.asin(Math.sin(ob * rad) * Math.sin(lam * rad));
    const y = Math.tan(ob * rad / 2) ** 2, eq = 4 / rad * (y * Math.sin(2 * L * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L * rad) - .5 * y * y * Math.sin(4 * L * rad) - 1.25 * e * e * Math.sin(2 * M * rad));
    const H = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad; return 720 - 4 * (lng - H) - eq - 180;
  }
  const ano = Array.from({ length: 365 }, (_, i) => { const d = new Date(+hoje + i * dia); return { d, m: poe(d) }; }), min = Math.min(...ano.map(x => x.m)), max = Math.max(...ano.map(x => x.m)), alt = m => (max - m) / (max - min);
  const r = document.getElementById('dia-ano'), hora = document.getElementById('hora-sol'), quando = document.getElementById('dia-sol'), svg = document.getElementById('curva');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); svg.append(p);
  const curva = () => { const W = r.clientWidth || 1000, m = 22 / W * 1000; p.setAttribute('d', ano.filter((_, i) => i % 4 === 0 || i === 364).map((x, i, l) => `${i ? 'L' : 'M'}${(m + (1000 - 2 * m) * ano.indexOf(x) / 364).toFixed(1)} ${(24 + 52 * alt(x.m)).toFixed(1)}`).join('')); };
  function mostra() { const x = ano[+r.value], m = Math.round(x.m); hora.textContent = `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; quando.textContent = +r.value === 0 ? 'Hoje' : 'Em ' + x.d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' }); r.setAttribute('aria-valuetext', `${quando.textContent}, ${hora.textContent}`); r.style.setProperty('--y', (alt(x.m) - .5) * 52 / 100 * 74 + 'px'); desce(); }
  function desce() { const s = Math.min(1, Math.max(0, -c.getBoundingClientRect().top / c.offsetHeight)); c.style.setProperty('--desce', `${(18 + alt(ano[+r.value].m) * 16 + s * 90).toFixed(1)}svh`); }
  curva(); mostra(); r.addEventListener('input', mostra); addEventListener('resize', curva); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('scroll', desce, { passive: true });
  // A data escolhida na reserva também muda o sol.
  const barra = document.getElementById('barra'), conta = barra?.querySelector('.conta'); if (conta) { let v = ''; new MutationObserver(() => { const de = barra.de.value; if (!de || de === v) return; const primeira = !v; v = de; const i = Math.round((Date.parse(de + 'T12:00Z') - hoje) / dia); if (!primeira && i >= 0 && i < 365) { r.value = i; mostra(); } else if (primeira && i >= 0 && i < 365) { r.value = i; mostra(); } }).observe(conta, { childList: true, characterData: true, subtree: true }); }
}
