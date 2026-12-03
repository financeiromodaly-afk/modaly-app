import { Platform } from 'react-native';
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { addDoc, collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, esperarUsuario } from './firebase';
import { checarNovidades } from './notifs';

export const TAREFA_GPS = 'modaly-gps-jornada';

if (Platform.OS !== 'web') TaskManager.defineTask(TAREFA_GPS, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const u = await esperarUsuario();
  if (!u) return;
  for (const l of data.locations) {
    const p = { lat: l.coords.latitude, lng: l.coords.longitude, vel: l.coords.speed ?? null, prec: l.coords.accuracy ?? null, ts: new Date(l.timestamp) };
    await addDoc(collection(db, 'localizacoes', u.uid, 'pontos'), p).catch(() => {});
    await setDoc(doc(db, 'usuarios', u.uid), { ultimaPos: { ...p, ts: serverTimestamp() } }, { merge: true }).catch(() => {});
  }
  // Aproveita o serviço de GPS para avisar tarefas e mensagens novas com o app fechado.
  await checarNovidades(u.uid).catch(() => {});
});

export async function ligarGPS() {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') throw new Error('Permita a localização para registrar o trajeto.');
  const bg = await Location.requestBackgroundPermissionsAsync().catch(() => ({ status: 'denied' }));
  if (await Location.hasStartedLocationUpdatesAsync(TAREFA_GPS).catch(() => false)) return bg.status === 'granted';
  await Location.startLocationUpdatesAsync(TAREFA_GPS, {
    accuracy: Location.Accuracy.High, timeInterval: 60000, distanceInterval: 50,
    pausesUpdatesAutomatically: false,
    foregroundService: { notificationTitle: 'Modaly — jornada em andamento', notificationBody: 'Registrando o trajeto até a saída.', notificationColor: '#c4952b' },
  });
  return bg.status === 'granted';
}
export async function desligarGPS() {
  if (await Location.hasStartedLocationUpdatesAsync(TAREFA_GPS).catch(() => false))
    await Location.stopLocationUpdatesAsync(TAREFA_GPS).catch(() => {});
}
export async function posicaoAtual() {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return null;
  const l = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(() => Location.getLastKnownPositionAsync());
  return l ? { lat: l.coords.latitude, lng: l.coords.longitude, prec: l.coords.accuracy ?? null } : null;
}
