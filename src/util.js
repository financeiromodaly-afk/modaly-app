import * as ImageManipulator from 'expo-image-manipulator';
import { addDoc, collection, serverTimestamp, getDoc, doc } from 'firebase/firestore';
import { db } from './firebase';

export const pad = (n) => String(n).padStart(2, '0');
export const hoje = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hora = (t) => { const d = toDate(t); return d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '--:--'; };
export const dataBR = (t) => { const d = toDate(t); return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : ''; };
export const toDate = (t) => (!t ? null : t.toDate ? t.toDate() : t instanceof Date ? t : new Date(t));
export const dur = (min) => { const m = Math.max(0, Math.round(min || 0)); return `${Math.floor(m / 60)}h${pad(m % 60)}`; };
export const brl = (v) => 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ',');
export const num = (s) => Number(String(s || '').replace(/\./g, '').replace(',', '.')) || 0;
export const ekey = (e) => String(e || '').trim().toLowerCase();

export const BATIDAS = [
  { k: 'entrada', label: 'Entrada' },
  { k: 'saidaAlmoco', label: 'Saída almoço' },
  { k: 'voltaAlmoco', label: 'Volta almoço' },
  { k: 'saida', label: 'Saída' },
];

// Fotos ficam no próprio banco (sem Firebase Storage, que exige plano pago).
export async function salvarFoto(uri, uid, tipo, largura = 480) {
  const r = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: largura } }], {
    compress: 0.5, format: ImageManipulator.SaveFormat.JPEG, base64: true,
  });
  const ref = await addDoc(collection(db, 'midias'), {
    uid, tipo, mime: 'image/jpeg', data: r.base64, criadoEm: serverTimestamp(),
  });
  return ref.id;
}
const cache = {};
export async function lerMidia(id) {
  if (!id) return null;
  if (cache[id]) return cache[id];
  const s = await getDoc(doc(db, 'midias', id));
  if (!s.exists()) return null;
  const v = s.data();
  return (cache[id] = `data:${v.mime};base64,${v.data}`);
}

// Cálculo da jornada (Lei 13.103/2015 e CLT).
export function calcDia(b = {}, saidaAnterior) {
  const t = (k) => toDate(b[k]?.hora);
  const e = t('entrada'), sa = t('saidaAlmoco'), va = t('voltaAlmoco'), s = t('saida');
  const mins = (a, z) => (a && z ? (z - a) / 60000 : 0);
  let trab = 0;
  if (e && sa) trab += mins(e, sa); else if (e && s && !sa) trab += mins(e, s);
  if (va && s) trab += mins(va, s);
  const almoco = sa && va ? mins(sa, va) : 0;
  const alertas = [];
  if (sa && va && almoco < 60) alertas.push('Almoço menor que 1h');
  if (e && s && !sa) alertas.push('Sem intervalo de almoço');
  if (trab > 600) alertas.push('Jornada acima de 10h');
  else if (trab > 480 + 120) alertas.push('Mais de 2h extras');
  if (saidaAnterior && e && mins(toDate(saidaAnterior), e) < 660) alertas.push('Interjornada menor que 11h');
  for (const x of BATIDAS) if (b[x.k] && !b[x.k].foto) alertas.push('Batida sem selfie');
  if (e && !s) alertas.push('Sem saída');
  return { trab, almoco, extra: Math.max(0, trab - 480), alertas: [...new Set(alertas)] };
}

export const distKm = (a, b) => {
  const R = 6371, r = (x) => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
