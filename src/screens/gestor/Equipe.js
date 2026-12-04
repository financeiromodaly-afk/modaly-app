import React, { useEffect, useState } from 'react';
import { View, Alert, Linking, Modal, TouchableOpacity, Text, Platform } from 'react-native';
import { collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp, query, where } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../../firebase';
import { useSessao } from '../../sessao';
import { Tela, Titulo, Card, Txt, Botao, Campo, Badge, Foto, Vazio, Chips } from '../../components/ui';
import { BATIDAS, hoje, hora, ekey, toDate } from '../../util';
import { C, GESTORES_FIXOS, APK_URL } from '../../theme';

const okEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export function statusDia(b = {}) {
  if (b.saida) return ['Encerrou ' + hora(b.saida.hora), C.dim];
  if (b.saidaAlmoco && !b.voltaAlmoco) return ['Almoço desde ' + hora(b.saidaAlmoco.hora), C.warn];
  if (b.entrada) return ['Trabalhando desde ' + hora(b.entrada.hora), C.ok];
  return ['Não bateu entrada', C.bad];
}
const textoConvite = (nome, email) =>
  `Olá, ${nome || ''}!\n\nVocê foi cadastrado no app Modaly (ponto, trajeto e tarefas).\n\n1. No celular Android, abra este link e baixe o aplicativo:\n${APK_URL}\n2. Toque no arquivo baixado e permita "instalar apps desconhecidos" se o Android pedir.\n3. Abra o Modaly, toque em "Primeiro acesso? Criar conta" e use este e-mail: ${email}\n4. Crie sua senha. Seus dados já vão aparecer preenchidos.\n5. Na primeira batida, permita câmera, notificações e localização "o tempo todo".\n\nQualquer dúvida, fale com a gestão.\nModaly`;

