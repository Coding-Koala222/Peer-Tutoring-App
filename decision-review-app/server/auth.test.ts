import { jwtVerify } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { authorizeWorkspaceRequest, isVerifiedAllowedEmail } from './auth.js';

vi.mock('jose', () => ({
  createRemoteJWKSet: vi.fn(() => vi.fn()),
  jwtVerify: vi.fn(),
}));

const verifyToken = vi.mocked(jwtVerify);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('Decision Review access', () => {
  it('requires a verified address on the exact allowed domain', () => {
    expect(isVerifiedAllowedEmail('manager@maybeckhs.org', true)).toBe(true);
    expect(isVerifiedAllowedEmail('MANAGER@MAYBECKHS.ORG', true)).toBe(true);
    expect(isVerifiedAllowedEmail('manager@sub.maybeckhs.org', true)).toBe(false);
    expect(isVerifiedAllowedEmail('manager@example.org', true)).toBe(false);
    expect(isVerifiedAllowedEmail('manager@maybeckhs.org', false)).toBe(false);
    expect(isVerifiedAllowedEmail(null, true)).toBe(false);
  });

  it('rejects workspace requests without a Firebase ID token', async () => {
    const result = await authorizeWorkspaceRequest(new Request('http://localhost:5174/api/workspace'));
    expect(result?.status).toBe(401);
  });

  it('verifies Firebase issuer and audience before granting school-domain access', async () => {
    vi.stubEnv('FIREBASE_PROJECT_ID', 'decision-review-test');
    verifyToken.mockResolvedValue({
      payload: {
        email: 'manager@maybeckhs.org',
        email_verified: true,
        sub: 'firebase-user',
        exp: 2,
        iat: 1,
        auth_time: 1,
      },
      protectedHeader: { alg: 'RS256' },
    });

    const result = await authorizeWorkspaceRequest(new Request('https://review.vercel.app/api/workspace', {
      headers: { Authorization: 'Bearer valid-firebase-token' },
    }));

    expect(result).toBeNull();
    expect(verifyToken).toHaveBeenCalledWith('valid-firebase-token', expect.any(Function), {
      algorithms: ['RS256'],
      audience: 'decision-review-test',
      issuer: 'https://securetoken.google.com/decision-review-test',
      requiredClaims: ['exp', 'iat', 'auth_time', 'sub'],
    });
  });

  it('denies a verified Firebase account outside the allowed domain', async () => {
    vi.stubEnv('FIREBASE_PROJECT_ID', 'decision-review-test');
    verifyToken.mockResolvedValue({
      payload: { email: 'person@example.org', email_verified: true },
      protectedHeader: { alg: 'RS256' },
    });

    const result = await authorizeWorkspaceRequest(new Request('https://review.vercel.app/api/workspace', {
      headers: { Authorization: 'Bearer valid-firebase-token' },
    }));

    expect(result?.status).toBe(403);
  });

  it('returns unauthorized for expired or invalid Firebase tokens', async () => {
    vi.stubEnv('FIREBASE_PROJECT_ID', 'decision-review-test');
    verifyToken.mockRejectedValue(Object.assign(new Error('expired'), { code: 'ERR_JWT_EXPIRED' }));

    const result = await authorizeWorkspaceRequest(new Request('https://review.vercel.app/api/workspace', {
      headers: { Authorization: 'Bearer expired-firebase-token' },
    }));

    expect(result?.status).toBe(401);
  });

  it('fails closed when the Firebase project is not configured', async () => {
    vi.stubEnv('FIREBASE_PROJECT_ID', '');

    const result = await authorizeWorkspaceRequest(new Request('https://review.vercel.app/api/workspace', {
      headers: { Authorization: 'Bearer firebase-token' },
    }));

    expect(result?.status).toBe(503);
  });
});
