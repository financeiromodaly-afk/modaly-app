import React, { useEffect, useState } from 'react';
import { View, Alert } from 'react-native';
import { addDoc, collection, onSnapshot, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { useSessao } from '../../sessao';
import { Tela, Titulo, Card, Txt, Botao, Campo, Chips, Foto, Vazio } from '../../components/ui';
import { CameraModal } from '../../Camera';
import { salvarFoto, hoje, brl, num, toDate } from '../../util';
import { C } from '../../theme';

export const TIPOS = [
  { v: 'combustivel', l: '⛽ Combustível' }, { v: 'pedagio', l: '🛣️ Pedágio' }, { v: 'manutencao', l: '🔧 Manutenção' },
  { v: 'multa', l: '🚨 Multa' }, { v: 'estacionamento', l: '🅿️ Estacionamento' }, { v: 'ocorrencia', l: '⚠️ Ocorrência' }, { v: 'outro', l: 'Outro' },
];
const vazio = { tipo: 'combustivel', data: '', valor: '', litros: '', combustivel: 'Diesel', hodometro: '', local: '', placa: '', obs: '' };

export default function Despesas() {
  const { user, perfil } = useSessao();
  const [f, setF] = useState({ ...vazio, data: hoje().split('-').reverse().join('/'), placa: perfil?.placa || '' });
  const [foto, setFoto] = useState(null);
  const [cam, setCam] = useState(false);
  const [salv, setSalv] = useState(false);
  const [lista, setLista] = useState([]);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));

  useEffect(() => onSnapshot(query(collection(db, 'despesas'), where('uid', '==', user.uid)), (s) =>
    setLista(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (toDate(b.criadoEm) || 0) - (toDate(a.criadoEm) || 0)).slice(0, 30)), () => {}), [user.uid]);

  const comb = f.tipo === 'combustivel';
  const valor = num(f.valor), litros = num(f.litros);
  const salvar = async () => {
    if (!valor && f.tipo !== 'ocorrencia') return Alert.alert('Informe o valor');
    if (comb && !litros) return Alert.alert('Informe quantos litros');
    const [d, m, a] = f.data.split('/');
    if (!a || a.length !== 4) return Alert.alert('Data no formato DD/MM/AAAA');
    setSalv(true);
    try {
      await addDoc(collection(db, 'despesas'), {
        uid: user.uid, nome: perfil?.nome || user.email, tipo: f.tipo, data: `${a}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`,
        valor, ...(comb ? { litros, precoLitro: litros ? +(valor / litros).toFixed(3) : 0, combustivel: f.combustivel } : {}),
        hodometro: num(f.hodometro) || null, local: f.local, placa: f.placa.toUpperCase(), obs: f.obs, foto, criadoEm: serverTimestamp(),
      });
      setF({ ...vazio, data: f.data, placa: f.placa, tipo: f.tipo }); setFoto(null);
      Alert.alert('✅ Lançamento salvo');
    } catch (e) { Alert.alert('Erro ao salvar', e.message); }
    setSalv(false);
  };

  return (
    <Tela>
      <Titulo sub="Abastecimento, pedágio, multas, manutenção e ocorrências">Despesas</Titulo>
      <Card>
        <Chips opcoes={TIPOS} valor={f.tipo} onChange={set('tipo')} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Campo label="Data" value={f.data} onChangeText={set('data')} placeholder="DD/MM/AAAA" keyboardType="numbers-and-punctuation" /></View>
          <View style={{ flex: 1 }}><Campo label="Valor (R$)" value={f.valor} onChangeText={set('valor')} placeholder="0,00" keyboardType="decimal-pad" /></View>
        </View>
        {comb && (<>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Campo label="Litros" value={f.litros} onChangeText={set('litros')} placeholder="0,00" keyboardType="decimal-pad" /></View>
            <View style={{ flex: 1 }}><Campo label="Hodômetro (km)" value={f.hodometro} onChangeText={set('hodometro')} keyboardType="number-pad" /></View>
          </View>
          <Chips opcoes={['Diesel', 'Diesel S10', 'Gasolina', 'Etanol', 'GNV', 'Arla 32']} valor={f.combustivel} onChange={set('combustivel')} />
          {valor > 0 && litros > 0 && <Txt style={{ color: C.gold, marginBottom: 8 }}>Preço por litro: {brl(valor / litros)}</Txt>}
        </>)}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 2 }}><Campo label={comb ? 'Posto' : 'Local'} value={f.local} onChangeText={set('local')} /></View>
          <View style={{ flex: 1 }}><Campo label="Placa" value={f.placa} onChangeText={set('placa')} autoCapitalize="characters" /></View>
        </View>
        <Campo label="Observação" value={f.obs} onChangeText={set('obs')} multiline />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {foto ? <Foto id={foto} size={64} /> : null}
          <Botao style={{ flex: 1 }} tipo="dark" title={foto ? '📷 Trocar foto do recibo' : '📷 Foto do recibo'} onPress={() => setCam(true)} />
        </View>
        <Botao title="Salvar lançamento" onPress={salvar} loading={salv} />
      </Card>
      <Txt b style={{ marginVertical: 8 }}>Meus lançamentos</Txt>
      {!lista.length && <Vazio t="Nenhum lançamento ainda." />}
      {lista.map((x) => (
        <Card key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
          <Foto id={x.foto} size={46} />
          <View style={{ flex: 1 }}>
            <Txt b>{TIPOS.find((t) => t.v === x.tipo)?.l} · {brl(x.valor)}</Txt>
            <Txt dim size={13}>{x.data?.split('-').reverse().join('/')}{x.litros ? ` · ${x.litros} L · ${brl(x.precoLitro)}/L` : ''}{x.local ? ' · ' + x.local : ''}</Txt>
          </View>
        </Card>
      ))}
      <CameraModal visible={cam} frente={false} galeria titulo="Recibo" onFechar={() => setCam(false)}
        onFoto={async (uri) => { setCam(false); try { setFoto(await salvarFoto(uri, user.uid, 'recibo', 900)); } catch (e) { Alert.alert('Erro na foto', e.message); } }} />
    </Tela>
  );
}
