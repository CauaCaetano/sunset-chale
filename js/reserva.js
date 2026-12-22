import { loja, servidor, el, reais, soFone, foneOk } from './comum.js'; import { agenda, livre, total, noites, soma, semana, dataBr, meses, outroMes, ocupada } from './agenda.js'; import { pixCodigo, qr } from './pix.js';
const a = document.getElementById('agenda'), completo = a.dataset.modo === 'completo', fixo = a.dataset.chale, A = await agenda(), u = new URLSearchParams(location.search), d = { nome: '', telefone: '', recado: '' };
let erro = '', ocupado = false, chale = fixo || u.get('chale'), sel = { de: '', ate: '' }, mes = '', aviso = '';
const q = () => A.quartos.find(x => x.slug === chale), dia = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(Date.parse(s)) ? s : '', curta = x => dataBr(x, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
/** Primeiro fim de semana livre, de sexta a domingo. */
function proximo(k) { let s = soma(A.hoje, (5 - semana(A.hoje) + 7) % 7); for (let i = 0; i < 52; i++, s = soma(s, 7)) if (livre(k, s, soma(s, Math.max(2, A.minimo)))) return { de: s, ate: soma(s, Math.max(2, A.minimo)) }; return { de: '', ate: '' }; }
function motivo(s) { if (!s.de || !s.ate) return 'Escolha a chegada e a saída.'; if (s.de < A.hoje || s.ate <= s.de) return 'A saída precisa ser depois da chegada.'; if (noites(s.de, s.ate) > 30) return 'Pelo site, a estadia vai até 30 noites.'; if (noites(s.de, s.ate) < A.minimo) return `A estadia mínima é de ${A.minimo} noites.`; if (!livre(q(), s.de, s.ate)) return 'Tem noite ocupada nessas datas. Escolha outras no calendário.'; return ''; }
function escolhe(x) { erro = ''; aviso = '';
  if (!sel.de || sel.ate || x <= sel.de) { if (ocupada(q(), x)) return; sel = { de: x, ate: '' }; aviso = 'Agora escolha o dia da saída.'; }
  else if (!livre(q(), sel.de, x)) { sel = { de: x, ate: '' }; aviso = 'Havia noite ocupada no meio. Comecei de novo por este dia.'; }
  else if (noites(sel.de, x) < A.minimo) { aviso = `A estadia mínima é de ${A.minimo} noites.`; }
  else sel.ate = x;
  tela(x);
}
const campo = (n, r, x = {}) => { const i = el(x.area ? 'textarea' : 'input', { name: n, maxlength: 80, ...x, area: null, oninput: e => { d[n] = e.target.value; erro = ''; const z = a.querySelector('.erro'); if (z) z.textContent = ''; } }); i.value = d[n]; return el('label', {}, r, i); };
const lin = (k, v) => el('div', {}, el('dt', {}, k), el('dd', {}, v));
function tela(foco) {
  const k = q(), pronto = sel.de && sel.ate && !motivo(sel), t = pronto ? total(k, sel.de, sel.ate) : 0, sinal = Math.round(t * A.sinal / 100);
  const troca = !fixo && el('fieldset', { class: 'qual' }, el('legend', {}, 'Chalé'), A.quartos.map(x => el('label', {}, el('input', { type: 'radio', name: 'chale', value: x.slug, checked: x.slug === chale, onchange: () => { chale = x.slug; erro = ''; aviso = ''; if (sel.ate && !livre(q(), sel.de, sel.ate)) { sel = { de: '', ate: '' }; aviso = `Essas noites estão ocupadas no ${x.nome.replace('Chalé ', '')}. Escolha outras.`; } tela(); a.querySelector(`[value=${x.slug}]`)?.focus(); } }), el('span', {}, x.nome.replace('Chalé ', '')))));
  const resumo = el(completo ? 'form' : 'aside', { class: 'resumo', novalidate: completo, onsubmit: completo && fecha, 'aria-label': 'Resumo da reserva' }, el('h3', {}, k.nome),
    el('dl', {}, lin('Chegada', sel.de ? curta(sel.de) : 'Escolha no calendário'), lin('Saída', sel.ate ? curta(sel.ate) : sel.de ? 'Escolha no calendário' : '-'), pronto && lin(noites(sel.de, sel.ate) + (noites(sel.de, sel.ate) > 1 ? ' noites' : ' noite'), reais(t))),
    pronto && el('p', { class: 'total' }, 'Total', el('b', {}, reais(t))), pronto && el('p', { class: 'sinal' }, `Sinal de ${A.sinal}% no Pix agora: ${reais(sinal)}. O restante você acerta com a casa.`), el('p', { class: 'dica', role: 'status' }, aviso),
    completo ? [campo('nome', 'Nome completo', { autocomplete: 'name' }), campo('telefone', 'WhatsApp com DDD', { type: 'tel', autocomplete: 'tel-national', maxlength: 16 }), campo('recado', 'Recado para a casa (se quiser)', { area: true, rows: 2, maxlength: 400 }), el('p', { class: 'erro', role: 'alert' }, erro), el('button', { class: 'bt', disabled: ocupado }, ocupado ? 'Reservando...' : 'Reservar com Pix')]
      : [el('a', { class: 'bt', href: `${loja.base}reservar/?chale=${chale}${sel.ate ? `&de=${sel.de}&ate=${sel.ate}` : ''}` }, 'Continuar reserva')]);
  a.replaceChildren(el('div', { class: 'cal' }, troca, meses({ q: k, sel, mes, hoje: A.hoje, escolhe, muda: n => { mes = outroMes(mes, n); tela(); a.querySelectorAll('.troca-mes button')[n < 0 ? 0 : 1]?.focus(); } })), resumo);
  if (foco) a.querySelector(`[data-dia="${foco}"]`)?.focus({ preventScroll: true });
}
async function fecha(e) {
  e.preventDefault(); if (ocupado) return; const falha = (n, t) => { erro = t; tela(); a.querySelector(n)?.focus(); }, m = motivo(sel);
  if (m) return falha('[data-dia]:not(:disabled)', m); if (d.nome.trim().length < 2) return falha('[name=nome]', 'Escreva seu nome.'); if (!foneOk(d.telefone)) return falha('[name=telefone]', 'Confira o WhatsApp: DDD e número.');
  const t = total(q(), sel.de, sel.ate); if (A.exemplo) return pago({ numero: 0, total_centavos: t, sinal_centavos: Math.round(t * A.sinal / 100) });
  ocupado = true; erro = ''; tela(); const r = await servidor('sites_chale_reservar', { p_loja: loja.loja, p_dados: { ...d, telefone: soFone(d.telefone), chale, chegada: sel.de, saida: sel.ate } }); ocupado = false;
  if (!r.ok) { if (r.ocupado) { const n = await agenda(); if (n.ok) Object.assign(A, n); sel = { de: '', ate: '' }; } erro = r.erro; return tela(); } pago(r);
}
function pago(r) {
  const cod = r.pix ? pixCodigo(r.pix, r.sinal_centavos, 'RESERVA' + r.numero) : 'DEMONSTRACAO SEM VALOR', av = el('p', { role: 'status' }), t = document.getElementById('tit-r'); t.textContent = r.pix ? `Reserva ${r.numero} feita` : 'É assim que o hóspede paga';
  const area = el('textarea', { readonly: true, rows: 3, 'aria-label': 'Código Pix copia e cola' }, cod), quando = `${q().nome}, de ${dataBr(sel.de)} a ${dataBr(sel.ate)}`;
  a.className = 'pago'; a.replaceChildren(qr(cod), el('div', {}, el('p', { class: 'preco grande' }, reais(r.sinal_centavos), el('small', {}, `sinal de ${reais(r.total_centavos)}`)), el('p', {}, quando + '.'), r.pix ? [area, el('button', { class: 'bt', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(cod); av.textContent = 'Código copiado. Cole no aplicativo do banco.'; } catch { area.select(); av.textContent = 'Copie o código selecionado.'; } } }, 'Copiar código Pix'), av, el('p', {}, 'As noites ficam guardadas por 24 horas. A casa confere o sinal e confirma no seu WhatsApp.'), el('a', { class: 'bt claro', target: '_blank', rel: 'noopener', href: `https://wa.me/${loja.zap}?text=${encodeURIComponent(`Olá! Fiz a reserva ${r.numero} no site: ${quando}. Paguei o sinal de ${reais(r.sinal_centavos)}.`)}` }, 'Já paguei, avisar a casa')]
    : [el('p', {}, 'Demonstração: nenhuma reserva foi feita e este código não cobra nada. No site no ar, aqui entra o Pix da casa, já com o valor do sinal.'), el('a', { class: 'bt', href: '../painel/' }, 'Ver a área da casa')]));
  t.focus(); scrollTo(0, 0);
}
if (!A.ok || !A.quartos.length) a.replaceChildren(el('p', {}, A.erro || 'A agenda ainda não está aberta.'), el('a', { class: 'bt', href: `https://wa.me/${loja.zap}` }, 'Perguntar no WhatsApp'));
else {
  if (!q()) chale = A.quartos[0].slug; const p = { de: dia(u.get('de')), ate: dia(u.get('ate')) };
  if (p.de && p.ate) { const m = motivo(p); m ? aviso = m : sel = p; } else sel = proximo(q());
  mes = (sel.de || (p.de >= A.hoje ? p.de : A.hoje)).slice(0, 7); tela();
  const f = document.getElementById('barra'); if (f) { f.de.min = f.ate.min = A.hoje; f.de.value = sel.de; f.ate.value = sel.ate; f.de.addEventListener('change', () => { if (f.de.value && f.ate.value <= f.de.value) f.ate.value = soma(f.de.value, Math.max(2, A.minimo)); }); }
}
