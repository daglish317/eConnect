import { useAsync } from '@/core/hooks/useAsync';
import { EntreeAudit } from '@/modules/audit/models/Audit';
import { auditService } from '@/modules/audit/services/AuditService';
import { comptesService } from '@/modules/comptes/services/ComptesService';
import { StatistiquesComptes } from '@/modules/comptes/repositories/ComptesRepository';

export type AdminDashboardData = {
  stats: StatistiquesComptes;
  operations: EntreeAudit[];
  miseAJour: string;
};

/** Données du tableau de bord administrateur : statistiques des comptes et dernières opérations. */
export function useAdminDashboardViewModel() {
  const state = useAsync<AdminDashboardData>(async () => {
    const [stats, operations] = await Promise.all([
      comptesService.statistiques(),
      auditService.lister(null, 0),
    ]);
    return { stats, operations: operations.slice(0, 3), miseAJour: new Date().toISOString() };
  }, []);

  return {
    stats: state.data?.stats,
    operations: state.data?.operations ?? [],
    miseAJour: state.data?.miseAJour,
    loading: state.loading,
    error: state.error?.message ?? null,
    reload: state.reload,
  };
}
