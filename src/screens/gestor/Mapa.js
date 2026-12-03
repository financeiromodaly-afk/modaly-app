import React, { useEffect, useState } from 'react';
import { View, Linking, Vibration } from 'react-native';
import { collection, onSnapshot, query, where, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { useSessao } from '../../sessao';
import { Tela, Titulo, Card, Txt, Botao, Badge } from '../../components/ui';
import Mapa from '../../Mapa';
import { avisar } from '../../notifs';
import { hora, dataBR, lerMidia, toDate } from '../../util';
import { C, GESTORES_FIXOS } from '../../theme';
import { createAudioPlayer } from 'expo-audio';

export default function MapaGestor({ navigation }) {
  const { gestores } = useSessao();
  const [users, setUsers] = useState([]);
  const [sos, setSos] = useState([]);
  useEffect(() => onSnapshot(collection(db, 'usuarios'), (s) => setUsers(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {}), []);
  useEffect(() => { let first = true; return onSnapshot(query(collection(db, 'sos'), where('ativo', '==', true)), (s) => {
    if (!first) s.docChanges().forEach((c) => { if (c.type === 'added') { Vibration.vibrate([0, 800, 300, 800]); avisar('🚨 SOS — ' + c.doc.data().nome, 'Toque para ver a localização'); } });
    first = false; setSos(s.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, () => {}); }, []);
  const mot = users.filter((u) => !u.excluido && u.papel !== 'gestor' && !GESTORES_FIXOS.includes(u.email) && !gestores.includes(u.email));
  const com = mot.filter((u) => u.ultimaPos?.lat);
  const recente = (u) => { const t = toDate(u.ultimaPos?.ts); return t && Date.now() - t < 15 * 60000; };
  const marcas = [
    ...com.map((u) => ({ lat: u.ultimaPos.lat, lng: u.ultimaPos.lng, titulo: (u.nome || u.email).split(' ')[0] + ' ' + hora(u.ultimaPos.ts), cor: recente(u) ? C.ok : C.dim, fixo: true })),
    ...sos.filter((x) => x.pos).map((x) => ({ lat: (x.posAtualizada || x.pos).lat, lng: (x.posAtualizada || x.pos).lng, titulo: '🚨 SOS ' + x.nome, cor: C.bad, fixo: true })),
  ];
  const ouvir = async (id) => { const u = await lerMidia(id).catch(() => null); if (u) createAudioPlayer({ uri: u }).play(); };
  return (
    <Tela>
      <Titulo sub="Última posição de cada motorista (verde = últimos 15 min)">Localização</Titulo>
      {sos.map((x) => (
        <Card key={x.id} style={{ borderColor: C.bad, borderWidth: 2 }}>
          <Txt b size={17} style={{ color: C.bad }}>🚨 SOS — {x.nome}</Txt>
          <Txt dim>{dataBR(x.criadoEm)} {hora(x.criadoEm)} · {x.placa}</Txt>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {x.pos && <Botao small tipo="blue" title="Ver no mapa" onPress={() => Linking.openURL(`https://maps.google.com/?q=${(x.posAtualizada || x.pos).lat},${(x.posAtualizada || x.pos).lng}`)} />}
            {x.tel ? <Botao small tipo="dark" title={'📞 ' + x.tel} onPress={() => Linking.openURL('tel:' + x.tel)} /> : null}
            {x.audio ? <Botao small tipo="dark" title="▶️ Ouvir áudio" onPress={() => ouvir(x.audio)} /> : null}
            <Botao small tipo="dark" title="Encerrar alerta" onPress={() => updateDoc(doc(db, 'sos', x.id), { ativo: false, encerradoEm: serverTimestamp() })} />
          </View>
        </Card>))}
      <Mapa marcadores={marcas} altura={420} />
      <View style={{ marginTop: 10 }}>
        {mot.map((u) => (
          <Card key={u.id} onPress={() => navigation.navigate('Motorista', { uid: u.id })} style={{ paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}><Txt b>{u.nome || u.email}</Txt><Txt dim size={12}>{u.ultimaPos ? `${dataBR(u.ultimaPos.ts)} ${hora(u.ultimaPos.ts)}` : 'Sem localização (o GPS só liga na jornada)'}</Txt></View>
            {u.ultimaPos && <Badge t={recente(u) ? 'Ao vivo' : 'Parado/fora'} cor={recente(u) ? C.ok : C.dim} />}
          </Card>))}
      </View>
    </Tela>
  );
}
