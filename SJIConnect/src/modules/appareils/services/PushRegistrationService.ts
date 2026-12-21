import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { KeyValueStore } from '@/core/storage/KeyValueStore';
import { AppareilRepository, appareilRepository } from '../repositories/AppareilRepository';

const TOKEN_KEY = 'sji:push:token';
export const ANDROID_CHANNEL_ID = 'resultats';
let tokenSubscription: { remove: () => void } | null = null;

/**
 * Enregistrement du jeton FCM de l'appareil et association à l'utilisateur connecté.
 * FCM natif : Android uniquement dans cette version (iOS envisagé ultérieurement, cf. cahier).
 */
export class PushRegistrationService {
  constructor(private readonly repo: AppareilRepository = appareilRepository) {}

  async register(): Promise<'ENREGISTRE' | 'NON_SUPPORTE' | 'PERMISSION_REFUSEE'> {
    if (Platform.OS !== 'android' || Device.osName !== 'Android' || !Device.isDevice) return 'NON_SUPPORTE';

    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Résultats et notifications',
      // eslint-disable-next-line import/namespace -- enum exporté par expo-notifications (types + runtime vérifiés)
      importance: Notifications.AndroidImportance.HIGH,
    });
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return 'PERMISSION_REFUSEE';

    const device = await Notifications.getDevicePushTokenAsync();
    const token = String(device.data);
    await this.repo.enregistrer(token, 'ANDROID');
    await KeyValueStore.set(TOKEN_KEY, token);

    // Renouvellement du jeton par FCM : réassociation automatique.
    tokenSubscription?.remove();
    tokenSubscription = Notifications.addPushTokenListener(async (t) => {
      const renewed = String(t.data);
      const previous = await KeyValueStore.get<string>(TOKEN_KEY);
      await this.repo.enregistrer(renewed, 'ANDROID').catch(() => undefined);
      if (previous && previous !== renewed) await this.repo.supprimer(previous).catch(() => undefined);
      await KeyValueStore.set(TOKEN_KEY, renewed);
    });
    return 'ENREGISTRE';
  }

  /** À la déconnexion : l'appareil ne doit plus recevoir les notifications de cet utilisateur. */
  async unregister(): Promise<void> {
    tokenSubscription?.remove();
    tokenSubscription = null;
    const token = await KeyValueStore.get<string>(TOKEN_KEY);
    if (token) {
      await this.repo.supprimer(token);
      await KeyValueStore.remove(TOKEN_KEY);
    }
  }
}
