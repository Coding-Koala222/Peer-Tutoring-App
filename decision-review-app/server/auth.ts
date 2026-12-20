import { createRemoteJWKSet, jwtVerify } from 'jose';

const firebaseSigningKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

function response(status: number, error: string): Response {
  return Response.json({ error }, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function isVerifiedAllowedEmail(
  emailAddress: string | null | undefined,
  emailVerified: boolean,
  allowedDomain = process.env.FIREBASE_ALLOWED_EMAIL_DOMAIN ?? 'maybeckhs.org',
): boolean {
  if (!emailAddress || !emailVerified) return false;
  const domain = allowedDomain.trim().toLowerCase().replace(/^@/, '');
  const separator = emailAddress.lastIndexOf('@');
  if (!domain || separator < 1 || separator === emailAddress.length - 1) return false;
  return emailAddress.slice(separator + 1).toLowerCase() === domain;
}

function isInvalidIdToken(error: unknown): boolean {
  if (!error || typeof error !== 'object' || !('code' in error) || typeof error.code !== 'string') return false;
  return error.code.startsWith('ERR_JWT_')
    || error.code.startsWith('ERR_JWS_')
    || error.code === 'ERR_JOSE_ALG_NOT_ALLOWED'
    || error.code === 'ERR_JWKS_NO_MATCHING_KEY';
}

export async function authorizeWorkspaceRequest(request: Request): Promise<Response | null> {
  const authorization = request.headers.get('authorization') ?? '';
  const tokenMatch = authorization.match(/^Bearer\s+(\S+)$/i);
  if (!tokenMatch) {
    return response(401, 'Sign in to access the shared workspace.');
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    return response(503, 'Firebase authentication is not configured for this deployment.');
  }

  try {
    const { payload } = await jwtVerify(tokenMatch[1], firebaseSigningKeys, {
      algorithms: ['RS256'],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
      requiredClaims: ['exp', 'iat', 'auth_time', 'sub'],
    });
    const email = typeof payload.email === 'string' ? payload.email : undefined;
    if (!isVerifiedAllowedEmail(email, payload.email_verified === true)) {
      return response(403, 'Use a verified @maybeckhs.org account to access this workspace.');
    }
    return null;
  } catch (error) {
    if (isInvalidIdToken(error)) return response(401, 'Your sign-in has expired or is invalid. Sign in again.');
    console.error('Firebase ID token verification failed.', error);
    return response(503, 'Authentication is temporarily unavailable.');
  }
}

export function markWorkspaceAccessGranted(result: Response): Response {
  const headers = new Headers(result.headers);
  headers.set('X-Workspace-Access', 'granted');
  headers.set('Cache-Control', 'no-store');
  return new Response(result.body, { status: result.status, statusText: result.statusText, headers });
}
