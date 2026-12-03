import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, setDoc, getDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import { GESTORES_FIXOS } from './theme';
import { ekey } from './util';

const Ctx = createContext(null);
export const useSessao = () => useContext(Ctx);

export function SessaoProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [perfil, setPerfil] = useState(null);
  const [gestores, setGestores] = useState([]);

  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); if (!u) setPerfil(null); }), []);

  useEffect(() => {
    if (!user) return;
    const email = ekey(user.email);
    // Primeiro acesso: junta o cadastro que o gestor já fez (convite) ao perfil.
    (async () => {
      const ref = doc(db, 'usuarios', user.uid);
      const atual = await getDoc(ref).catch(() => null);
      const conv = await getDoc(doc(db, 'convites', email)).catch(() => null);
      const base = { email, uid: user.uid, atualizadoEm: serverTimestamp() };
      if (!atual?.exists()) Object.assign(base, { criadoEm: serverTimestamp(), ativo: true });
      if (conv?.exists()) Object.assign(base, conv.data(), { conviteAceito: true });
      await setDoc(ref, base, { merge: true }).catch(() => {});
      if (conv?.exists()) await deleteDoc(conv.ref).catch(() => {});
    })();
    const u1 = onSnapshot(doc(db, 'usuarios', user.uid), (s) => setPerfil(s.exists() ? { id: s.id, ...s.data() } : {}), () => setPerfil({}));
    const u2 = onSnapshot(doc(db, 'config', 'gestores'), (s) => setGestores(s.data()?.emails || []), () => {});
    return () => { u1(); u2(); };
  }, [user]);

  const email = ekey(user?.email);
  const ehGestor = !!user && (GESTORES_FIXOS.includes(email) || gestores.includes(email));
  // Mantém o papel gravado no perfil (usado pelas listas do gestor).
  useEffect(() => {
    if (user && perfil && perfil.papel !== (ehGestor ? 'gestor' : 'motorista'))
      setDoc(doc(db, 'usuarios', user.uid), { papel: ehGestor ? 'gestor' : 'motorista' }, { merge: true }).catch(() => {});
  }, [user, perfil?.papel, ehGestor]);

  return <Ctx.Provider value={{ user, perfil, ehGestor, gestores }}>{children}</Ctx.Provider>;
}
