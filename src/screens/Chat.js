import React, { useEffect, useRef, useState } from 'react';
import { View, FlatList, TextInput, TouchableOpacity, Text, KeyboardAvoidingView } from 'react-native';
import { addDoc, collection, onSnapshot, query, orderBy, limit, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useSessao } from '../sessao';
import { Tela, Titulo, Txt } from '../components/ui';
import { avisar } from '../notifs';
import { hora, dataBR } from '../util';
import { C } from '../theme';

// Motorista: conversa com a gestão. Gestor: abre com route.params.uid.
export default function Chat({ route }) {
  const { user, perfil, ehGestor } = useSessao();
  const alvo = route?.params?.uid || user.uid;
  const [msgs, setMsgs] = useState([]);
  const [txt, setTxt] = useState('');
  const pronto = useRef(false);
  useEffect(() => onSnapshot(query(collection(db, 'chats', alvo, 'msgs'), orderBy('ts', 'desc'), limit(100)), (s) => {
    if (pronto.current) s.docChanges().forEach((c) => { const m = c.doc.data(); if (c.type === 'added' && m.de !== user.uid && !c.doc.metadata.hasPendingWrites) avisar('💬 ' + (m.nome || ''), m.texto); });
    pronto.current = true;
    setMsgs(s.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, () => {}), [alvo]);
  useEffect(() => { setDoc(doc(db, 'chats', alvo), { [ehGestor ? 'lidoGestor' : 'lidoMotorista']: true }, { merge: true }).catch(() => {}); }, [alvo, msgs.length]);
  const enviar = async () => {
    const t = txt.trim(); if (!t) return; setTxt('');
    const nome = ehGestor ? 'Gestão — ' + (perfil?.nome || user.email) : perfil?.nome || user.email;
    await addDoc(collection(db, 'chats', alvo, 'msgs'), { de: user.uid, nome, texto: t, ts: serverTimestamp(), gestor: ehGestor });
    await setDoc(doc(db, 'chats', alvo), { uid: alvo, ultima: t, ultimaEm: serverTimestamp(), [ehGestor ? 'lidoGestor' : 'lidoMotorista']: true, [ehGestor ? 'lidoMotorista' : 'lidoGestor']: false, ...(ehGestor ? {} : { nome }) }, { merge: true });
  };
  return (
    <Tela scroll={false} style={{ paddingBottom: 6 }}>
      {!route?.params?.uid && <Titulo sub="Fale com a central">Chat</Titulo>}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }} keyboardVerticalOffset={route?.params?.uid ? 90 : 0}>
        <FlatList inverted data={msgs} keyExtractor={(m) => m.id} style={{ flex: 1 }}
          renderItem={({ item: m }) => { const meu = m.de === user.uid; return (
            <View style={{ alignSelf: meu ? 'flex-end' : 'flex-start', maxWidth: '82%', backgroundColor: meu ? C.gold : C.card2, borderRadius: 14, padding: 10, marginVertical: 4 }}>
              {!meu && <Text style={{ color: C.gold2, fontSize: 12, fontWeight: '700' }}>{m.nome}</Text>}
              <Text style={{ color: meu ? '#111' : C.txt, fontSize: 15 }}>{m.texto}</Text>
              <Text style={{ color: meu ? '#333' : C.dim, fontSize: 10, alignSelf: 'flex-end' }}>{dataBR(m.ts)} {hora(m.ts)}</Text>
            </View>); }} />
        <View style={{ flexDirection: 'row', gap: 8, paddingTop: 8 }}>
          <TextInput value={txt} onChangeText={setTxt} placeholder="Mensagem" placeholderTextColor={C.dim} multiline
            style={{ flex: 1, backgroundColor: C.card2, color: C.txt, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15 }} />
          <TouchableOpacity onPress={enviar} style={{ backgroundColor: C.gold, borderRadius: 24, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 20 }}>➤</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Tela>
  );
}
