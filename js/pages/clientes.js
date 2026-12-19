import { requireAuth } from '../core/auth.js';
import { mountShell } from '../core/shell.js';
import { formModal, infoModal } from '../core/modal.js';
import { $, esc, toast } from '../core/utils.js';
import { estimador } from '../core/estimador.js';
import * as S from '../services/index.js';

await requireAuth();
await mountShell('clientes');

/* Hoja de medidas: mismo orden y nombres que la hoja impresa del taller. [clave_en_jsonb, etiqueta] */
const HOJA = [
  ['busto', 'Contorno de Busto'], ['cintura', 'Contorno de Cintura'], ['cadera', 'Contorno de Cadera'], ['ancho_espalda', 'Ancho de Espalda'], ['ancho_pecho', 'Ancho de Pecho'],
  ['talle_delantero', 'Talle Frente'], ['talle_atras', 'Talle Atrás'], ['talle_centro_posterior', 'Centro Frente'], ['largo_talle', 'Centro Atrás'], ['costado', 'Costado'], ['hombro', 'Hombro'],
  ['cuello', 'Contorno de Cuello'], ['cuello_delantero', 'Cuello Delantero'], ['cuello_espalda', 'Cuello Espalda'], ['largo_manga', 'Largo de Manga'], ['largo_interno_manga', 'Largo int. de Manga'],
  ['largo_blusa', 'Largo de Blusa'], ['largo_falda', 'Largo de Falda'], ['altura_cadera', 'Altura de Cadera'], ['largo_pantalon', 'Largo de Pantalón'], ['tiro', 'Tiro'], ['contorno_rodilla', 'Rodilla'], ['ancho_bota', 'Bota'],
  ['largo_bata', 'Largo de Bata'], ['largo_chaqueta', 'Largo de Chaqueta'], ['largo_capa', 'Largo de Capa'], ['largo_abrigo', 'Largo de Abrigo'], ['separacion_busto', 'Separación de busto'], ['altura_busto', 'Altura de busto'],
];
/* Medidas que no están en la hoja: van al final */
const ADICIONALES = [
  ['radio_busto', 'Radio de busto'], ['ancho_torax', 'Ancho de tórax'], ['escote', 'Escote'], ['talle_centro_delantero', 'Talle centro delantero'], ['largo_talle_posterior', 'Largo de talle posterior'],
  ['estatura', 'Estatura'], ['largo_falda_larga', 'Largo de falda larga total'], ['contorno_brazo', 'Contorno de manga'], ['contorno_puno', 'Contorno de puño'],
  ['ciza_delantero', 'Ciza delantero'], ['ciza_posterior', 'Ciza posterior'], ['contorno_ciza', 'Contorno de ciza'],
];
const GRUPOS = [['Hoja de medidas', HOJA], ['Adicionales', ADICIONALES]];
const MED = GRUPOS.flatMap(([, items]) => items);
const RESUMEN = ['busto', 'cintura', 'cadera'];

/* Se toman completas pero se usan divididas: la clave indica entre cuánto (½, ¼, ⅕) */
const DIV = { busto: 4, cintura: 4, cadera: 4, contorno_rodilla: 4, ancho_bota: 4, ancho_espalda: 2, ancho_pecho: 2, separacion_busto: 2, ancho_torax: 2, contorno_brazo: 2, contorno_puno: 2, cuello: 5 };
const SIMB = { 2: '½', 4: '¼', 5: '⅕' };
const f2 = (x) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(x);
const frac = (k, v) => (DIV[k] ? { s: SIMB[DIV[k]], d: DIV[k], v: v / DIV[k] } : null);

const FIELDS = [
  { k: 'nombre_completo', l: 'Nombre completo', req: 1, full: 1 },
  { k: 'telefono', l: 'Teléfono / WhatsApp', full: 1 },
  ...GRUPOS.flatMap(([g, items]) => [{ t: 'section', l: `${g} (cm)` }, ...items.map(([k, l]) => ({ k: 'm_' + k, l, t: 'number' }))]),
  { t: 'section', l: 'Notas' },
  { k: 'notas', l: 'Notas', t: 'textarea', full: 1 },
];

