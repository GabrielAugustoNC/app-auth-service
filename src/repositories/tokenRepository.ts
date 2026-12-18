import crypto from 'crypto'
import { getPool } from '../utils/db'
import type { RefreshToken } from '../models/user'

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export async function saveRefreshToken(
  userId: string,
  token: string,
  expiresAt: Date
): Promise<void> {
  await getPool().query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [userId, hashToken(token), expiresAt]
  )
}

export async function findRefreshToken(token: string): Promise<RefreshToken | null> {
  const { rows } = await getPool().query<RefreshToken>(
    `SELECT id, user_id AS "userId", token_hash AS "tokenHash",
            expires_at AS "expiresAt", revoked_at AS "revokedAt", created_at AS "createdAt"
     FROM refresh_tokens
     WHERE token_hash = $1`,
    [hashToken(token)]
  )
  return rows[0] ?? null
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await getPool().query(
    `UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1`,
    [hashToken(token)]
  )
}

export async function revokeAllUserTokens(userId: string): Promise<void> {
  await getPool().query(
    `UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId]
  )
}
