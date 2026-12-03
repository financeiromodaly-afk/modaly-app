import React, { useEffect, useState } from 'react';
import { View, Alert, TouchableOpacity, Text } from 'react-native';
import { addDoc, collection, onSnapshot, query, orderBy, limit, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useSessao } from '../../sessao';
import { useMotoristas } from '../../hooks';
import { Tela, Titulo, Card, Txt, Botao, Campo, Chips, Badge, Foto, Vazio } from '../../components/ui';
import { VerAssinatura } from '../../Assinatura';
import { STATUS } from '../driver/Tarefas';
import { hora, dataBR } from '../../util';
import { C } from '../../theme';

export default function GTarefas() {
  const { user } = useSessao();
  const mot = useMotoristas();
  const [lista, setLista] = useState([]);
  const [f, setF] = useState({ motoristaId: 'todos', prioridade: 'normal' });
  const [filtro, setFiltro] = useState('abertas');
  const [env, setEnv] = useState(false);
  useEffect(() => onSnapshot(query(collection(db, 'tarefas'), orderBy('criadoEm', 'desc'), limit(200)), (s) => setLista(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {}), []);
  const nome = (id) => (id === 'todos' ? 'Todos' : mot.find((m) => m.id === id)?.nome || 'Motorista');
  const enviar = async () => {
    if (!f.titulo?.trim()) return Alert.alert('Escreva o que deve ser feito');
    setEnv(true);
    await addDoc(collection(db, 'tarefas'), { titulo: f.titulo.trim(), descricao: f.descricao || '', endereco: f.endereco || '', prazo: f.prazo || '', motoristaId: f.motoristaId, motoristaNome: nome(f.motoristaId), prioridade: f.prioridade, status: 'pendente', criadoPor: user.email, criadoEm: serverTimestamp() })
      .then(() => { setF({ motoristaId: f.motoristaId, prioridade: 'normal' }); Alert.alert('✅ Tarefa enviada', 'O motorista recebe o aviso no celular.'); })
      .catch((e) => Alert.alert('Erro', e.message));
    setEnv(false);
  };
  const vis = lista.filter((t) => (filtro === 'abertas' ? t.status !== 'concluida' : t.status === 'concluida'));
  return (
    <Tela>
      <Titulo sub="Envie serviços para executar agora ou no dia">Tarefas</Titulo>
      <Card>
        <Txt dim size={13} style={{ marginBottom: 6 }}>Para quem</Txt>
        <Chips opcoes={[{ v: 'todos', l: 'Todos' }, ...mot.map((m) => ({ v: m.id, l: (m.nome || m.email).split(' ')[0] }))]} valor={f.motoristaId} onChange={(v) => setF((o) => ({ ...o, motoristaId: v }))} />
        <Campo label="O que fazer" value={f.titulo || ''} onChangeText={(v) => setF((o) => ({ ...o, titulo: v }))} placeholder="Ex.: Entregar documentos no cliente X" />
        <Campo label="Detalhes" value={f.descricao || ''} multiline onChangeText={(v) => setF((o) => ({ ...o, descricao: v }))} />
        <Campo label="Endereço (abre no Maps/Waze)" value={f.endereco || ''} onChangeText={(v) => setF((o) => ({ ...o, endereco: v }))} />
        <Campo label="Prazo" value={f.prazo || ''} placeholder="Ex.: hoje até 15h" onChangeText={(v) => setF((o) => ({ ...o, prazo: v }))} />
        <Chips opcoes={[{ v: 'normal', l: 'Normal' }, { v: 'urgente', l: '🚨 Urgente — executar agora' }]} valor={f.prioridade} onChange={(v) => setF((o) => ({ ...o, prioridade: v }))} />
        <Botao title="Enviar tarefa" onPress={enviar} loading={env} />
      </Card>
      <Chips opcoes={[{ v: 'abertas', l: 'Em aberto' }, { v: 'feitas', l: 'Concluídas' }]} valor={filtro} onChange={setFiltro} />
      {!vis.length && <Vazio t="Nada aqui." />}
      {vis.map((t) => (
        <Card key={t.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Badge t={STATUS[t.status]?.[0] || t.status} cor={STATUS[t.status]?.[1]} />
            <TouchableOpacity onPress={() => Alert.alert('Apagar tarefa?', t.titulo, [{ text: 'Não' }, { text: 'Apagar', style: 'destructive', onPress: () => deleteDoc(doc(db, 'tarefas', t.id)) }])}><Text style={{ color: C.dim }}>Apagar</Text></TouchableOpacity>
          </View>
          <Txt b style={{ marginTop: 6 }}>{t.prioridade === 'urgente' ? '🚨 ' : ''}{t.titulo}</Txt>
          <Txt dim size={13}>{t.motoristaNome || nome(t.motoristaId)} · {dataBR(t.criadoEm)} {hora(t.criadoEm)}</Txt>
          {t.endereco ? <Txt size={13}>📍 {t.endereco}</Txt> : null}
          {t.executorNome && t.motoristaId === 'todos' ? <Txt size={13}>Feita por: {t.executorNome}</Txt> : null}
          {t.obs ? <Txt size={13} style={{ marginTop: 4 }}>Obs.: {t.obs}</Txt> : null}
          {t.fotoProva ? <View style={{ marginTop: 6 }}><Foto id={t.fotoProva} size={70} /></View> : null}
          <VerAssinatura d={t.assinatura} h={70} />
        </Card>))}
    </Tela>
  );
}
