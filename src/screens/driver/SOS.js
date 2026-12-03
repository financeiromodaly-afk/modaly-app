import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, Linking, Vibration } from 'react-native';
import { addDoc, collection, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAudioRecorder, RecordingPresets, AudioModule, setAudioModeAsync } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import { db } from '../../firebase';
import { useSessao } from '../../sessao';
import { Tela, Txt, Botao } from '../../components/ui';
import { posicaoAtual, ligarGPS } from '../../locationTask';
import { C } from '../../theme';

const GRAVAR_S = 30;
export default function SOS({ navigation }) {
  const { user, perfil } = useSessao();
  const rec = useAudioRecorder({ ...RecordingPresets.LOW_QUALITY, android: { ...RecordingPresets.LOW_QUALITY.android, bitRate: 24000, sampleRate: 16000 } });
  const [ativo, setAtivo] = useState(null);
  const [seg, setSeg] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);

  const disparar = async () => {
    Vibration.vibrate([0, 400, 200, 400]);
    try {
      const pos = await posicaoAtual().catch(() => null);
      const ref = await addDoc(collection(db, 'sos'), { uid: user.uid, nome: perfil?.nome || user.email, tel: perfil?.tel || '', placa: perfil?.placa || '', pos, ativo: true, criadoEm: serverTimestamp() });
      setAtivo(ref.id);
      ligarGPS().catch(() => {}); // posição contínua enquanto o alerta durar
      await addDoc(collection(db, 'chats', user.uid, 'msgs'), { de: user.uid, nome: perfil?.nome || user.email, texto: '🚨 SOS acionado! ' + (pos ? `https://maps.google.com/?q=${pos.lat},${pos.lng}` : 'Sem localização'), ts: serverTimestamp() });
      const p = await AudioModule.requestRecordingPermissionsAsync();
      if (p.granted) {
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await rec.prepareToRecordAsync(); rec.record();
        setSeg(0);
        timer.current = setInterval(() => setSeg((s) => { if (s + 1 >= GRAVAR_S) { clearInterval(timer.current); enviarAudio(ref.id); } return s + 1; }), 1000);
      }
    } catch (e) { Alert.alert('Erro ao enviar SOS', 'Ligue para a central. ' + e.message); }
  };
  const enviarAudio = async (id) => {
    try {
      await rec.stop();
      const b64 = await FileSystem.readAsStringAsync(rec.uri, { encoding: 'base64' });
      const m = await addDoc(collection(db, 'midias'), { uid: user.uid, tipo: 'sos-audio', mime: 'audio/mp4', data: b64, criadoEm: serverTimestamp() });
      await updateDoc(doc(db, 'sos', id), { audio: m.id, posAtualizada: await posicaoAtual().catch(() => null) });
    } catch (e) {}
  };
  const encerrar = async () => {
    clearInterval(timer.current);
    if (rec.isRecording) await enviarAudio(ativo);
    await updateDoc(doc(db, 'sos', ativo), { ativo: false, encerradoEm: serverTimestamp() }).catch(() => {});
    setAtivo(null); navigation.goBack();
  };
  return (
    <Tela style={{ alignItems: 'center' }}>
      {!ativo ? (<>
        <Txt dim style={{ textAlign: 'center', marginVertical: 20 }}>Segure o botão por 2 segundos. A central recebe na hora a sua localização e um áudio de {GRAVAR_S} segundos.</Txt>
        <TouchableOpacity onLongPress={disparar} delayLongPress={2000} style={{ width: 220, height: 220, borderRadius: 110, backgroundColor: C.bad, alignItems: 'center', justifyContent: 'center', borderWidth: 8, borderColor: '#ff8a8a' }}>
          <Text style={{ color: '#fff', fontSize: 48, fontWeight: '900' }}>SOS</Text>
          <Text style={{ color: '#fff' }}>segure 2s</Text>
        </TouchableOpacity>
        <Botao title="📞 Ligar 190 (Polícia)" tipo="dark" style={{ alignSelf: 'stretch', marginTop: 30 }} onPress={() => Linking.openURL('tel:190')} />
        <Botao title="📞 Ligar 193 (Bombeiros)" tipo="dark" style={{ alignSelf: 'stretch' }} onPress={() => Linking.openURL('tel:193')} />
      </>) : (<>
        <Text style={{ color: C.bad, fontSize: 28, fontWeight: '900', marginTop: 30 }}>🚨 SOS ENVIADO</Text>
        <Txt style={{ textAlign: 'center', marginVertical: 16 }}>A central recebeu sua localização.{'\n'}{seg < GRAVAR_S ? `Gravando áudio... ${GRAVAR_S - seg}s` : 'Áudio enviado.'}</Txt>
        <Botao title="Estou bem — encerrar alerta" tipo="dark" style={{ alignSelf: 'stretch' }} onPress={encerrar} />
      </>)}
    </Tela>
  );
}
