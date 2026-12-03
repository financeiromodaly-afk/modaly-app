import React, { useRef, useState } from 'react';
import { View, PanResponder, Modal } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Txt, Botao } from './components/ui';
import { C } from './theme';

// Quadro de assinatura. Devolve os traços como caminho SVG (texto).
export function AssinaturaModal({ visible, onOk, onFechar }) {
  const [tracos, setTracos] = useState([]);
  const atual = useRef('');
  const [, forca] = useState(0);
  const pr = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => { const { locationX: x, locationY: y } = e.nativeEvent; atual.current = `M${x.toFixed(0)},${y.toFixed(0)}`; forca((n) => n + 1); },
    onPanResponderMove: (e) => { const { locationX: x, locationY: y } = e.nativeEvent; atual.current += ` L${x.toFixed(0)},${y.toFixed(0)}`; forca((n) => n + 1); },
    onPanResponderRelease: () => { const t = atual.current; atual.current = ''; setTracos((a) => [...a, t]); },
  })).current;
  const todos = [...tracos, atual.current].filter(Boolean);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onFechar}>
      <View style={{ flex: 1, backgroundColor: C.bg, padding: 16, paddingTop: 40 }}>
        <Txt b size={18}>Assinatura de quem recebeu</Txt>
        <View {...pr.panHandlers} style={{ height: 260, backgroundColor: '#fff', borderRadius: 12, marginVertical: 16 }}>
          <Svg width="100%" height="100%">{todos.map((d, i) => <Path key={i} d={d} stroke="#111" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}</Svg>
        </View>
        <Botao title="Confirmar assinatura" disabled={!tracos.length} onPress={() => { onOk(tracos.join(' ')); setTracos([]); }} />
        <Botao title="Limpar" tipo="dark" onPress={() => setTracos([])} />
        <Botao title="Cancelar" tipo="dark" onPress={onFechar} />
      </View>
    </Modal>
  );
}
export const VerAssinatura = ({ d, h = 90 }) => d ? (
  <View style={{ height: h, backgroundColor: '#fff', borderRadius: 8, marginTop: 6 }}>
    <Svg width="100%" height="100%" viewBox="0 0 360 260" preserveAspectRatio="xMidYMid meet"><Path d={d} stroke="#111" strokeWidth={3} fill="none" /></Svg>
  </View>) : null;
