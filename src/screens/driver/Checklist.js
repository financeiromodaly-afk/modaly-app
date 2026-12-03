import React, { useState } from 'react';
import { View, Alert, TouchableOpacity, Text } from 'react-native';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { useSessao } from '../../sessao';
import { Tela, Titulo, Card, Txt, Botao, Campo, Foto } from '../../components/ui';
import { CameraModal } from '../../Camera';
import { salvarFoto, hoje, num } from '../../util';
import { C } from '../../theme';

export const ITENS = ['Pneus e estepe', 'Freios', 'Faróis e lanternas', 'Setas e pisca-alerta', 'Retrovisores', 'Para-brisa e limpadores', 'Óleo do motor', 'Água do radiador', 'Nível de combustível', 'Extintor', 'Triângulo, macaco e chave de roda', 'Cinto de segurança', 'Documentos no veículo (CRLV)', 'Limpeza interna', 'Lataria sem avarias novas'];
const FOTOS = ['Frente', 'Traseira', 'Lado esquerdo', 'Lado direito', 'Painel (km)'];

export default function Checklist({ navigation }) {
  const { user, perfil } = useSessao();
  const [it, setIt] = useState({});
  const [fotos, setFotos] = useState({});
  const [cam, setCam] = useState(null);
  const [km, setKm] = useState('');
  const [obs, setObs] = useState('');
  const [placa, setPlaca] = useState(perfil?.placa || '');
  const [salv, setSalv] = useState(false);
  const salvar = async () => {
    if (!placa) return Alert.alert('Informe a placa');
    if (ITENS.some((i) => !it[i])) return Alert.alert('Marque todos os itens como OK ou Problema');
    setSalv(true);
    try {
      const prob = ITENS.filter((i) => it[i] === 'nok');
      await addDoc(collection(db, 'checklists'), { uid: user.uid, nome: perfil?.nome || user.email, placa: placa.toUpperCase(), data: hoje(), km: num(km) || null, itens: it, problemas: prob, fotos, obs, criadoEm: serverTimestamp() });
      Alert.alert('✅ Checklist enviado', prob.length ? `${prob.length} item(ns) com problema foram avisados à gestão.` : 'Tudo OK.');
      navigation.goBack();
    } catch (e) { Alert.alert('Erro', e.message); }
    setSalv(false);
  };
  const Op = ({ i, v, l, cor }) => (
    <TouchableOpacity onPress={() => setIt((o) => ({ ...o, [i]: v }))} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: it[i] === v ? cor : C.line, backgroundColor: it[i] === v ? cor + '33' : 'transparent' }}>
      <Text style={{ color: it[i] === v ? cor : C.dim, fontWeight: '700' }}>{l}</Text>
    </TouchableOpacity>
  );
  return (
    <Tela>
      <Titulo sub="Faça antes de sair com o veículo">Checklist</Titulo>
      <Card>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Campo label="Placa" value={placa} onChangeText={setPlaca} autoCapitalize="characters" /></View>
          <View style={{ flex: 1 }}><Campo label="Km atual" value={km} onChangeText={setKm} keyboardType="number-pad" /></View>
        </View>
        <Botao small tipo="dark" title="Marcar tudo como OK" onPress={() => setIt(Object.fromEntries(ITENS.map((i) => [i, 'ok'])))} />
      </Card>
      <Card>
        {ITENS.map((i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <Txt style={{ flex: 1 }} size={14}>{i}</Txt>
            <View style={{ flexDirection: 'row', gap: 6 }}><Op i={i} v="ok" l="OK" cor={C.ok} /><Op i={i} v="nok" l="Problema" cor={C.bad} /></View>
          </View>
        ))}
      </Card>
      <Card>
        <Txt b style={{ marginBottom: 8 }}>Fotos do veículo</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {FOTOS.map((f) => (
            <TouchableOpacity key={f} onPress={() => setCam(f)} style={{ alignItems: 'center', width: 90 }}>
              {fotos[f] ? <Foto id={fotos[f]} size={80} /> : <View style={{ width: 80, height: 80, borderRadius: 8, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 26 }}>📷</Text></View>}
              <Txt dim size={11}>{f}</Txt>
            </TouchableOpacity>
          ))}
        </View>
      </Card>
      <Campo label="Observações / avarias" value={obs} onChangeText={setObs} multiline />
      <Botao title="Enviar checklist" onPress={salvar} loading={salv} />
      <CameraModal visible={!!cam} frente={false} titulo={cam} onFechar={() => setCam(null)}
        onFoto={async (uri) => { const k = cam; setCam(null); const id = await salvarFoto(uri, user.uid, 'checklist', 800); setFotos((o) => ({ ...o, [k]: id })); }} />
    </Tela>
  );
}
