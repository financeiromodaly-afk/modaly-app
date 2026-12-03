import React, { useRef, useState } from 'react';
import { View, Text, Modal, TouchableOpacity, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { C } from './theme';
import { Botao } from './components/ui';

let detector = null;
try { detector = require('@react-native-ml-kit/face-detection').default; } catch (e) {}

// Confere no aparelho se há exatamente um rosto na foto.
export async function conferirRosto(uri) {
  if (!detector) return { ok: null };
  try {
    const f = await detector.detect(uri, { classificationMode: 'all', performanceMode: 'accurate' });
    if (!f.length) return { ok: false, msg: 'Nenhum rosto encontrado. Tire a selfie de frente, com boa luz.' };
    if (f.length > 1) return { ok: false, msg: 'Mais de um rosto na foto. Tire a selfie sozinho.' };
    const o = f[0];
    if (o.leftEyeOpenProbability != null && o.leftEyeOpenProbability < 0.3 && o.rightEyeOpenProbability < 0.3)
      return { ok: false, msg: 'Olhos fechados. Tire a foto de novo.' };
    return { ok: true };
  } catch (e) { return { ok: null }; }
}

// Câmera em tela cheia. frente=true para selfie. onFoto(uri) | onFechar()
export function CameraModal({ visible, frente = true, titulo, onFoto, onFechar, galeria }) {
  const [perm, pedir] = useCameraPermissions();
  const cam = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  const tirar = async () => {
    if (!cam.current) return;
    setOcupado(true);
    try { const p = await cam.current.takePictureAsync({ quality: 0.6, skipProcessing: false }); onFoto(p.uri); }
    finally { setOcupado(false); }
  };
  const daGaleria = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!r.canceled) onFoto(r.assets[0].uri);
  };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onFechar}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        {!perm ? <ActivityIndicator color={C.gold} style={{ marginTop: 80 }} /> : !perm.granted ? (
          <View style={{ padding: 24, marginTop: 80 }}>
            <Text style={{ color: '#fff', fontSize: 17, marginBottom: 16 }}>O Modaly precisa da câmera para a selfie do ponto e as fotos de comprovante.</Text>
            <Botao title="Permitir câmera" onPress={pedir} />
            <Botao title="Cancelar" tipo="dark" onPress={onFechar} />
          </View>
        ) : (
          <>
            <CameraView ref={cam} style={{ flex: 1 }} facing={frente ? 'front' : 'back'} />
            {frente && <View pointerEvents="none" style={{ position: 'absolute', top: '18%', alignSelf: 'center', width: 240, height: 320, borderRadius: 140, borderWidth: 3, borderColor: C.gold }} />}
            <Text style={{ position: 'absolute', top: 50, alignSelf: 'center', color: '#fff', fontSize: 18, fontWeight: '700' }}>{titulo}</Text>
            <View style={{ position: 'absolute', bottom: 40, width: '100%', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
              <TouchableOpacity onPress={onFechar}><Text style={{ color: '#fff', fontSize: 16 }}>Cancelar</Text></TouchableOpacity>
              <TouchableOpacity onPress={tirar} disabled={ocupado} style={{ width: 78, height: 78, borderRadius: 39, borderWidth: 5, borderColor: '#fff', backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
                {ocupado && <ActivityIndicator color="#000" />}
              </TouchableOpacity>
              {galeria ? <TouchableOpacity onPress={daGaleria}><Text style={{ color: '#fff', fontSize: 16 }}>Galeria</Text></TouchableOpacity> : <View style={{ width: 60 }} />}
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}
