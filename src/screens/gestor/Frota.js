import React, { useEffect, useState } from 'react';
import { View, Alert, Modal, TouchableOpacity, Text } from 'react-native';
import { collection, onSnapshot, addDoc, setDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { useMotoristas } from '../../hooks';
import { Tela, Titulo, Card, Txt, Botao, Campo, Chips, Badge, Vazio } from '../../components/ui';
import { C } from '../../theme';

const CAMPOS = [['placa', 'Placa'], ['modelo', 'Marca / modelo'], ['ano', 'Ano', 'number-pad'], ['cor', 'Cor'], ['renavam', 'RENAVAM', 'number-pad'], ['chassi', 'Chassi'],
  ['combustivel', 'Combustível'], ['kmAtual', 'Km atual', 'number-pad'], ['crlvVenc', 'Vencimento do CRLV (DD/MM/AAAA)'], ['seguroVenc', 'Vencimento do seguro (DD/MM/AAAA)'], ['seguradora', 'Seguradora / apólice'],
  ['revisaoKm', 'Próxima revisão (km)', 'number-pad'], ['revisaoData', 'Próxima revisão (data)'], ['obs', 'Observações']];
const venc = (s) => { const [d, m, a] = String(s || '').split('/').map(Number); if (!a) return null; return Math.ceil((new Date(a, m - 1, d) - new Date()) / 86400000); };

export default function Frota() {
  const mot = useMotoristas();
  const [lista, setLista] = useState([]);
  const [ed, setEd] = useState(null);
  useEffect(() => onSnapshot(collection(db, 'veiculos'), (s) => setLista(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.placa || '').localeCompare(b.placa || ''))), () => {}), []);
  const salvar = async () => {
    if (!ed.placa?.trim()) return Alert.alert('Informe a placa');
    const { id, ...dados } = ed; dados.placa = dados.placa.toUpperCase().trim(); dados.atualizadoEm = serverTimestamp();
    if (id) await setDoc(doc(db, 'veiculos', id), dados, { merge: true }); else await addDoc(collection(db, 'veiculos'), { ...dados, criadoEm: serverTimestamp() });
    // vincula o veículo ao motorista escolhido
    if (dados.motoristaId) await setDoc(doc(db, 'usuarios', dados.motoristaId), { placa: dados.placa, veiculoModelo: dados.modelo || '' }, { merge: true });
    setEd(null);
  };
  const alertas = (v) => {
    const a = [];
    [['CRLV', v.crlvVenc], ['Seguro', v.seguroVenc], ['Revisão', v.revisaoData]].forEach(([n, d]) => { const x = venc(d); if (x != null && x < 0) a.push([n + ' vencido', C.bad]); else if (x != null && x <= 30) a.push([`${n} vence em ${x} dias`, C.warn]); });
    if (v.revisaoKm && v.kmAtual && Number(v.revisaoKm) - Number(v.kmAtual) <= 1000) a.push(['Revisão próxima (km)', C.warn]);
    return a;
  };
  return (
    <Tela>
      <Titulo sub="Cadastro dos veículos e vencimentos">Veículos</Titulo>
      <Botao title="+ Cadastrar veículo" onPress={() => setEd({})} />
      {!lista.length && <Vazio t="Nenhum veículo cadastrado." />}
      {lista.map((v) => (
        <Card key={v.id} onPress={() => setEd(v)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt b size={17}>{v.placa}</Txt><Txt dim>{v.ano}</Txt></View>
          <Txt dim>{v.modelo}{v.motoristaId ? ' · ' + (mot.find((m) => m.id === v.motoristaId)?.nome || '') : ''}</Txt>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>{alertas(v).map(([t, c]) => <Badge key={t} t={t} cor={c} />)}</View>
        </Card>))}
      <Modal visible={!!ed} animationType="slide" onRequestClose={() => setEd(null)}>
        <Tela>
          <Titulo>{ed?.id ? 'Editar veículo' : 'Novo veículo'}</Titulo>
          {CAMPOS.map(([k, l, kb]) => <Campo key={k} label={l} value={ed?.[k] ? String(ed[k]) : ''} keyboardType={kb} autoCapitalize={k === 'placa' || k === 'chassi' ? 'characters' : 'sentences'} onChangeText={(x) => setEd((o) => ({ ...o, [k]: x }))} />)}
          <Txt dim size={13} style={{ marginBottom: 6 }}>Motorista responsável</Txt>
          <Chips opcoes={[{ v: '', l: 'Nenhum' }, ...mot.map((m) => ({ v: m.id, l: (m.nome || m.email).split(' ')[0] }))]} valor={ed?.motoristaId || ''} onChange={(x) => setEd((o) => ({ ...o, motoristaId: x }))} />
          <Botao title="Salvar" onPress={() => salvar().catch((e) => Alert.alert('Erro', e.message))} />
          {ed?.id ? <Botao title="Excluir veículo" tipo="bad" onPress={() => Alert.alert('Excluir veículo?', ed.placa, [{ text: 'Não' }, { text: 'Excluir', style: 'destructive', onPress: async () => { await deleteDoc(doc(db, 'veiculos', ed.id)); setEd(null); } }])} /> : null}
          <Botao title="Cancelar" tipo="dark" onPress={() => setEd(null)} />
        </Tela>
      </Modal>
    </Tela>
  );
}
