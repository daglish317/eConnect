import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { Platform } from 'react-native';
import { useEffect } from 'react';
import { notificationService } from '../services/NotificationService';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** UC-E-19 : un appui sur une notification push ouvre la période concernée. */
export function useNotificationNavigation(enabled: boolean): void {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  const id = response?.notification.request.content.data?.notification_id;

  useEffect(() => {
    if (!enabled || typeof id !== 'string') return;
    let alive = true;
    void notificationService.obtenir(id)
      .then((n) => notificationService.ouvrir(n))
      .then((r) => {
        if (alive) router.push(r.semestreId ? { pathname: '/resultats', params: { semestreId: r.semestreId } } : '/notifications');
      })
      .catch(() => { if (alive) router.push('/notifications'); });
    return () => { alive = false; };
  }, [enabled, id, router]);
}
