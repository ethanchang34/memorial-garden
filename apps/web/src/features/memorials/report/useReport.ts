import type { ReportReason } from '@memorial-garden/shared';
import { useMutation } from '@tanstack/react-query';
import { useServices } from '@/app/services';
import type { ReportTarget } from '@/core/reports';

export function useReport() {
  const services = useServices();
  return useMutation({
    mutationFn: ({
      target,
      targetId,
      reason,
      details,
    }: {
      target: ReportTarget;
      targetId: string;
      reason: ReportReason;
      details: string | null;
    }) => {
      if (!services) throw new Error('Services unavailable');
      return services.reports.report(target, targetId, reason, details);
    },
  });
}