export default function Equipe({ navigation }) {
  const { user, gestores } = useSessao();
  const [users, setUsers] = useState([]);
  const [dias, setDias] = useState({});
  const [convites, setConvites] = useState([]);
  const [aba, setAba] = useState('motoristas');
  const [novo, setNovo] = useState(null);
  const [gEmail, setGEmail] = useState('');

  // Vindo da página "Modaly — App de Ponto": abre o formulário já preenchido (a gestora confirma clicando).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof location === 'undefined') return;
    const q = new URLSearchParams(location.search);
    const g = q.get('gestor'), m = q.get('motorista');
    if (g) { setAba('gestores'); setGEmail(g); }
    if (m) { setAba('motoristas'); setNovo({ email: m, nome: q.get('nome') || '' }); }
    if (g || m) window.history.replaceState(null, '', location.pathname);
  }, []);

  useEffect(() => onSnapshot(collection(db, 'usuarios'), (s) => setUsers(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {}), []);
  useEffect(() => onSnapshot(collection(db, 'convites'), (s) => setConvites(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {}), []);
  const motoristas = users.filter((u) => u.papel !== 'gestor' && !GESTORES_FIXOS.includes(u.email) && !gestores.includes(u.email) && !u.excluido)
    .sort((a, b) => (a.nome || a.email || '').localeCompare(b.nome || b.email || ''));
  useEffect(() => {
    const subs = motoristas.map((m) => onSnapshot(doc(db, 'ponto', m.id, 'dias', hoje()), (s) => setDias((o) => ({ ...o, [m.id]: s.data()?.batidas || {} })), () => {}));
    return () => subs.forEach((u) => u());
  }, [motoristas.map((m) => m.id).join()]);

  const salvarNovo = async () => {
    const email = ekey(novo.email);
    if (!novo.nome?.trim()) return Alert.alert('Informe o nome');
    if (!okEmail(email)) return Alert.alert('E-mail inválido');
    if (users.some((u) => u.email === email)) return Alert.alert('Esse e-mail já tem conta no app');
    const { email: _, ...dados } = novo;
    await setDoc(doc(db, 'convites', email), { ...dados, nome: novo.nome.trim(), placa: (novo.placa || '').toUpperCase(), email, papel: 'motorista', convidadoPor: user.email, convidadoEm: serverTimestamp() });
    setNovo(null);
    Alert.alert('✅ Motorista cadastrado', `Agora envie o link de download para ${email}.`, [
      { text: 'Depois' },
      { text: 'Enviar e-mail', onPress: () => enviarEmail(novo.nome, email) },
    ]);
  };
  const enviarEmail = (nome, email) => Linking.openURL(`mailto:${email}?subject=${encodeURIComponent('Seu acesso ao app Modaly')}&body=${encodeURIComponent(textoConvite(nome, email))}`);
  const excluir = (m) => Alert.alert('Excluir motorista', `${m.nome || m.email} perde o acesso ao app. O histórico de ponto fica guardado.`, [
    { text: 'Cancelar' },
    { text: 'Excluir', style: 'destructive', onPress: () => updateDoc(doc(db, 'usuarios', m.id), { excluido: true, ativo: false, excluidoEm: serverTimestamp() }) },
  ]);
  const addGestor = async () => {
    const e = ekey(gEmail); if (!okEmail(e)) return Alert.alert('E-mail inválido');
    await setDoc(doc(db, 'config', 'gestores'), { emails: arrayUnion(e) }, { merge: true }); setGEmail('');
    Alert.alert('✅ Gestor liberado', `${e} entra no modo gestão ao criar a conta (ou ao reabrir o app).`);
  };
  const tirarGestor = (e) => Alert.alert('Remover gestor', e, [{ text: 'Cancelar' }, { text: 'Remover', style: 'destructive', onPress: () => setDoc(doc(db, 'config', 'gestores'), { emails: arrayRemove(e) }, { merge: true }) }]);

  return (
    <Tela>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Titulo sub={user.email}>Equipe</Titulo>
        <TouchableOpacity onPress={() => signOut(auth)}><Txt dim size={13}>Sair</Txt></TouchableOpacity>
      </View>
      <Chips opcoes={[{ v: 'motoristas', l: `Motoristas (${motoristas.length})` }, { v: 'gestores', l: 'Gestores' }]} valor={aba} onChange={setAba} />
      {aba === 'motoristas' ? (<>
        <Botao title="+ Cadastrar motorista" onPress={() => setNovo({})} />
        {convites.length > 0 && <Txt b style={{ marginTop: 12, marginBottom: 6 }}>Aguardando primeiro acesso</Txt>}
        {convites.map((c) => (
          <Card key={c.id} style={{ paddingVertical: 10 }}>
            <Txt b>{c.nome}</Txt><Txt dim size={13}>{c.id}</Txt>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Botao small style={{ flex: 1 }} tipo="dark" title="✉️ Reenviar link" onPress={() => enviarEmail(c.nome, c.id)} />
              <Botao small style={{ flex: 1 }} tipo="dark" title="Cancelar" onPress={() => deleteDoc(doc(db, 'convites', c.id))} />
            </View>
          </Card>
        ))}
        <Txt b style={{ marginTop: 12, marginBottom: 6 }}>Hoje</Txt>
        {!motoristas.length && <Vazio t="Nenhum motorista com conta ainda." />}
        {motoristas.map((m) => { const [st, cor] = statusDia(dias[m.id]); return (
          <Card key={m.id} onPress={() => navigation.navigate('Motorista', { uid: m.id })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Foto id={m.fotoRef} size={48} style={{ borderRadius: 24 }} />
              <View style={{ flex: 1 }}>
                <Txt b>{m.nome || m.email}</Txt>
                <Txt dim size={12}>{m.placa ? m.placa + ' · ' : ''}{m.ultimaPos?.ts ? 'GPS ' + hora(m.ultimaPos.ts) : 'sem GPS'}</Txt>
                <Badge t={st} cor={cor} />
              </View>
              <TouchableOpacity onPress={() => excluir(m)} style={{ padding: 8 }}><Text style={{ color: C.bad }}>Excluir</Text></TouchableOpacity>
            </View>
            <Txt dim size={12} style={{ marginTop: 6 }}>{BATIDAS.map((b) => b.label.split(' ')[0] + ' ' + hora(dias[m.id]?.[b.k]?.hora)).join(' · ')}</Txt>
          </Card>); })}
      </>) : (<>
        <Card>
          <Txt b style={{ marginBottom: 8 }}>Liberar novo gestor</Txt>
          <Campo value={gEmail} onChangeText={setGEmail} placeholder="email@exemplo.com" autoCapitalize="none" keyboardType="email-address" />
          <Botao title="Adicionar gestor" onPress={addGestor} />
        </Card>
        {GESTORES_FIXOS.map((e) => <Card key={e} style={{ paddingVertical: 10 }}><Txt>{e}</Txt><Txt dim size={12}>Gestor principal</Txt></Card>)}
        {gestores.filter((e) => !GESTORES_FIXOS.includes(e)).map((e) => (
          <Card key={e} style={{ paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }}>
            <Txt style={{ flex: 1 }}>{e}</Txt>
            <TouchableOpacity onPress={() => tirarGestor(e)}><Text style={{ color: C.bad }}>Remover</Text></TouchableOpacity>
          </Card>))}
      </>)}
      <Modal visible={!!novo} animationType="slide" onRequestClose={() => setNovo(null)}>
        <Tela>
          <Titulo sub="Ao salvar, envie o link de download para o e-mail">Novo motorista</Titulo>
          {[['nome', 'Nome completo'], ['email', 'E-mail', 'email-address'], ['cpf', 'CPF', 'number-pad'], ['tel', 'Celular', 'phone-pad'], ['cnh', 'Número da CNH', 'number-pad'], ['cnhCategoria', 'Categoria da CNH'], ['cnhVenc', 'Validade da CNH'], ['placa', 'Placa do veículo'], ['admissao', 'Data de admissão']].map(([k, l, kb]) => (
            <Campo key={k} label={l} value={novo?.[k] || ''} keyboardType={kb} autoCapitalize={k === 'email' ? 'none' : 'sentences'} onChangeText={(v) => setNovo((o) => ({ ...o, [k]: v }))} />))}
          <Botao title="Salvar e enviar link" onPress={() => salvarNovo().catch((e) => Alert.alert('Erro', e.message))} />
          <Botao title="Cancelar" tipo="dark" onPress={() => setNovo(null)} />
        </Tela>
      </Modal>
    </Tela>
  );
}
