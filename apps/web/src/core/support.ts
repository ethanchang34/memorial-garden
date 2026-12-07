import type { AuthUser } from './auth';
import { ensureVisitor, type VisitorDeps } from './visitor';

export const SUPPORT_CATEGORIES = [
  'help',
  'memorial',
  'ownership',
  'privacy',
  'payment',
  'other',
] as const;
export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];

export const SUPPORT_LIMITS = { email: 254, subject: 120, message: 4000, link: 300 } as const;

export type SupportRequest = {
  email: string;
  category: SupportCategory;
  subject: string;
  message: string;
  memorialLink: string;
};

export type SupportProblem = 'email' | 'subject' | 'message' | 'link';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function supportProblems(request: SupportRequest): SupportProblem[] {
  const problems: SupportProblem[] = [];
  const email = request.email.trim();
  if (email.length > SUPPORT_LIMITS.email || !EMAIL.test(email)) problems.push('email');
  const subject = request.subject.trim();
  if (subject.length === 0 || subject.length > SUPPORT_LIMITS.subject) problems.push('subject');
  const message = request.message.trim();
  if (message.length === 0 || message.length > SUPPORT_LIMITS.message) problems.push('message');
  if (request.memorialLink.trim().length > SUPPORT_LIMITS.link) problems.push('link');
  return problems;
}

export type SupportErrorCode = 'rate_limit' | 'invalid' | 'unknown';

export class SupportError extends Error {
  constructor(readonly code: SupportErrorCode) {
    super(code);
  }
}

export interface SupportRepository {
  submit(request: SupportRequest): Promise<void>;
}

export type SubmitSupportDeps = VisitorDeps & { support: SupportRepository };

export async function submitSupportRequest(
  deps: SubmitSupportDeps,
  user: AuthUser | null,
  request: SupportRequest,
): Promise<void> {
  await ensureVisitor(deps, user);
  await deps.support.submit({
    ...request,
    email: request.email.trim(),
    subject: request.subject.trim(),
    message: request.message.trim(),
    memorialLink: request.memorialLink.trim(),
  });
}
