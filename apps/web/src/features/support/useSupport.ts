import { useMutation } from '@tanstack/react-query';
import { useServices } from '@/app/services';
import { submitSupportRequest, type SupportRequest } from '@/core/support';
import { browserTimeZone } from '@/core/timeZoneSync';
import { sessionUser, useSession } from '@/features/auth/session';

export function useSubmitSupportRequest() {
  const services = useServices();
  const session = useSession();

  return useMutation({
    mutationFn: (request: SupportRequest) => {
      if (!services) throw new Error('Unavailable');
      return submitSupportRequest(
        {
          auth: services.auth,
          captcha: services.captcha,
          profiles: services.profiles,
          support: services.support,
          timeZone: browserTimeZone,
        },
        sessionUser(session),
        request,
      );
    },
  });
}
