import React, { useEffect, useState } from 'react';
import { View, Alert, TouchableOpacity, Text, Linking } from 'react-native';
import { doc, onSnapshot, setDoc, serverTimestamp, collection, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../firebase';
import { useSessao } from '../../sessao';
import { Tela, Titulo, Card, Txt, Botao, Badge, Foto } from '../../components/ui';
import { CameraModal, conferirRosto } from '../../Camera';
import { ligarGPS, desligarGPS, posicaoAtual } from '../../locationTask';
import { BATIDAS, hoje, hora, salvarFoto, calcDia, dur, dataBR } from '../../util';
import { C } from '../../theme';

export default function Ponto({ navigation }) {
  const { user, perfil } = useSessao();
  const [dia, setDia] = useState({});
  const [hist, setHist] = useState([]);
  const [cam, setCam] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [agora, setAgora] = useState(new Date());
  const ref = doc(db, 'ponto', user.uid, 'dias', hoje());

  useEffect(() => onSnapshot(ref, (s) => setDia(s.data()?.batidas || {}), () => {}), [user.uid]);
  useEffect(() => onSnapshot(query(collection(db, 'ponto', user.uid, 'dias'), orderBy('data', 'desc'), limit(8)),
    (s) => setHist(s.docs.map((d) => d.data()).filter((d) => d.data !== hoje())), () => {}), [user.uid]);
  useEffect(() => { const t = setInterval(() => setAgora(new Date()), 15000); return () => clearInterval(t); }, []);

  const prox = BATIDAS.find((b) => !dia[b.k]);
  const calc = calcDia(dia);

  const registrar = async (uri) => {
    setCam(false); setSalvando(true);
    try {
      const rosto = await conferirRosto(uri);
      if (rosto.ok === false) { setSalvando(false); return Alert.alert('Selfie não aceita', rosto.msg, [{ text: 'Tirar de novo', onPress: () => setCam(true) }, { text: 'Cancelar' }]); }
      const [fotoId, pos] = await Promise.all([salvarFoto(uri, user.uid, 'selfie', 400), posicaoAtual().catch(() => null)]);
      const batida = { hora: serverTimestamp(), horaAparelho: new Date(), foto: fotoId, rosto: rosto.ok, pos };
      await setDoc(ref, { data: hoje(), uid: user.uid, nome: perfil?.nome || user.email, batidas: { [prox.k]: batida }, atualizadoEm: serverTimestamp() }, { merge: true });
      let aviso = '';
      if (prox.k === 'entrada' || prox.k === 'voltaAlmoco') {
        const sempre = await ligarGPS().catch((e) => { aviso = '\n\n' + e.message; return true; });
        if (!sempre) aviso = '\n\nPara o trajeto funcionar com a tela desligada, escolha "Permitir o tempo todo" na localização do Modaly.';
      } else await desligarGPS();
      Alert.alert('✅ ' + prox.label + ' registrada', 'Às ' + hora(new Date()) + aviso, aviso.includes('tempo todo') ? [{ text: 'Abrir configurações', onPress: () => Linking.openSettings() }, { text: 'OK' }] : undefined);
    } catch (e) { Alert.alert('Não foi possível registrar', 'Verifique a internet e tente de novo.\n' + (e.code || e.message)); }
    setSalvando(false);
  };

  return (
    <Tela>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Titulo sub={(perfil?.nome || user.email) + ' · ' + dataBR(agora)}>Ponto</Titulo>
        <TouchableOpacity onPress={() => navigation.navigate('SOS')} style={{ backgroundColor: C.bad, borderRadius: 30, width: 60, height: 60, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '900' }}>SOS</Text>
        </TouchableOpacity>
      </View>
      <Card style={{ alignItems: 'center', paddingVertical: 22 }}>
        <Txt b size={52} style={{ color: C.gold }}>{hora(agora)}</Txt>
        {prox ? (
          <Botao title={'📸  Bater ' + prox.label} onPress={() => setCam(true)} loading={salvando} style={{ alignSelf: 'stretch', marginTop: 12 }} />
        ) : <Badge t="Jornada de hoje encerrada" cor={C.ok} />}
        <Txt dim size={12} style={{ marginTop: 8 }}>A batida usa selfie e localização.</Txt>
      </Card>
      <Card>
        {BATIDAS.map((b) => (
          <View key={b.k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <Foto id={dia[b.k]?.foto} size={40} />
            <Txt style={{ flex: 1, marginLeft: 12 }}>{b.label}</Txt>
            <Txt b style={{ color: dia[b.k] ? C.gold : C.dim }}>{dia[b.k] ? hora(dia[b.k].hora || dia[b.k].horaAparelho) : '--:--'}</Txt>
          </View>
        ))}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
          <Txt dim>Trabalhado: <Txt b>{dur(calc.trab)}</Txt></Txt>
          <Txt dim>Extras: <Txt b>{dur(calc.extra)}</Txt></Txt>
        </View>
        {calc.alertas.filter((a) => a !== 'Sem saída').map((a) => <Txt key={a} size={13} style={{ color: C.warn, marginTop: 4 }}>⚠️ {a}</Txt>)}
      </Card>
      <Botao title="🔧  Checklist do veículo" tipo="dark" onPress={() => navigation.navigate('Checklist')} />
      {hist.length > 0 && <Txt b style={{ marginTop: 16, marginBottom: 8 }}>Últimos dias</Txt>}
      {hist.map((d) => { const c = calcDia(d.batidas); return (
        <Card key={d.data} style={{ paddingVertical: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt b>{d.data.split('-').reverse().join('/')}</Txt><Txt>{dur(c.trab)}</Txt>
          </View>
          <Txt dim size={13}>{BATIDAS.map((b) => hora(d.batidas?.[b.k]?.hora)).join('  ·  ')}</Txt>
        </Card>); })}
      <CameraModal visible={cam} titulo={prox?.label} onFoto={registrar} onFechar={() => setCam(false)} />
    </Tela>
  );
}
