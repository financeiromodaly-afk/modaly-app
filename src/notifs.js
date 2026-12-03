import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, getDocs, query, where, orderBy, limit, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import { toDate } from './util';

import { Platform } from 'react-native';
const WEB = Platform.OS === 'web';
if (!WEB) Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function prepararNotificacoes() {
  if (WEB) { try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} return; }
  await Notifications.setNotificationChannelAsync('avisos', {
    name: 'Tarefas e mensagens', importance: Notifications.AndroidImportance.MAX, vibrationPattern: [0, 300, 200, 300], lightColor: '#c4952b',
  }).catch(() => {});
  const p = await Notifications.getPermissionsAsync();
  if (p.status !== 'granted') await Notifications.requestPermissionsAsync().catch(() => {});
}
export const avisar = (title, body) => WEB ? (() => { try { if (window.Notification && Notification.permission === 'granted') new Notification(title, { body }); } catch (e) {} })() :
  Notifications.scheduleNotificationAsync({ content: { title, body, sound: true }, trigger: { channelId: 'avisos', seconds: 1 } }).catch(() =>
    Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null }).catch(() => {}));

// Usado pela tarefa de GPS: procura tarefas e mensagens criadas desde a última checagem.
export async function checarNovidades(uid) {
  const k = 'ultimaChecagem:' + uid;
  const desde = Number(await AsyncStorage.getItem(k)) || Date.now() - 5 * 60000;
  const agora = Date.now();
  // Só índices simples (sem precisar criar índice composto no Firebase).
  const tq = await getDocs(query(collection(db, 'tarefas'), where('criadoEm', '>', Timestamp.fromMillis(desde)), limit(20)));
  for (const d of tq.docs) {
    const t = d.data();
    if (t.motoristaId === uid || t.motoristaId === 'todos') await avisar(t.prioridade === 'urgente' ? '🚨 Tarefa URGENTE' : '📋 Nova tarefa', t.titulo || '');
  }
  const mq = await getDocs(query(collection(db, 'chats', uid, 'msgs'), orderBy('ts', 'desc'), limit(5)));
  for (const d of mq.docs) {
    const m = d.data(); const c = toDate(m.ts)?.getTime() || 0;
    if (c > desde && m.de !== uid) await avisar('💬 ' + (m.nome || 'Gestão'), m.texto || '');
  }
  await AsyncStorage.setItem(k, String(agora));
}
