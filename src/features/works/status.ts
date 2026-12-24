import type { WorkStatus } from './types';

export const STATUS_LABELS: Record<WorkStatus, string> = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En proceso',
  READY_FOR_REVIEW: 'Listo para revisión',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
};
