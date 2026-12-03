import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { useMotoristas } from '../../hooks';
import { Tela, Titulo, Card, Txt, Badge, Foto } from '../../components/ui';
import { hora, dataBR, toDate } from '../../util';
import { C } from '../../theme';

export default function Conversas({ navigation }) {
  const mot = useMotoristas();
  const [chats, setChats] = useState({});
  useEffect(() => onSnapshot(collection(db, 'chats'), (s) => setChats(Object.fromEntries(s.docs.map((d) => [d.id, d.data()]))), () => {}), []);
  const ord = [...mot].sort((a, b) => (toDate(chats[b.id]?.ultimaEm) || 0) - (toDate(chats[a.id]?.ultimaEm) || 0));
  return (
    <Tela>
      <Titulo sub="Toque no motorista para conversar">Mensagens</Titulo>
      {ord.map((m) => { const c = chats[m.id]; return (
        <Card key={m.id} onPress={() => navigation.navigate('ChatGestor', { uid: m.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Foto id={m.fotoRef} size={44} style={{ borderRadius: 22 }} />
          <View style={{ flex: 1 }}>
            <Txt b>{m.nome || m.email}</Txt>
            <Txt dim size={13} numberOfLines={1}>{c?.ultima || 'Sem mensagens'}</Txt>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            {c?.ultimaEm ? <Txt dim size={11}>{dataBR(c.ultimaEm).slice(0, 5)} {hora(c.ultimaEm)}</Txt> : null}
            {c && c.lidoGestor === false ? <Badge t="nova" cor={C.gold} /> : null}
          </View>
        </Card>); })}
    </Tela>
  );
}
