import { useRouter } from 'expo-router';
import { useAction, useAsync } from '@/core/hooks/useAsync';
import { NotificationInterne } from '../models/Notification';
import { notificationService } from '../services/NotificationService';

export function useNotificationsViewModel() {
  const list = useAsync(() => notificationService.lister(), []);
  const router = useRouter();
  const action = useAction();

  const ouvrir = async (n: NotificationInterne) => {
    const r = await action.run(() => notificationService.ouvrir(n));
    if (!r) return;
    await list.reload();
    router.push(r.semestreId ? { pathname: '/resultats', params: { semestreId: r.semestreId } } : '/resultats');
  };
  const toutLire = async () => {
    const ok = await action.run(async () => { await notificationService.marquerToutesLues(); return true; });
    if (ok) await list.reload();
  };
  const nonLues = (list.data ?? []).filter((n) => !n.estLue).length;
  return { list, ouvrir, toutLire, nonLues, busy: action.running, error: action.error?.message ?? null };
}
