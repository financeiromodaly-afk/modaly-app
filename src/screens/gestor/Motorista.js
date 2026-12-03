import React, { useEffect, useMemo, useState } from 'react';
import { View, Alert, ScrollView } from 'react-native';
import { doc, onSnapshot, collection, query, where, getDocs, orderBy, setDoc, Timestamp, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { Tela, Card, Txt, Botao, Campo, Chips, Foto, Linha, Badge } from '../../components/ui';
import Mapa from '../../Mapa';
import { CAMPOS } from '../driver/Perfil';
import { pdfEspelho } from '../../pdf';
import { BATIDAS, calcDia, hora, dur, hoje, pad, distKm, toDate, dataBR } from '../../util';
import { C } from '../../theme';

const mesAtual = () => hoje().slice(0, 7);
const mesesOp = () => { const r = []; const d = new Date(); for (let i = 0; i < 6; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); r.push(`${x.getFullYear()}-${pad(x.getMonth() + 1)}`); } return r; };

export default function Motorista({ route, navigation }) {
  const { uid } = route.params;
  const [m, setM] = useState({});
  const [aba, setAba] = useState('ponto');
  const [mes, setMes] = useState(mesAtual());
  const [dias, setDias] = useState({});
  const [diaRota, setDiaRota] = useState(hoje());
  const [rota, setRota] = useState([]);
  const [ed, setEd] = useState(null);
  const [gerando, setGerando] = useState(false);
  const [checks, setChecks] = useState([]);

  useEffect(() => onSnapshot(doc(db, 'usuarios', uid), (s) => { setM(s.data() || {}); navigation.setOptions({ title: s.data()?.nome || 'Motorista' }); }, () => {}), [uid]);
  useEffect(() => onSnapshot(query(collection(db, 'ponto', uid, 'dias'), where('data', '>=', mes + '-01'), where('data', '<=', mes + '-31')),
    (s) => setDias(Object.fromEntries(s.docs.map((d) => [d.id, d.data()]))), (e) => Alert.alert('Erro ao carregar ponto', e.code || e.message)), [uid, mes]);
  useEffect(() => {
    const [a, mm, d] = diaRota.split('-').map(Number);
    const ini = new Date(a, mm - 1, d), fim = new Date(a, mm - 1, d + 1);
    return onSnapshot(query(collection(db, 'localizacoes', uid, 'pontos'), where('ts', '>=', Timestamp.fromDate(ini)), where('ts', '<', Timestamp.fromDate(fim)), orderBy('ts')),
      (s) => setRota(s.docs.map((x) => { const v = x.data(); return { lat: v.lat, lng: v.lng, ts: v.ts }; })), () => {});
  }, [uid, diaRota]);
  useEffect(() => { if (aba === 'checklist') getDocs(query(collection(db, 'checklists'), where('uid', '==', uid))).then((s) => setChecks(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.data || '').localeCompare(a.data || '')).slice(0, 20))).catch(() => {}); }, [aba]);

  const km = useMemo(() => rota.reduce((t, p, i) => (i ? t + distKm(rota[i - 1], p) : 0), 0), [rota]);
  const ordem = Object.keys(dias).sort().reverse();
  const tot = Object.values(dias).reduce((t, d) => { const c = calcDia(d.batidas); return { t: t.t + c.trab, e: t.e + c.extra, a: t.a + c.alertas.filter((x) => x !== 'Sem saída').length }; }, { t: 0, e: 0, a: 0 });
  const batidasDia = dias[diaRota]?.batidas || {};
  const marcas = BATIDAS.filter((b) => batidasDia[b.k]?.pos).map((b) => ({ ...batidasDia[b.k].pos, titulo: b.label + ' ' + hora(batidasDia[b.k].hora), fixo: true }));
  if (m.ultimaPos && diaRota === hoje()) marcas.push({ lat: m.ultimaPos.lat, lng: m.ultimaPos.lng, titulo: 'Agora (' + hora(m.ultimaPos.ts) + ')', cor: C.blue, fixo: true });

  const pdf = async () => { setGerando(true); try { await pdfEspelho(m, mes, dias); } catch (e) { Alert.alert('Erro ao gerar PDF', e.message); } setGerando(false); };
  const salvarCad = async () => { await setDoc(doc(db, 'usuarios', uid), { ...ed, atualizadoEm: serverTimestamp() }, { merge: true }); setEd(null); Alert.alert('✅ Cadastro atualizado'); };
  const ultimos7 = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return hoje(d); });

  return (
    <Tela>
      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Foto id={m.fotoRef} size={64} style={{ borderRadius: 32 }} />
        <View style={{ flex: 1 }}>
          <Txt b size={17}>{m.nome || m.email}</Txt>
          <Txt dim size={13}>{m.email}{m.tel ? ' · ' + m.tel : ''}</Txt>
          <Txt dim size={13}>{m.placa || 'sem placa'}{m.cnhVenc ? ' · CNH vence ' + m.cnhVenc : ''}{m.cnhEAR ? ' · EAR' : ''}</Txt>
        </View>
      </Card>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Botao small style={{ flex: 1 }} tipo="dark" title="💬 Conversar" onPress={() => navigation.navigate('ChatGestor', { uid })} />
      </View>
      <Chips opcoes={[{ v: 'ponto', l: 'Ponto' }, { v: 'trajeto', l: 'Trajeto' }, { v: 'selfies', l: 'Selfies' }, { v: 'checklist', l: 'Checklist' }, { v: 'cadastro', l: 'Cadastro' }]} valor={aba} onChange={setAba} />

      {aba === 'ponto' && (<>
        <Chips opcoes={mesesOp().map((x) => ({ v: x, l: x.split('-').reverse().join('/') }))} valor={mes} onChange={setMes} />
        <Card>
          <Linha l="Dias trabalhados" v={ordem.length} /><Linha l="Horas trabalhadas" v={dur(tot.t)} /><Linha l="Horas extras" v={dur(tot.e)} /><Linha l="Alertas" v={tot.a} />
          <Botao title="📄 Baixar espelho de ponto em PDF" onPress={pdf} loading={gerando} />
        </Card>
        {ordem.map((id) => { const b = dias[id].batidas || {}; const c = calcDia(b); return (
          <Card key={id} style={{ paddingVertical: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt b>{id.split('-').reverse().join('/')}</Txt><Txt>{dur(c.trab)}{c.extra ? ` (+${dur(c.extra)})` : ''}</Txt></View>
            <Txt dim size={13}>{BATIDAS.map((x) => hora(b[x.k]?.hora)).join('  ·  ')}</Txt>
            {c.alertas.map((a) => <Txt key={a} size={12} style={{ color: C.warn }}>⚠️ {a}</Txt>)}
          </Card>); })}
      </>)}

      {aba === 'trajeto' && (<>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}><Chips opcoes={ultimos7.map((d) => ({ v: d, l: d === hoje() ? 'Hoje' : d.slice(8) + '/' + d.slice(5, 7) }))} valor={diaRota} onChange={setDiaRota} /></ScrollView>
        <Mapa trajeto={rota} marcadores={marcas} altura={380} />
        <Card style={{ marginTop: 10 }}>
          <Linha l="Distância percorrida" v={km.toFixed(1).replace('.', ',') + ' km'} />
          <Linha l="Pontos de GPS" v={rota.length} />
          <Linha l="Primeiro / último" v={rota.length ? hora(rota[0].ts) + ' – ' + hora(rota[rota.length - 1].ts) : '-'} />
        </Card>
      </>)}

      {aba === 'selfies' && (<>
        <Card style={{ alignItems: 'center' }}><Txt dim size={12}>Foto de referência</Txt><Foto id={m.fotoRef} size={120} /></Card>
        {ordem.slice(0, 15).map((id) => { const b = dias[id].batidas || {}; return (
          <Card key={id}>
            <Txt b style={{ marginBottom: 6 }}>{id.split('-').reverse().join('/')}</Txt>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {BATIDAS.map((x) => (<View key={x.k} style={{ alignItems: 'center' }}>
                <Foto id={b[x.k]?.foto} size={72} />
                <Txt dim size={11}>{x.label.split(' ')[0]} {hora(b[x.k]?.hora)}</Txt>
                {b[x.k] && b[x.k].rosto === false && <Badge t="rosto?" cor={C.bad} />}
              </View>))}
            </View>
          </Card>); })}
      </>)}

      {aba === 'checklist' && (checks.length ? checks.map((c) => (
        <Card key={c.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt b>{c.data?.split('-').reverse().join('/')} · {c.placa}</Txt>{c.problemas?.length ? <Badge t={c.problemas.length + ' problema(s)'} cor={C.bad} /> : <Badge t="Tudo OK" cor={C.ok} />}</View>
          {c.km ? <Txt dim size={13}>Km {c.km}</Txt> : null}
          {c.problemas?.map((p) => <Txt key={p} size={13} style={{ color: C.bad }}>• {p}</Txt>)}
          {c.obs ? <Txt size={13}>Obs.: {c.obs}</Txt> : null}
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>{Object.values(c.fotos || {}).map((f) => <Foto key={f} id={f} size={56} />)}</View>
        </Card>)) : <Txt dim>Nenhum checklist enviado.</Txt>)}

      {aba === 'cadastro' && (ed ? (<>
        {CAMPOS.map(([sec, cs]) => (<Card key={sec}><Txt b style={{ color: C.gold, marginBottom: 8 }}>{sec}</Txt>
          {cs.map(([k, l, kb]) => <Campo key={k} label={l} value={ed[k] ? String(ed[k]) : ''} keyboardType={kb} onChangeText={(v) => setEd((o) => ({ ...o, [k]: v }))} />)}</Card>))}
        <Botao title="Salvar" onPress={salvarCad} /><Botao title="Cancelar" tipo="dark" onPress={() => setEd(null)} />
      </>) : (<>
        {CAMPOS.map(([sec, cs]) => (<Card key={sec}><Txt b style={{ color: C.gold, marginBottom: 4 }}>{sec}</Txt>{cs.map(([k, l]) => <Linha key={k} l={l.split(' (')[0]} v={m[k] || '-'} />)}</Card>))}
        <Card><Linha l="CNH com EAR" v={m.cnhEAR ? 'Sim' : 'Não'} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}><View style={{ alignItems: 'center' }}><Foto id={m.cnhFoto} size={80} /><Txt dim size={11}>CNH</Txt></View><View style={{ alignItems: 'center' }}><Foto id={m.crlvFoto} size={80} /><Txt dim size={11}>CRLV</Txt></View></View></Card>
        <Botao title="Editar cadastro" onPress={() => setEd(Object.fromEntries(CAMPOS.flatMap(([, cs]) => cs.map(([k]) => [k, m[k] || '']))))} />
      </>))}
    </Tela>
  );
}
