import { getApps } from '@react-native-firebase/app';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

// Het systeem toont de melding zelf; de app hoeft op de achtergrond niets te doen,
// maar RNFB eist wel een handler.
if (getApps().length > 0) {
  setBackgroundMessageHandler(getMessaging(), async () => undefined);
}
