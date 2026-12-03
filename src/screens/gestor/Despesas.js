import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useMotoristas } from '../../hooks';
import { Tela, Titulo, Card, Txt, Chips, Linha, Foto, Vazio } from '../../components/ui';
import { TIPOS } from '../driver/Despesas';
import { brl, hoje, pad } from '../../util';
import { C } from '../../theme';

const meses = () => [...Array(6)].map((_, i) => { const d = new Date(); const x = new Date(d.getFullYear(), d.getMonth() - i, 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}`; });
export default function GDespesas() {
  const mot = useMotoristas();
  const [mes, setMes] = useState(hoje().slice(0, 7));
  const [quem, setQuem] = useState('todos');
  const [lista, setLista] = useState([]);
  useEffect(() => onSnapshot(query(collection(db, 'despesas'), where('data', '>=', mes + '-01'), where('data', '<=', mes + '-31')),
    (s) => setLista(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.data.localeCompare(a.data))), () => {}), [mes]);
  const vis = lista.filter((x) => quem === 'todos' || x.uid === quem);
  const r = useMemo(() => {
    const porTipo = {}; let litros = 0, comb = 0;
    vis.forEach((x) => { porTipo[x.tipo] = (porTipo[x.tipo] || 0) + (x.valor || 0); if (x.tipo === 'combustivel') { litros += x.litros || 0; comb += x.valor || 0; } });
    // km/l por motorista a partir do hodômetro
    const kml = {};
    Object.values(vis.filter((x) => x.tipo === 'combustivel' && x.hodometro).reduce((g, x) => ((g[x.uid] = g[x.uid] || []).push(x), g), {})).forEach((arr) => {
      arr.sort((a, b) => a.hodometro - b.hodometro);
      if (arr.length > 1) { const km = arr[arr.length - 1].hodometro - arr[0].hodometro; const l = arr.slice(1).reduce((t, x) => t + (x.litros || 0), 0); if (l) kml[arr[0].uid] = km / l; }
    });
    return { total: vis.reduce((t, x) => t + (x.valor || 0), 0), porTipo, litros, comb, kml };
  }, [vis]);
  return (
    <Tela>
      <Titulo sub="Combustível, pedágio, multas, manutenção e ocorrências">Despesas</Titulo>
      <Chips opcoes={meses().map((m) => ({ v: m, l: m.split('-').reverse().join('/') }))} valor={mes} onChange={setMes} />
      <Chips opcoes={[{ v: 'todos', l: 'Todos' }, ...mot.map((m) => ({ v: m.id, l: (m.nome || m.email).split(' ')[0] }))]} valor={quem} onChange={setQuem} />
      <Card>
        <Txt b size={22} style={{ color: C.gold }}>{brl(r.total)}</Txt>
        {TIPOS.filter((t) => r.porTipo[t.v]).map((t) => <Linha key={t.v} l={t.l} v={brl(r.porTipo[t.v])} />)}
        {r.litros > 0 && <><Linha l="Litros abastecidos" v={r.litros.toFixed(1).replace('.', ',') + ' L'} /><Linha l="Preço médio" v={brl(r.comb / r.litros) + '/L'} /></>}
        {Object.entries(r.kml).map(([uid, v]) => <Linha key={uid} l={'Consumo ' + ((mot.find((m) => m.id === uid)?.nome || '').split(' ')[0])} v={v.toFixed(1).replace('.', ',') + ' km/L'} />)}
      </Card>
      {!vis.length && <Vazio t="Nenhum lançamento no mês." />}
      {vis.map((x) => (
        <Card key={x.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10 }}>
          <Foto id={x.foto} size={56} />
          <View style={{ flex: 1 }}>
            <Txt b>{TIPOS.find((t) => t.v === x.tipo)?.l} · {brl(x.valor)}</Txt>
            <Txt dim size={12}>{x.nome} · {x.data.split('-').reverse().join('/')} · {x.placa}</Txt>
            {x.litros ? <Txt dim size={12}>{x.litros} L · {brl(x.precoLitro)}/L · {x.combustivel}{x.hodometro ? ' · ' + x.hodometro + ' km' : ''}</Txt> : null}
            {x.local || x.obs ? <Txt dim size={12}>{[x.local, x.obs].filter(Boolean).join(' · ')}</Txt> : null}
          </View>
        </Card>))}
    </Tela>
  );
}
