import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { BATIDAS, calcDia, hora, dur, pad } from './util';

const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
// Espelho de ponto do mês em PDF, com totais e alertas.
export async function pdfEspelho(m, mes, dias) {
  const [a, mm] = mes.split('-').map(Number);
  const nDias = new Date(a, mm, 0).getDate();
  let tt = 0, te = 0, ant = null;
  const linhas = [];
  for (let d = 1; d <= nDias; d++) {
    const id = `${mes}-${pad(d)}`; const b = dias[id]?.batidas || {};
    const c = calcDia(b, ant); if (b.saida) ant = b.saida.hora;
    tt += c.trab; te += c.extra;
    const sem = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][new Date(a, mm - 1, d).getDay()];
    linhas.push(`<tr class="${sem === 'Dom' ? 'dom' : ''}"><td>${pad(d)}/${pad(mm)} ${sem}</td>${BATIDAS.map((x) => `<td>${b[x.k] ? hora(b[x.k].hora) : ''}</td>`).join('')}<td>${c.almoco ? dur(c.almoco) : ''}</td><td>${c.trab ? dur(c.trab) : ''}</td><td>${c.extra ? dur(c.extra) : ''}</td><td class="al">${esc(c.alertas.join('; '))}</td></tr>`);
  }
  const html = `<html><head><meta charset="utf-8"><style>
  @page{size:A4 landscape;margin:12mm}body{font-family:Helvetica,Arial;font-size:10px;color:#111}
  h1{font-size:16px;margin:0}.sub{color:#555;margin:2px 0 10px}table{width:100%;border-collapse:collapse}
  th{background:#111;color:#c4952b;padding:5px;text-align:left}td{border-bottom:1px solid #ddd;padding:4px}
  tr.dom td{background:#f4f4f4}.al{color:#b45309}.tot td{font-weight:bold;border-top:2px solid #111}
  .ass{margin-top:40px;display:flex;justify-content:space-around}.ass div{border-top:1px solid #111;width:40%;text-align:center;padding-top:4px}
  </style></head><body>
  <h1>MODALY — Espelho de ponto</h1>
  <div class="sub">${esc(m.nome || m.email)} · CPF ${esc(m.cpf || '-')} · ${esc(m.cargo || 'Motorista')} · Mês ${pad(mm)}/${a}</div>
  <table><tr><th>Dia</th><th>Entrada</th><th>Saída alm.</th><th>Volta alm.</th><th>Saída</th><th>Almoço</th><th>Trabalhado</th><th>Extras</th><th>Alertas</th></tr>
  ${linhas.join('')}<tr class="tot"><td>Total</td><td></td><td></td><td></td><td></td><td></td><td>${dur(tt)}</td><td>${dur(te)}</td><td></td></tr></table>
  <div class="ass"><div>${esc(m.nome || 'Motorista')}</div><div>Modaly — Gestão</div></div>
  <p style="color:#777;margin-top:16px">Gerado pelo app Modaly em ${new Date().toLocaleString('pt-BR')}. Batidas com selfie e localização registradas no aparelho do motorista.</p>
  </body></html>`;
  if (Platform.OS === 'web') {
    // No computador abre a janela de impressão: escolha "Salvar como PDF".
    const w = window.open('', '_blank'); w.document.write(html); w.document.close(); w.document.title = `ponto-${(m.nome || 'motorista').replace(/\s+/g, '-')}-${mes}`; setTimeout(() => w.print(), 400);
    return { tt, te };
  }
  const { uri } = await Print.printToFileAsync({ html, width: 842, height: 595 });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Espelho de ponto', UTI: 'com.adobe.pdf' });
  return { tt, te };
}
