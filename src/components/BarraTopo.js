import React from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView } from 'react-native';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { C } from '../theme';

// Barra superior no computador (estilo painel): logo, abas e usuário.
export default function BarraTopo({ state, descriptors, navigation }) {
  const email = auth.currentUser?.email || '';
  return (
    <View style={{ backgroundColor: '#111113', borderBottomWidth: 2, borderBottomColor: C.gold, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', height: 64 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 26 }}>
        <Image source={require('../../assets/icon.png')} style={{ width: 38, height: 38, borderRadius: 8 }} />
        <View style={{ marginLeft: 10 }}>
          <Text style={{ color: C.gold, fontSize: 19, fontWeight: '800', letterSpacing: 5 }}>MODALY</Text>
          <Text style={{ color: C.dim, fontSize: 9.5, letterSpacing: 2 }}>GESTÃO DE FROTA E PONTO</Text>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }} style={{ flex: 1 }}>
        {state.routes.map((r, i) => {
          const o = descriptors[r.key].options; const on = state.index === i;
          return (
            <TouchableOpacity key={r.key} onPress={() => navigation.navigate(r.name)} style={{ paddingHorizontal: 14, height: 62, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: on ? C.gold : 'transparent' }}>
              <Text style={{ color: on ? C.gold2 : C.silver, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>{(o.title || r.name).toUpperCase()}</Text>
            </TouchableOpacity>);
        })}
      </ScrollView>
      <View style={{ alignItems: 'flex-end', marginLeft: 12 }}>
        <Text style={{ color: C.silver, fontSize: 12 }}>{email}</Text>
        <TouchableOpacity onPress={() => signOut(auth)}><Text style={{ color: C.gold, fontSize: 12, fontWeight: '700' }}>Sair</Text></TouchableOpacity>
      </View>
    </View>
  );
}
