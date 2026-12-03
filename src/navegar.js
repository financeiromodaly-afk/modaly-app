import { Linking, Alert } from 'react-native';
export function abrirRota(endereco) {
  if (!endereco) return;
  const q = encodeURIComponent(endereco);
  Alert.alert('Abrir rota', endereco, [
    { text: 'Google Maps', onPress: () => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=driving`) },
    { text: 'Waze', onPress: () => Linking.openURL(`https://waze.com/ul?q=${q}&navigate=yes`) },
    { text: 'Cancelar', style: 'cancel' },
  ]);
}
