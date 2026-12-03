import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import Svg, { Path, Line, Circle, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { collection, onSnapshot, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../../firebase';
import { useMotoristas } from '../../hooks';
import { Tela, Txt, Chips } from '../../components/ui';
import { BATIDAS, calcDia, dur, hoje, pad, hora, toDate, brl } from '../../util';
import { C } from '../../theme';
import { TIPOS } from '../driver/Despesas';

// Cores dos totalizadores (mesmo esquema do modelo de painel).
const K = { amarelo: '#f2c811', azul: '#1497e0', rosa: '#e83e8c', verde: '#5aa83c', laranja: '#f7941d', roxo: '#7b3fd1', turquesa: '#26b5a8', vermelho: '#c1121f', lima: '#b9cf2f' };
const TOL = 10; // minutos de tolerância de atraso
const mesesOp = () => [...Array(6)].map((_, i) => { const d = new Date(); const x = new Date(d.getFullYear(), d.getMonth() - i, 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}`; });
const minDoDia = (t) => { const d = toDate(t); return d ? d.getHours() * 60 + d.getMinutes() : null; };
const hm = (s) => { const [h, m] = String(s || '08:00').split(':').map(Number); return (h || 0) * 60 + (m || 0); };

function Kpi({ cor, titulo, l1, u1, l2, u2, w, onPress }) {
  const escuro = [K.amarelo, K.lima].includes(cor);
  const tc = escuro ? '#222' : '#fff';
  return (
    <TouchableOpacity activeOpacity={onPress ? 0.8 : 1} onPress={onPress} style={{ width: w, backgroundColor: cor, borderRadius: 12, overflow: 'hidden', margin: 5 }}>
      <View style={{ minHeight: 62, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: escuro ? '#0002' : '#fff4' }}>
        <Text style={{ color: tc, fontSize: 17, textAlign: 'center', fontWeight: '500' }}>{titulo}</Text>
      </View>
      <View style={{ alignItems: 'center', paddingVertical: 10 }}>
        <Text style={{ color: tc, fontSize: 19, fontWeight: '800' }}>{l1}<Text style={{ fontSize: 12, fontWeight: '500' }}> {u1}</Text></Text>
        {l2 != null && <Text style={{ color: tc, fontSize: 17, fontWeight: '800' }}>{l2}<Text style={{ fontSize: 12, fontWeight: '500' }}> {u2}</Text></Text>}
      </View>
    </TouchableOpacity>
  );
}
function Bloco({ titulo, children, w, direita }) {
  return (
    <View style={{ width: w, backgroundColor: C.card, borderRadius: 10, borderWidth: 1, borderColor: C.line, margin: 5, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Text style={{ color: C.txt, fontSize: 15, fontWeight: '600' }}>{titulo}</Text>{direita}
      </View>
      {children}
    </View>
  );
}
function Tabela({ cols, linhas, vazio = 'Sem dados no período.', onRow }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', backgroundColor: C.card2, paddingHorizontal: 10, paddingVertical: 7 }}>
        {cols.map((c, i) => <Text key={i} style={{ flex: c.f || 1, color: C.dim, fontSize: 11, fontWeight: '700', textAlign: c.r ? 'right' : 'left', letterSpacing: 0.5 }}>{c.t.toUpperCase()}</Text>)}
      </View>
      {!linhas.length && <Text style={{ color: C.dim, padding: 12, fontSize: 13 }}>{vazio}</Text>}
      {linhas.map((l, j) => (
        <TouchableOpacity key={j} disabled={!onRow} onPress={() => onRow?.(j)} style={{ flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 8, backgroundColor: j % 2 ? '#ffffff05' : 'transparent' }}>
          {cols.map((c, i) => <Text key={i} numberOfLines={1} style={{ flex: c.f || 1, color: C.txt, fontSize: 12.5, textAlign: c.r ? 'right' : 'left' }}>{l[i]}</Text>)}
        </TouchableOpacity>
      ))}
    </View>
  );
}
function Grafico({ dados, w }) {
  const H = 210, pl = 30, pr = 12, pt = 24, pb = 28;
  const W = Math.max(w - 2, 260);
  const max = Math.max(4, ...dados.map((d) => d.v));
  const x = (i) => pl + (i * (W - pl - pr)) / Math.max(1, dados.length - 1);
  const y = (v) => pt + (H - pt - pb) * (1 - v / max);
  const linha = dados.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.v).toFixed(1)}`).join(' ');
  const area = dados.length ? `${linha} L${x(dados.length - 1)},${H - pb} L${x(0)},${H - pb} Z` : '';
  const passo = dados.length > 16 ? 2 : 1;
  return (
    <Svg width={W} height={H}>
      <Defs><LinearGradient id="g" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.gold} stopOpacity="0.85" /><Stop offset="1" stopColor={C.gold} stopOpacity="0.05" /></LinearGradient></Defs>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (<React.Fragment key={f}>
        <Line x1={pl} x2={W - pr} y1={y(max * f)} y2={y(max * f)} stroke={C.line} strokeWidth={1} />
        <SvgText x={pl - 6} y={y(max * f) + 4} fill={C.dim} fontSize="10" textAnchor="end">{Math.round(max * f)}</SvgText>
      </React.Fragment>))}
      {area ? <Path d={area} fill="url(#g)" /> : null}
      {linha ? <Path d={linha} stroke={C.gold2} strokeWidth={2} fill="none" /> : null}
      {dados.map((d, i) => (<React.Fragment key={i}>
        <Circle cx={x(i)} cy={y(d.v)} r={2.5} fill={C.gold2} />
        {d.v > 0 && <SvgText x={x(i)} y={y(d.v) - 7} fill={C.txt} fontSize="9" textAnchor="middle">{d.v}</SvgText>}
        {i % passo === 0 && <SvgText x={x(i)} y={H - 9} fill={C.dim} fontSize="9.5" textAnchor="middle">{d.l}</SvgText>}
      </React.Fragment>))}
    </Svg>
  );
}