let rows = [], inv = [], cfg = null, maq = [], Q = '';
const match = (r) => !Q || JSON.stringify(r).toLowerCase().includes(Q);
const wa = (t) => { const d = String(t || '').replace(/\D/g, ''); return d ? `https://wa.me/${d.length === 10 ? '57' + d : d}` : ''; };
const count = (r) => MED.filter(([k]) => r.medidas?.[k] != null).length;

async function load() {
  try { [rows, inv, cfg, maq] = await Promise.all([S.clientes.list(), S.inventario.list(), S.config.get(), S.maquinas.list()]); } catch (e) { toast(e.message, true); }
  render();
}

function render() {
  const list = rows.filter(match);
  $('#table').innerHTML = list.length
    ? `<table class="tbl"><thead><tr><th>Nombre</th><th>Teléfono</th><th>Medidas (cm)</th><th></th></tr></thead><tbody>${list.map((r) => {
      const n = count(r), clave = RESUMEN.filter((k) => r.medidas?.[k] != null).map((k) => `${k} ${r.medidas[k]}`).join(' · ');
      const link = wa(r.telefono);
      return `<tr><td>${esc(r.nombre_completo)}</td>
        <td>${esc(r.telefono || '—')} ${link ? `<a class="lnk" href="${link}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</td>
        <td>${n ? `${clave || ''} <button class="btn ghost sm" data-ver="${r.id}">Ver las ${n}</button>` : '—'}</td>
        <td class="act"><button class="btn green sm" data-calc="${r.id}">Calcular prenda</button><button class="btn ghost sm" data-print="${r.id}">Imprimir medidas</button><button class="btn ghost sm" data-edit="${r.id}">Editar</button><button class="btn bad sm" data-del="${r.id}">Eliminar</button></td></tr>`;
    }).join('')}</tbody></table>`
    : `<div class="empty">${rows.length ? 'Sin resultados' : 'Aún no tienes clientes. Agrega el primero.'}</div>`;
}

function ver(r) {
  const html = GRUPOS.map(([g, items]) => {
    const has = items.filter(([k]) => r.medidas?.[k] != null);
    return has.length ? `<h4 class="sec">${g}</h4><div class="mgrid">${has.map(([k, l]) => { const f = frac(k, r.medidas[k]); return `<div><span>${l}</span><b>${r.medidas[k]} cm${f ? ` <small class="hint">· ${f.s} = ${f2(f.v)}</small>` : ''}</b></div>`; }).join('')}</div>` : '';
  }).join('') + (r.notas ? `<h4 class="sec">Notas</h4><p style="color:var(--tx)">${esc(r.notas)}</p>` : '') + `<div class="modal-act" style="margin-top:14px"><button type="button" class="btn green sm" data-print="${r.id}">Imprimir medidas</button></div>`;
  infoModal({ title: r.nombre_completo, html });
}

/* Hoja imprimible (A4): se abre en una ventana; "Guardar como PDF" o imprimir desde el diálogo del navegador */
function imprimir(r) {
  const med = r.medidas || {};
  const fila = ([k, l]) => {
    const v = med[k], f = v != null ? frac(k, v) : null;
    return `<tr><td class="l">${esc(l)}</td><td>${DIV[k] ? `1/${DIV[k]}` : ''}</td><td>${v != null ? f2(v) : ''}</td><td class="r">${f ? f2(f.v) : ''}</td><td></td><td></td></tr>`;
  };
  const extras = ADICIONALES.filter(([k]) => med[k] != null);
  const w = window.open('', '_blank');
  if (!w) return toast('Permite las ventanas emergentes para imprimir', true);
  w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Medidas - ${esc(r.nombre_completo)}</title><style>
    @page{size:A4;margin:10mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#111;font-size:10pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .top{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:4mm}.top h1{margin:0;font-size:15pt}.top span{font-size:9pt;color:#444}
    table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #222;height:7.4mm;padding:0 2mm;text-align:center;font-size:9.5pt}
    th{background:#d6dcea;font-size:9pt;letter-spacing:.3px}td.l,th.l{text-align:left;font-weight:600}td.r{font-weight:700}
    col.a{width:40%}col.b{width:9%}col.c{width:14%}col.d{width:13%}col.e{width:12%}col.f{width:12%}
    tr{page-break-inside:avoid}thead{display:table-header-group}.sep td{background:#d6dcea;font-weight:700;text-align:left}
  </style></head><body>
    <div class="top"><h1>Cliente: ${esc(r.nombre_completo)}</h1><span>${r.telefono ? esc(r.telefono) + ' · ' : ''}${new Date().toLocaleDateString('es-CO')}</span></div>
    <table><colgroup><col class="a"><col class="b"><col class="c"><col class="d"><col class="e"><col class="f"></colgroup>
      <thead><tr><th class="l">MEDIDAS</th><th>DIVIDIR</th><th>MEDIDA (cm)</th><th>RESULTADO</th><th></th><th></th></tr></thead>
      <tbody>${HOJA.map(fila).join('')}${extras.length ? `<tr class="sep"><td colspan="6">ADICIONALES</td></tr>${extras.map(fila).join('')}` : ''}</tbody></table>
    ${r.notas ? `<p style="margin-top:4mm;font-size:9pt"><b>Notas:</b> ${esc(r.notas)}</p>` : ''}
  </body></html>`);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 350);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-print]');
  if (b) { const r = rows.find((x) => x.id === b.dataset.print); if (r) imprimir(r); }
});

