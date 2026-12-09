import { esc } from './utils.js';

const hoy = () => new Date().toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' });

/** Abre la ficha de medidas del cliente lista para imprimir o guardar como PDF (siempre en claro). */
export function imprimirMedidas(c, grupos, { taller = 'StitchPro', telefono = '', direccion = '' } = {}) {
  const med = c.medidas || {};
  const bloques = grupos.map(([g, items]) => {
    const has = items.filter(([k]) => med[k] != null);
    return has.length ? `<section><h2>${esc(g)}</h2><table>${has.map(([k, l]) => `<tr><td>${esc(l)}</td><td class="r">${med[k]} cm</td></tr>`).join('')}</table></section>` : '';
  }).join('');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Medidas · ${esc(c.nombre_completo)}</title><style>
    body{font-family:system-ui,Arial,sans-serif;color:#111;max-width:760px;margin:30px auto;padding:0 20px}
    h1{margin:0;font-size:24px}h2{font-size:13px;margin:0 0 6px;text-transform:uppercase;letter-spacing:.06em;color:#555}
    .top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:18px}
    .cols{columns:2;column-gap:32px}section{break-inside:avoid;margin-bottom:18px}
    table{width:100%;border-collapse:collapse}td{padding:6px 4px;border-bottom:1px solid #ddd;font-size:14px}.r{text-align:right;font-weight:600}
    small{color:#666}.notas{margin-top:10px;font-size:14px}
    @media print{button{display:none}}</style></head><body>
    <div class="top"><div><h1>${esc(c.nombre_completo)}</h1><small>${esc(c.telefono || '')}</small></div>
    <div style="text-align:right"><b>${esc(taller)}</b><br><small>${esc([telefono, direccion].filter(Boolean).join(' · '))}<br>Ficha de medidas · ${hoy()}</small></div></div>
    <div class="cols">${bloques || '<p>Sin medidas registradas.</p>'}</div>
    ${c.notas ? `<h2 style="margin-top:14px">Notas</h2><div class="notas">${esc(c.notas)}</div>` : ''}
    <p style="text-align:center;margin-top:24px"><button onclick="print()">Imprimir / Guardar PDF</button></p></body></html>`;
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.write(html); w.document.close(); w.focus();
  return true;
}