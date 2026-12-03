import React, { useEffect, useState } from 'react';
import { View, Alert } from 'react-native';
import { collection, onSnapshot, query, orderBy, limit, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { useSessao } from '../../sessao';
import { Tela, Titulo, Card, Txt, Botao, Badge, Campo, Vazio, Chips, Foto } from '../../components/ui';
import { CameraModal } from '../../Camera';
import { AssinaturaModal, VerAssinatura } from '../../Assinatura';
import { abrirRota } from '../../navegar';
import { posicaoAtual } from '../../locationTask';
import { avisar } from '../../notifs';
import { salvarFoto, dataBR, hora, toDate } from '../../util';
import { C } from '../../theme';

export const STATUS = { pendente: ['Pendente', C.warn], acaminho: ['A caminho', C.blue], noLocal: ['No local', C.blue], concluida: ['Concluída', C.ok], problema: ['Problema', C.bad] };

export default function Tarefas() {
  const { user, perfil } = useSessao();
  const [lista, setLista] = useState([]);
  const [filtro, setFiltro] = useState('abertas');
  const [aberta, setAberta] = useState(null);
  const [obs, setObs] = useState('');
  const [prova, setProva] = useState({});
  const [cam, setCam] = useState(false);
  const [ass, setAss] = useState(false);
  const [vistos] = useState(() => new Set());

  useEffect(() => onSnapshot(query(collection(db, 'tarefas'), orderBy('criadoEm', 'desc'), limit(150)), (s) => {
    const meus = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((t) => t.motoristaId === user.uid || t.motoristaId === 'todos');
    // aviso enquanto o app está aberto
    if (vistos.size) meus.forEach((t) => { if (!vistos.has(t.id) && t.status === 'pendente') avisar(t.prioridade === 'urgente' ? '🚨 Tarefa URGENTE' : '📋 Nova tarefa', t.titulo); });
    meus.forEach((t) => vistos.add(t.id)); if (!meus.length) vistos.add('_');
    setLista(meus);
  }, () => {}), [user.uid]);

  const mudar = async (t, status, extra = {}) => {
    const pos = await posicaoAtual().catch(() => null);
    await updateDoc(doc(db, 'tarefas', t.id), { status, [`hist.${status}`]: serverTimestamp(), atualizadoEm: serverTimestamp(), executorId: user.uid, executorNome: perfil?.nome || user.email, ...(pos ? { [`pos.${status}`]: pos } : {}), ...extra })
      .catch((e) => Alert.alert('Erro', e.message));
  };
  const concluir = async (t, status) => {
    await mudar(t, status, { obs, ...(prova.foto ? { fotoProva: prova.foto } : {}), ...(prova.ass ? { assinatura: prova.ass } : {}), concluidaEm: serverTimestamp() });
    setAberta(null); setObs(''); setProva({});
  };

  const vis = lista.filter((t) => (filtro === 'abertas' ? !['concluida'].includes(t.status) : t.status === 'concluida'));
  return (
    <Tela>
      <Titulo sub="Entregas, corridas e serviços enviados pela gestão">Tarefas</Titulo>
      <Chips opcoes={[{ v: 'abertas', l: 'Em aberto' }, { v: 'feitas', l: 'Concluídas' }]} valor={filtro} onChange={setFiltro} />
      {!vis.length && <Vazio t="Nenhuma tarefa aqui." />}
      {vis.map((t) => (
        <Card key={t.id} style={t.prioridade === 'urgente' && t.status !== 'concluida' ? { borderColor: C.bad, borderWidth: 2 } : null}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Badge t={STATUS[t.status]?.[0] || t.status} cor={STATUS[t.status]?.[1]} />
            {t.prioridade === 'urgente' && <Badge t="URGENTE — executar agora" cor={C.bad} />}
          </View>
          <Txt b size={17}>{t.titulo}</Txt>
          {t.descricao ? <Txt dim style={{ marginTop: 4 }}>{t.descricao}</Txt> : null}
          {t.endereco ? <Txt style={{ marginTop: 6 }}>📍 {t.endereco}</Txt> : null}
          {t.prazo ? <Txt dim size={13}>Prazo: {t.prazo}</Txt> : null}
          <Txt dim size={12} style={{ marginTop: 4 }}>Enviada {dataBR(t.criadoEm)} {hora(t.criadoEm)}</Txt>
          {t.status === 'concluida' ? (<>
            {t.obs ? <Txt size={13} style={{ marginTop: 6 }}>Obs.: {t.obs}</Txt> : null}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>{t.fotoProva ? <Foto id={t.fotoProva} size={60} /> : null}</View>
            <VerAssinatura d={t.assinatura} h={60} />
          </>) : (<>
            {t.endereco ? <Botao small title="🗺️  Abrir rota (Maps / Waze)" tipo="blue" onPress={() => abrirRota(t.endereco)} /> : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {t.status === 'pendente' && <Botao small style={{ flex: 1 }} title="Estou a caminho" tipo="dark" onPress={() => mudar(t, 'acaminho')} />}
              {t.status === 'acaminho' && <Botao small style={{ flex: 1 }} title="Cheguei no local" tipo="dark" onPress={() => mudar(t, 'noLocal')} />}
              <Botao small style={{ flex: 1 }} title="Finalizar" onPress={() => setAberta(aberta === t.id ? null : t.id)} />
            </View>
            {aberta === t.id && (
              <View style={{ marginTop: 10 }}>
                <Campo label="Observação" value={obs} onChangeText={setObs} multiline placeholder="Quem recebeu, ocorrências..." />
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <Botao small style={{ flex: 1 }} tipo="dark" title={prova.foto ? '📷 Foto ✓' : '📷 Foto do comprovante'} onPress={() => setCam(true)} />
                  <Botao small style={{ flex: 1 }} tipo="dark" title={prova.ass ? '✍️ Assinado ✓' : '✍️ Assinatura'} onPress={() => setAss(true)} />
                </View>
                <Botao title="✅ Concluir tarefa" tipo="ok" onPress={() => concluir(t, 'concluida')} />
                <Botao small title="Tive um problema" tipo="bad" onPress={() => obs ? concluir(t, 'problema') : Alert.alert('Descreva o problema na observação')} />
              </View>
            )}
          </>)}
        </Card>
      ))}
      <CameraModal visible={cam} frente={false} galeria titulo="Comprovante" onFechar={() => setCam(false)}
        onFoto={async (uri) => { setCam(false); const id = await salvarFoto(uri, user.uid, 'prova', 800); setProva((p) => ({ ...p, foto: id })); }} />
      <AssinaturaModal visible={ass} onFechar={() => setAss(false)} onOk={(d) => { setAss(false); setProva((p) => ({ ...p, ass: d })); }} />
    </Tela>
  );
}