export default function Painel({ navigation }) {
  const mot = useMotoristas();
  const { width } = useWindowDimensions();
  const [mes, setMes] = useState(hoje().slice(0, 7));
  const [dias, setDias] = useState({});
  const [desp, setDesp] = useState([]);
  const [tar, setTar] = useState([]);
  const [sos, setSos] = useState([]);
  const ids = mot.map((m) => m.id).join();

  useEffect(() => {
    setDias({});
    const subs = mot.map((m) => onSnapshot(query(collection(db, 'ponto', m.id, 'dias'), where('data', '>=', mes + '-01'), where('data', '<=', mes + '-31')),
      (s) => setDias((o) => ({ ...o, [m.id]: Object.fromEntries(s.docs.map((d) => [d.id, d.data().batidas || {}])) })), () => {}));
    return () => subs.forEach((u) => u());
  }, [ids, mes]);
  useEffect(() => onSnapshot(query(collection(db, 'despesas'), where('data', '>=', mes + '-01'), where('data', '<=', mes + '-31')), (s) => setDesp(s.docs.map((d) => d.data())), () => {}), [mes]);
  useEffect(() => onSnapshot(query(collection(db, 'tarefas'), orderBy('criadoEm', 'desc'), limit(300)), (s) => setTar(s.docs.map((d) => d.data())), () => {}), []);
  useEffect(() => onSnapshot(query(collection(db, 'sos'), where('ativo', '==', true)), (s) => setSos(s.docs.map((d) => d.data())), () => {}), []);

  const r = useMemo(() => {
    const [a, mm] = mes.split('-').map(Number);
    const nDias = new Date(a, mm, 0).getDate();
    const ateDia = mes === hoje().slice(0, 7) ? new Date().getDate() : nDias;
    const porDia = [...Array(nDias)].map((_, i) => ({ l: `${pad(i + 1)}/${pad(mm)}`, v: 0 }));
    const linhas = [];
    const tot = { trab: 0, extra: 0, atrasoMin: 0, atrasoP: new Set(), extraP: new Set(), faltas: 0, faltaP: new Set(), alertas: 0, alertaP: new Set(), presentes: 0 };
    mot.forEach((m) => {
      const dm = dias[m.id] || {};
      const ent = hm(m.horaEntrada);
      let t = 0, e = 0, at = 0, ds = 0, fa = 0, al = 0, ant = null;
      const inicio = toDate(m.criadoEm);
      for (let d = 1; d <= ateDia; d++) {
        const id = `${mes}-${pad(d)}`; const b = dm[id];
        const data = new Date(a, mm - 1, d);
        if (b && b.entrada) {
          const c = calcDia(b, ant); if (b.saida) ant = b.saida.hora;
          t += c.trab; e += c.extra; ds++; al += c.alertas.filter((x) => x !== 'Sem saída' || id !== hoje()).length;
          porDia[d - 1].v++;
          const me = minDoDia(b.entrada.hora); if (me != null && me > ent + TOL) at += me - ent;
          if (id === hoje()) tot.presentes++;
        } else if (data.getDay() !== 0 && data.getDay() !== 6 && (!inicio || data >= new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate())) && id !== hoje()) fa++;
      }
      tot.trab += t; tot.extra += e; tot.atrasoMin += at; tot.faltas += fa; tot.alertas += al;
      if (at) tot.atrasoP.add(m.id); if (e) tot.extraP.add(m.id); if (fa) tot.faltaP.add(m.id); if (al) tot.alertaP.add(m.id);
      linhas.push({ id: m.id, row: [m.matricula || '-', m.nome || m.email, ds, dur(t), dur(e), dur(at), fa] });
    });
    const gasto = desp.reduce((s, x) => s + (x.valor || 0), 0);
    const porTipo = TIPOS.map((tp) => [tp.l, desp.filter((x) => x.tipo === tp.v).length, brl(desp.filter((x) => x.tipo === tp.v).reduce((s, x) => s + (x.valor || 0), 0))]).filter((x) => x[1]);
    const placas = {}; desp.forEach((x) => { const p = x.placa || '-'; placas[p] = placas[p] || { n: 0, v: 0, l: 0 }; placas[p].n++; placas[p].v += x.valor || 0; placas[p].l += x.litros || 0; });
    const tm = tar.filter((x) => (toDate(x.criadoEm) ? hoje(toDate(x.criadoEm)).slice(0, 7) === mes : true));
    const st = { pendente: 0, acaminho: 0, noLocal: 0, concluida: 0, problema: 0 }; tm.forEach((x) => { st[x.status] = (st[x.status] || 0) + 1; });
    return { porDia, linhas, tot, gasto, porTipo, placas, st, nTar: tm.length };
  }, [dias, desp, tar, mot, mes]);

  const cont = Math.min(width, 1240) - 32;
  const nCol = cont > 1000 ? 5 : cont > 700 ? 4 : cont > 480 ? 3 : 2;
  const kw = cont / nCol - 10;
  const bw = cont > 900 ? cont / 2 - 10 : cont - 10;
  const t = r.tot;
  const pAbertas = r.st.pendente + r.st.acaminho + r.st.noLocal;

  return (
    <Tela style={{ maxWidth: 1240 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
        <View>
          <Text style={{ color: C.txt, fontSize: 22, fontWeight: '700' }}>Totalizador</Text>
          <Text style={{ color: C.dim, fontSize: 12, letterSpacing: 0.5 }}>PERÍODO DE 01/{mes.slice(5)}/{mes.slice(0, 4)} A {new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate()}/{mes.slice(5)}/{mes.slice(0, 4)}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}><Chips opcoes={mesesOp().map((x) => ({ v: x, l: x.split('-').reverse().join('/') }))} valor={mes} onChange={setMes} /></ScrollView>
      </View>
      {sos.length > 0 && (
        <TouchableOpacity onPress={() => navigation.navigate('Mapa')} style={{ backgroundColor: C.bad, borderRadius: 10, padding: 12, margin: 5 }}>
          <Text style={{ color: '#fff', fontWeight: '800' }}>🚨 SOS ATIVO — {sos.map((x) => x.nome).join(', ')} · toque para ver no mapa</Text>
        </TouchableOpacity>)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
        <Kpi w={kw} cor={K.amarelo} titulo={'Efetivo\npresente hoje'} l1={t.presentes} u1="pessoas" l2={mot.length ? Math.round((t.presentes / mot.length) * 100) + '%' : '0%'} u2="da equipe" onPress={() => navigation.navigate('Mapa')} />
        <Kpi w={kw} cor={K.azul} titulo={'Efetivo\ntotal'} l1={mot.length} u1="motoristas" l2={Object.keys(r.placas).filter((p) => p !== '-').length} u2="veículos c/ gasto" onPress={() => navigation.navigate('Equipe')} />
        <Kpi w={kw} cor={K.rosa} titulo="Atrasos" l1={dur(t.atrasoMin)} u1="horas" l2={t.atrasoP.size} u2="pessoas" />
        <Kpi w={kw} cor={K.vermelho} titulo={'Falta\nem dias'} l1={t.faltas} u1="dias" l2={t.faltaP.size} u2="pessoas" />
        <Kpi w={kw} cor={K.verde} titulo={'Horas\ntrabalhadas'} l1={dur(t.trab)} u1="horas" l2={r.linhas.filter((l) => l.row[2]).length} u2="pessoas" />
        <Kpi w={kw} cor={K.lima} titulo={'Horas\nextras'} l1={dur(t.extra)} u1="horas" l2={t.extraP.size} u2="pessoas" />
        <Kpi w={kw} cor={K.laranja} titulo={'Alertas\nLei 13.103'} l1={t.alertas} u1="ocorrências" l2={t.alertaP.size} u2="pessoas" />
        <Kpi w={kw} cor={K.roxo} titulo="Tarefas" l1={pAbertas} u1="em aberto" l2={r.st.concluida} u2="concluídas" onPress={() => navigation.navigate('GTarefas')} />
        <Kpi w={kw} cor={K.turquesa} titulo="Despesas" l1={brl(r.gasto)} u1="" l2={Object.values(r.placas).reduce((s, x) => s + x.n, 0)} u2="lançamentos" onPress={() => navigation.navigate('GDespesas')} />
        <Kpi w={kw} cor={sos.length ? K.vermelho : '#3a3a40'} titulo="SOS" l1={sos.length} u1="ativos" l2={null} onPress={() => navigation.navigate('Mapa')} />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, marginTop: 8 }}>
        <Bloco w={cont - 10} titulo="Colaborador" direita={<Text style={{ color: C.dim, fontSize: 11 }}>toque para abrir a ficha</Text>}>
          <Tabela cols={[{ t: 'Matrícula', f: 0.8 }, { t: 'Colaborador', f: 2.4 }, { t: 'Dias', f: 0.6, r: 1 }, { t: 'Horas', f: 0.9, r: 1 }, { t: 'Extras', f: 0.9, r: 1 }, { t: 'Atrasos', f: 0.9, r: 1 }, { t: 'Faltas', f: 0.7, r: 1 }]}
            linhas={r.linhas.map((l) => l.row)} vazio="Nenhum motorista com conta ainda." onRow={(j) => navigation.navigate('Motorista', { uid: r.linhas[j].id })} />
        </Bloco>
        <Bloco w={bw} titulo="Despesas por tipo">
          <Tabela cols={[{ t: 'Tipo', f: 2 }, { t: 'Qtd.', r: 1 }, { t: 'Valor', f: 1.3, r: 1 }]} linhas={r.porTipo} />
        </Bloco>
        <Bloco w={bw} titulo="Veículo">
          <Tabela cols={[{ t: 'Placa', f: 1.3 }, { t: 'Lanç.', r: 1 }, { t: 'Litros', r: 1 }, { t: 'Valor', f: 1.3, r: 1 }]}
            linhas={Object.entries(r.placas).map(([p, x]) => [p, x.n, x.l ? x.l.toFixed(1).replace('.', ',') : '-', brl(x.v)])} />
        </Bloco>
        <Bloco w={cont - 10} titulo="Presença" direita={<Text style={{ color: C.dim, fontSize: 11 }}>MOTORISTAS COM ENTRADA POR DIA</Text>}>
          <View style={{ padding: 6 }}><Grafico dados={r.porDia} w={cont - 24} /></View>
        </Bloco>
      </View>
      <Txt dim size={11} style={{ marginTop: 6 }}>Atraso conta a partir de {TOL} min depois do horário de entrada do cadastro (padrão 08:00). Faltas contam dias úteis sem entrada desde a criação da conta.</Txt>
    </Tela>
  );
}
