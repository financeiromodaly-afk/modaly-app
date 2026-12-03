import { registerRootComponent } from 'expo';
// A tarefa de GPS em segundo plano precisa ser registrada antes do app abrir.
import { Platform } from 'react-native';
import './src/webAlert';
if (Platform.OS !== 'web') require('./src/locationTask');
import App from './src/App';

registerRootComponent(App);
