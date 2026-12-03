import React, { useState } from 'react';
import { View, Image, Alert, KeyboardAvoidingView } from 'react-native';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';
import { Tela, Txt, Campo, Botao } from '../components/ui';
import { C } from '../theme';

const erros = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'Senha incorreta.',
  'auth/user-not-found': 'E-mail não cadastrado. Toque em "Primeiro acesso".', 'auth/email-already-in-use': 'Esse e-mail já tem conta. Use "Entrar".',
  'auth/weak-password': 'A senha precisa de pelo menos 6 caracteres.', 'auth/invalid-email': 'E-mail inválido.',
  'auth/network-request-failed': 'Sem internet. Tente de novo.',
};
export default function Login() {
  const [email, setEmail] = useState(''); const [senha, setSenha] = useState('');
  const [novo, setNovo] = useState(false); const [carr, setCarr] = useState(false);
  const ir = async () => {
    setCarr(true);
    try {
      const e = email.trim().toLowerCase();
      if (novo) await createUserWithEmailAndPassword(auth, e, senha); else await signInWithEmailAndPassword(auth, e, senha);
    } catch (err) { Alert.alert('Não foi possível entrar', erros[err.code] || err.message); }
    setCarr(false);
  };
  const esqueci = async () => {
    if (!email) return Alert.alert('Digite seu e-mail primeiro');
    await sendPasswordResetEmail(auth, email.trim()).then(() => Alert.alert('Pronto', 'Enviamos um link para criar uma nova senha no seu e-mail.')).catch((err) => Alert.alert('Erro', erros[err.code] || err.message));
  };
  return (
    <Tela style={{ paddingTop: 50 }}>
      <KeyboardAvoidingView behavior="padding">
        <View style={{ alignItems: 'center', marginBottom: 28 }}>
          <Image source={require('../../assets/icon.png')} style={{ width: 120, height: 120, borderRadius: 26 }} />
          <Txt b size={26} style={{ marginTop: 14, color: C.gold, letterSpacing: 6 }}>MODALY</Txt>
          <Txt dim>Ponto, trajeto e tarefas</Txt>
        </View>
        <Campo label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="seu@email.com" />
        <Campo label={novo ? 'Crie uma senha (mínimo 6 caracteres)' : 'Senha'} value={senha} onChangeText={setSenha} secureTextEntry placeholder="••••••" />
        <Botao title={novo ? 'Criar minha conta' : 'Entrar'} onPress={ir} loading={carr} />
        <Botao title={novo ? 'Já tenho conta — entrar' : 'Primeiro acesso? Criar conta'} tipo="dark" onPress={() => setNovo(!novo)} />
        {!novo && <Botao title="Esqueci a senha" tipo="dark" small onPress={esqueci} />}
        <Txt dim size={12} style={{ marginTop: 20, textAlign: 'center' }}>Use o mesmo e-mail que a gestão cadastrou para você.</Txt>
      </KeyboardAvoidingView>
    </Tela>
  );
}