async function edit(row) {
  const values = { ...row, ...Object.fromEntries(MED.map(([k]) => ['m_' + k, row?.medidas?.[k]])) };
  const preview = (x) => {
    const fr = MED.map(([k, l]) => [l, x['m_' + k] != null ? frac(k, x['m_' + k]) : null]).filter(([, f]) => f);
    return fr.length ? `<div class="mgrid">${fr.map(([l, f]) => `<div><span>${l} (${f.s})</span><b>${f2(f.v)} cm</b></div>`).join('')}</div>` : 'Al escribir un contorno o ancho verás aquí su mitad (½), cuarta (¼) o quinta (⅕).';
  };
  const v = await formModal({ title: row ? 'Editar cliente' : 'Nuevo cliente', fields: FIELDS, values, preview });
  if (!v) return;
  const medidas = { ...(row?.medidas || {}) };
  MED.forEach(([k]) => (v['m_' + k] == null ? delete medidas[k] : (medidas[k] = v['m_' + k])));
  const out = { nombre_completo: v.nombre_completo.trim(), telefono: v.telefono?.trim() || null, notas: v.notas?.trim() || null, medidas };
  try { row ? await S.clientes.update(row.id, out) : await S.clientes.create(out); toast('Guardado'); await load(); }
  catch (e) { toast(e.message, true); }
}

async function calcular(cliente) {
  if (!inv.length) return toast('Primero crea tus insumos (tela, hilo…) en Inventario', true);
  const v = await estimador({ cliente, inv, cfg, maq });
  if (!v) return;
  try {
    await S.pedidos.create({ cliente_id: cliente.id, servicio_id: null, estado: 'pendiente', total_cobrado: v.res.precio_final, notas: v.detalle,
      items: [{ servicio_id: null, nombre: v.nombre, prenda: v.prenda, tipo: 'confeccion', cantidad: 1, precio: v.res.precio_final, minutos: v.minutos, costo_neto: v.res.costo_neto, energia: v.res.desglose.energia, insumos: v.insumos }] });
    toast('Orden creada: ya la ves en Órdenes');
  } catch (e) { toast(e.message, true); }
}

$('#new').onclick = () => edit();
$('#page').addEventListener('click', async (e) => {
  const v = e.target.closest('[data-ver]'), ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]'), calc = e.target.closest('[data-calc]');
  if (calc) calcular(rows.find((r) => r.id === calc.dataset.calc));
  else if (v) ver(rows.find((r) => r.id === v.dataset.ver));
  else if (ed) edit(rows.find((r) => r.id === ed.dataset.edit));
  else if (del && confirm('¿Eliminar este cliente?')) {
    try { await S.clientes.remove(del.dataset.del); toast('Eliminado'); await load(); }
    catch (err) { toast(/foreign key|23503/i.test(err.message) ? 'No se puede eliminar: tiene órdenes asociadas' : err.message, true); }
  }
});
document.addEventListener('shell:search', (e) => { Q = e.detail; render(); });
load();