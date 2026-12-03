import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { useSessao } from './sessao';
import { GESTORES_FIXOS } from './theme';
export function useMotoristas() {
  const { gestores } = useSessao();
  const [u, setU] = useState([]);
  useEffect(() => onSnapshot(collection(db, 'usuarios'), (s) => setU(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {}), []);
  return u.filter((x) => !x.excluido && x.papel !== 'gestor' && !GESTORES_FIXOS.includes(x.email) && !gestores.includes(x.email))
    .sort((a, b) => (a.nome || a.email || '').localeCompare(b.nome || b.email || ''));
}
