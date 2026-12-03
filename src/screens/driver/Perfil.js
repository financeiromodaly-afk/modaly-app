import React, { useEffect, useState } from 'react';
import { View, Alert, Switch } from 'react-native';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../../firebase';
import { useSessao } from '../../sessao';
import { Tela, Titulo, Card, Txt, Botao, Campo, Foto } from '../../components/ui';
import { CameraModal, conferirRosto } from '../../Camera';
import { desligarGPS } from '../../locationTask';
import { salvarFoto } from '../../util';
import { C } from '../../theme';

export const CAMPOS = [
  ['Dados pessoais', [['nome', 'Nome completo'], ['cpf', 'CPF', 'number-pad'], ['rg', 'RG'], ['nascimento', 'Data de nascimento'], ['tel', 'Celular', 'phone-pad'], ['endereco', 'Endereço completo'], ['contatoEmergencia', 'Contato de emergência (nome e telefone)']]],
  ['Contrato', [['matricula', 'Matrícula'], ['horaEntrada', 'Horário de entrada (HH:MM)'], ['admissao', 'Data de admissão'], ['cargo', 'Cargo / função'], ['pis', 'PIS'], ['ctps', 'CTPS']]],
  ['CNH', [['cnh', 'Número da CNH', 'number-pad'], ['cnhCategoria', 'Categoria (C, D, E...)'], ['cnhVenc', 'Validade da CNH (DD/MM/AAAA)'], ['toxicoVenc', 'Validade do exame toxicológico'], ['moppVenc', 'Validade do curso MOPP (se tiver)']]],
  ['Veículo', [['placa', 'Placa'], ['veiculoModelo', 'Modelo'], ['crlvVenc', 'Vencimento do CRLV']]],
];

export default function Perfil({ navigation }) {
  const { user, perfil } = useSessao();
  const [f, setF] = useState({});
  const [cam, setCam] = useState(null);
  const [salv, setSalv] = useState(false);
  useEffect(() => { if (perfil) setF(perfil); }, [perfil?.atualizadoEm?.seconds]);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const salvar = async () => {
    setSalv(true);
    const dados = {}; CAMPOS.forEach(([, cs]) => cs.forEach(([k]) => { if (f[k] !== undefined) dados[k] = String(f[k]).trim(); }));
    if (dados.placa) dados.placa = dados.placa.toUpperCase();
    dados.cnhEAR = !!f.cnhEAR;
    await setDoc(doc(db, 'usuarios', user.uid), { ...dados, atualizadoEm: serverTimestamp() }, { merge: true })
      .then(() => Alert.alert('✅ Cadastro salvo')).catch((e) => Alert.alert('Erro', e.message));
    setSalv(false);
  };
  const foto = async (uri) => {
    const k = cam; setCam(null);
    if (k === 'fotoRef') { const r = await conferirRosto(uri); if (r.ok === false) return Alert.alert('Foto não aceita', r.msg); }
    const id = await salvarFoto(uri, user.uid, k, k === 'fotoRef' ? 480 : 1000);
    await setDoc(doc(db, 'usuarios', user.uid), { [k]: id }, { merge: true });
  };
  return (
    <Tela>
      <Titulo sub={user.email}>Meu cadastro</Titulo>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Foto id={perfil?.fotoRef} size={72} style={{ borderRadius: 36 }} />
        <View style={{ flex: 1 }}>
          <Txt b>Foto de referência do rosto</Txt>
          <Txt dim size={12}>A gestão compara as selfies do ponto com esta foto.</Txt>
          <Botao small tipo="dark" title={perfil?.fotoRef ? 'Trocar foto' : 'Tirar foto'} onPress={() => setCam('fotoRef')} />
        </View>
      </Card>
      {CAMPOS.map(([sec, cs]) => (
        <Card key={sec}>
          <Txt b style={{ color: C.gold, marginBottom: 8 }}>{sec}</Txt>
          {cs.map(([k, l, kb]) => <Campo key={k} label={l} value={f[k] ? String(f[k]) : ''} onChangeText={set(k)} keyboardType={kb} />)}
          {sec === 'CNH' && (<>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <Txt>CNH com EAR (exerce atividade remunerada)</Txt>
              <Switch value={!!f.cnhEAR} onValueChange={set('cnhEAR')} trackColor={{ true: C.gold }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Foto id={perfil?.cnhFoto} size={56} />
              <Botao small style={{ flex: 1 }} tipo="dark" title="📷 Foto da CNH" onPress={() => setCam('cnhFoto')} />
            </View>
          </>)}
          {sec === 'Veículo' && (
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Foto id={perfil?.crlvFoto} size={56} />
              <Botao small style={{ flex: 1 }} tipo="dark" title="📷 Foto do CRLV" onPress={() => setCam('crlvFoto')} />
            </View>)}
        </Card>
      ))}
      <Botao title="Salvar cadastro" onPress={salvar} loading={salv} />
      <Botao title="🔧 Checklist do veículo" tipo="dark" onPress={() => navigation.navigate('Checklist')} />
      <Botao title="Sair da conta" tipo="dark" onPress={() => Alert.alert('Sair', 'O registro do trajeto será desligado.', [{ text: 'Cancelar' }, { text: 'Sair', onPress: async () => { await desligarGPS(); signOut(auth); } }])} />
      <CameraModal visible={!!cam} frente={cam === 'fotoRef'} galeria={cam !== 'fotoRef'} titulo={cam === 'fotoRef' ? 'Seu rosto' : 'Documento'} onFechar={() => setCam(null)} onFoto={(u) => foto(u).catch((e) => Alert.alert('Erro', e.message))} />
    </Tela>
  );
}
