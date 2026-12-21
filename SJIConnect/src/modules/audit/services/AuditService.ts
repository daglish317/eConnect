import { TypeActionAudit } from '@/core/types/enums';
import { EntreeAudit } from '../models/Audit';
import { AuditRepository, auditRepository, PAGE_SIZE } from '../repositories/AuditRepository';

export { PAGE_SIZE };

/** Consultation du journal (lecture seule — RG-12). */
export class AuditService {
  constructor(private readonly repo: AuditRepository = auditRepository) {}
  lister = (types: TypeActionAudit[] | null, page: number): Promise<EntreeAudit[]> => this.repo.lister(types, page);
}

export const auditService = new AuditService();
