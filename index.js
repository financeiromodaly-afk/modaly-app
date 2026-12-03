import { registerRootComponent } from 'expo';
// A tarefa de GPS em segundo plano precisa ser registrada antes do app abrir.
import './src/locationTask';
import App from './src/App';

registerRootComponent(App);
