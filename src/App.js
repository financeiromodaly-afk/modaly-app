import React, { useEffect } from 'react';
import { View, ActivityIndicator, Text, Platform } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { signOut } from 'firebase/auth';
import { auth } from './firebase';
import { SessaoProvider, useSessao } from './sessao';
import { C } from './theme';
import { prepararNotificacoes } from './notifs';
import Login from './screens/Login';
import Ponto from './screens/driver/Ponto';
import Tarefas from './screens/driver/Tarefas';
import Despesas from './screens/driver/Despesas';
import Chat from './screens/Chat';
import Perfil from './screens/driver/Perfil';
import Checklist from './screens/driver/Checklist';
import SOS from './screens/driver/SOS';
import Equipe from './screens/gestor/Equipe';
import Motorista from './screens/gestor/Motorista';
import GTarefas from './screens/gestor/Tarefas';
import GDespesas from './screens/gestor/Despesas';
import Conversas from './screens/gestor/Conversas';
import Frota from './screens/gestor/Frota';
import Mapa from './screens/gestor/Mapa';
import Painel from './screens/gestor/Painel';
import BarraTopo from './components/BarraTopo';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const tema = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.card, primary: C.gold, text: C.txt, border: C.line } };
const ic = (e) => ({ color, focused }) => <Text style={{ fontSize: focused ? 22 : 19, opacity: focused ? 1 : 0.7 }}>{e}</Text>;
const tabOpts = { headerShown: false, tabBarActiveTintColor: C.gold, tabBarInactiveTintColor: C.dim, tabBarStyle: { backgroundColor: '#111113', borderTopColor: C.gold, borderTopWidth: 1.5, height: 64, paddingBottom: 8 }, tabBarLabelStyle: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.3 } };
const stackOpts = { headerStyle: { backgroundColor: C.card }, headerTintColor: C.txt, contentStyle: { backgroundColor: C.bg } };

function AbasMotorista() {
  return (
    <Tab.Navigator screenOptions={tabOpts}>
      <Tab.Screen name="Ponto" component={Ponto} options={{ tabBarIcon: ic('⏱️') }} />
      <Tab.Screen name="Tarefas" component={Tarefas} options={{ tabBarIcon: ic('📋') }} />
      <Tab.Screen name="Despesas" component={Despesas} options={{ tabBarIcon: ic('⛽') }} />
      <Tab.Screen name="Chat" component={Chat} options={{ tabBarIcon: ic('💬') }} />
      <Tab.Screen name="Perfil" component={Perfil} options={{ tabBarIcon: ic('👤') }} />
    </Tab.Navigator>
  );
}
function AbasGestor() {
  const q = Platform.OS === 'web' && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  const inicial = q && (q.get('gestor') || q.get('motorista')) ? 'Equipe' : 'Painel';
  return (
    <Tab.Navigator initialRouteName={inicial} screenOptions={Platform.OS === 'web' ? { ...tabOpts, tabBarPosition: 'top' } : tabOpts} {...(Platform.OS === 'web' ? { tabBar: (p) => <BarraTopo {...p} /> } : {})}>
      <Tab.Screen name="Painel" component={Painel} options={{ tabBarIcon: ic('📊'), title: 'Monitor' }} />
      <Tab.Screen name="Equipe" component={Equipe} options={{ tabBarIcon: ic('👥') }} />
      <Tab.Screen name="Mapa" component={Mapa} options={{ tabBarIcon: ic('📍'), title: 'Localização' }} />
      <Tab.Screen name="GTarefas" component={GTarefas} options={{ tabBarIcon: ic('📋'), title: 'Tarefas' }} />
      <Tab.Screen name="GDespesas" component={GDespesas} options={{ tabBarIcon: ic('⛽'), title: 'Despesas' }} />
      <Tab.Screen name="Conversas" component={Conversas} options={{ tabBarIcon: ic('💬') }} />
      <Tab.Screen name="Frota" component={Frota} options={{ tabBarIcon: ic('🚚'), title: 'Veículos' }} />
    </Tab.Navigator>
  );
}

function Raiz() {
  const { user, perfil, ehGestor } = useSessao();
  useEffect(() => { if (user) prepararNotificacoes(); }, [user]);
  if (user === undefined || (user && perfil === null))
    return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}><ActivityIndicator size="large" color={C.gold} /></View>;
  if (user && !ehGestor && perfil?.excluido)
    return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 30 }}><Text style={{ color: C.txt, fontSize: 18, textAlign: 'center' }}>Seu acesso ao Modaly foi desativado.{'\n\n'}Fale com a gestão.</Text><Text onPress={() => signOut(auth)} style={{ color: C.gold, textAlign: 'center', marginTop: 20 }}>Sair</Text></View>;
  return (
    <Stack.Navigator screenOptions={stackOpts}>
      {!user ? <Stack.Screen name="Login" component={Login} options={{ headerShown: false }} /> : ehGestor ? (
        <>
          <Stack.Screen name="Gestor" component={AbasGestor} options={{ headerShown: false }} />
          <Stack.Screen name="Motorista" component={Motorista} options={{ title: 'Motorista' }} />
          <Stack.Screen name="ChatGestor" component={Chat} options={{ title: 'Conversa' }} />
        </>
      ) : (
        <>
          <Stack.Screen name="Motorista" component={AbasMotorista} options={{ headerShown: false }} />
          <Stack.Screen name="Checklist" component={Checklist} options={{ title: 'Checklist do veículo' }} />
          <Stack.Screen name="SOS" component={SOS} options={{ title: 'SOS', headerStyle: { backgroundColor: C.bad } }} />
        </>
      )}
    </Stack.Navigator>
  );
}

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.title = 'Modaly — Gestão';
  // Impede o tradutor automático do Chrome de trocar palavras (ex.: "motorista" virava "médico").
  document.documentElement.lang = 'pt-BR';
  document.documentElement.setAttribute('translate', 'no');
  document.documentElement.classList.add('notranslate');
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SessaoProvider>
        <NavigationContainer theme={tema}>
          <StatusBar style="light" />
          <Raiz />
        </NavigationContainer>
      </SessaoProvider>
    </SafeAreaProvider>
  );
}
