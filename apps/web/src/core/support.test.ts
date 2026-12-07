import { describe, expect, it, vi } from 'vitest';
import { submitSupportRequest, supportProblems, type SupportRequest } from './support';

const request: SupportRequest = {
  email: 'rosa@example.com',
  category: 'help',
  subject: 'A question',
  message: 'How do I share a garden?',
  memorialLink: '',
};

describe('supportProblems', () => {
  it('accepts a complete request', () => {
    expect(supportProblems(request)).toEqual([]);
  });

  it('names each missing or invalid field', () => {
    expect(
      supportProblems({
        ...request,
        email: 'nope',
        subject: '  ',
        message: '',
        memorialLink: 'x'.repeat(301),
      }),
    ).toEqual(['email', 'subject', 'message', 'link']);
  });
});

describe('submitSupportRequest', () => {
  it('signs a visitor in first and sends trimmed fields', async () => {
    const submit = vi.fn().mockResolvedValue(undefined);
    const signInAsVisitor = vi.fn().mockResolvedValue({ id: 'v', isAnonymous: true });
    await submitSupportRequest(
      {
        auth: { signInAsVisitor },
        captcha: { getToken: () => Promise.resolve('token') },
        profiles: { setTimeZone: () => Promise.resolve('UTC') },
        timeZone: () => undefined,
        support: { submit },
      },
      null,
      { ...request, subject: '  A question  ' },
    );
    expect(signInAsVisitor).toHaveBeenCalledWith('token');
    expect(submit).toHaveBeenCalledWith({ ...request, subject: 'A question' });
  });
});
