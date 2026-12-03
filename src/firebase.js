import { initializeApp, getApps, getApp } from 'firebase/app';
import { Platform } from 'react-native';
import * as FA from 'firebase/auth';
const { initializeAuth, getAuth, onAuthStateChanged } = FA;
import { initializeFirestore, getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import cfg from './firebaseConfig';

const primeira = getApps().length === 0;
export const app = primeira ? initializeApp(cfg) : getApp();
export const auth = !primeira || Platform.OS === 'web' ? getAuth(app) : initializeAuth(app, { persistence: FA.getReactNativePersistence(AsyncStorage) });
// long polling é mais estável em redes móveis ruins
export const db = primeira ? initializeFirestore(app, Platform.OS === 'web' ? {} : { experimentalForceLongPolling: true }) : getFirestore(app);

// Espera o login restaurado (usado pela tarefa de GPS em segundo plano).
export function esperarUsuario(ms = 8000) {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  return new Promise((res) => {
    const t = setTimeout(() => { un(); res(null); }, ms);
    const un = onAuthStateChanged(auth, (u) => { if (u) { clearTimeout(t); un(); res(u); } });
  });
}
