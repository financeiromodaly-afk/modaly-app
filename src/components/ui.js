import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ScrollView, ActivityIndicator, Image, Modal, Platform } from 'react-native';
// No computador o conteúdo fica centralizado, com largura confortável de ler.
const LARG = Platform.OS === 'web' ? { width: '100%', maxWidth: 980, alignSelf: 'center' } : null;
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '../theme';
import { lerMidia } from '../util';

export const Tela = ({ children, scroll = true, style }) => (
  <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
    {scroll ? (
      <ScrollView contentContainerStyle={[{ padding: 16, paddingBottom: 60 }, LARG, style]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    ) : (<View style={[{ flex: 1, padding: 16 }, LARG, style]}>{children}</View>)}
  </SafeAreaView>
);
export const Titulo = ({ children, sub }) => (
  <View style={{ marginBottom: 16 }}>
    {Platform.OS !== 'web' && <Image source={require('../../assets/logo.png')} style={{ width: 120, height: 15, marginBottom: 10 }} resizeMode="contain" />}
  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1, borderLeftWidth: 3, borderLeftColor: C.gold, paddingLeft: 10 }}>
      <Text style={s.h1}>{children}</Text>
      {sub ? <Text style={[s.dim, { fontSize: 13 }]}>{sub}</Text> : null}
    </View>
  </View>
  </View>
);
export const Card = ({ children, style, onPress }) => {
  const W = onPress ? TouchableOpacity : View;
  return <W onPress={onPress} style={[s.card, style]}>{children}</W>;
};
export const Txt = ({ children, dim, b, style, size }) => (
  <Text style={[{ color: dim ? C.dim : C.txt, fontWeight: b ? '700' : '400', fontSize: size || 15 }, style]}>{children}</Text>
);
export const Botao = ({ title, onPress, tipo = 'gold', disabled, loading, style, small }) => {
  const bg = { gold: C.gold, dark: C.card2, bad: C.bad, ok: C.ok, blue: C.blue }[tipo];
  return (
    <TouchableOpacity disabled={disabled || loading} onPress={onPress}
      style={[s.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : 1, paddingVertical: small ? 8 : 14 }, style]}>
      {loading ? <ActivityIndicator color={tipo === 'gold' ? '#000' : '#fff'} /> :
        <Text style={{ color: tipo === 'gold' ? '#111' : '#fff', fontWeight: '700', fontSize: small ? 12.5 : 14.5, letterSpacing: 0.6, textTransform: 'uppercase' }}>{title}</Text>}
    </TouchableOpacity>
  );
};
export const Campo = ({ label, ...p }) => (
  <View style={{ marginBottom: 10 }}>
    {label ? <Text style={[s.dim, { marginBottom: 4, fontSize: 13 }]}>{label}</Text> : null}
    <TextInput placeholderTextColor={C.dim} style={[s.input, p.multiline && { minHeight: 80, textAlignVertical: 'top' }]} {...p} />
  </View>
);
export const Chips = ({ opcoes, valor, onChange }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
    {opcoes.map((o) => {
      const v = o.v ?? o, l = o.l ?? o, on = v === valor;
      return (
        <TouchableOpacity key={v} onPress={() => onChange(v)} style={[s.chip, on && { backgroundColor: C.gold, borderColor: C.gold }]}>
          <Text style={{ color: on ? '#111' : C.txt, fontWeight: on ? '700' : '400' }}>{l}</Text>
        </TouchableOpacity>
      );
    })}
  </View>
);
export const Linha = ({ l, v }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
    <Txt dim>{l}</Txt><Txt b>{v}</Txt>
  </View>
);
export const Badge = ({ t, cor = C.gold }) => (
  <View style={{ backgroundColor: cor + '33', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
    <Text style={{ color: cor, fontSize: 12, fontWeight: '700' }}>{t}</Text>
  </View>
);
export const Vazio = ({ t }) => <Txt dim style={{ textAlign: 'center', marginVertical: 24 }}>{t}</Txt>;

export function Foto({ id, size = 64, style }) {
  const [uri, setUri] = useState(null);
  const [big, setBig] = useState(false);
  useEffect(() => { let on = true; lerMidia(id).then((u) => on && setUri(u)).catch(() => {}); return () => { on = false; }; }, [id]);
  if (!id) return <View style={[{ width: size, height: size, borderRadius: 8, backgroundColor: C.card2 }, style]} />;
  return (
    <>
      <TouchableOpacity onPress={() => uri && setBig(true)}>
        {uri ? <Image source={{ uri }} style={[{ width: size, height: size, borderRadius: 8 }, style]} /> :
          <View style={[{ width: size, height: size, borderRadius: 8, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }, style]}><ActivityIndicator color={C.gold} /></View>}
      </TouchableOpacity>
      <Modal visible={big} transparent onRequestClose={() => setBig(false)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: '#000d', justifyContent: 'center' }} onPress={() => setBig(false)}>
          <Image source={{ uri }} style={{ width: '100%', height: '80%' }} resizeMode="contain" />
        </TouchableOpacity>
      </Modal>
    </>
  );
}

export const s = StyleSheet.create({
  h1: { color: C.txt, fontSize: 22, fontWeight: '700', letterSpacing: 0.3 },
  dim: { color: C.dim },
  card: { backgroundColor: C.card, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.line },
  btn: { borderRadius: 10, borderWidth: 1, borderColor: '#ffffff14', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, marginVertical: 4 },
  input: { backgroundColor: C.card2, color: C.txt, borderRadius: 10, padding: 12, fontSize: 15, borderWidth: 1, borderColor: C.line },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
