import { Alert, Platform } from 'react-native';
// No navegador o Alert do React Native não aparece: usa as caixas do próprio navegador.
if (Platform.OS === 'web') {
  Alert.alert = (titulo, msg, botoes) => {
    const txt = [titulo, msg].filter(Boolean).join('\n\n');
    if (!botoes || botoes.length <= 1) { window.alert(txt); botoes?.[0]?.onPress?.(); return; }
    const acoes = botoes.filter((b) => b.style !== 'cancel' && !/^(cancelar|não|nao|depois|ok)$/i.test(b.text || ''));
    if (acoes.length === 1) {
      if (window.confirm(txt + '\n\n' + acoes[0].text + '?')) acoes[0].onPress?.();
      return;
    }
    const r = window.prompt(txt + '\n\n' + botoes.map((b, i) => `${i + 1} - ${b.text}`).join('\n') + '\n\nDigite o número:', '1');
    botoes[Number(r) - 1]?.onPress?.();
  };
}
