import bcrypt from 'bcryptjs'
import { createUser, findByEmail, findById } from '../repositories/userRepository'
import {
  findRefreshToken,
  revokeAllUserTokens,
  revokeRefreshToken,
  saveRefreshToken,
} from '../repositories/tokenRepository'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt'

const SALT_ROUNDS = 12

function refreshTokenExpiry(): Date {
  const days = parseInt(process.env.JWT_REFRESH_EXPIRES_IN ?? '7d', 10)
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
}

export async function register(email: string, password: string) {
  const existing = await findByEmail(email)
  if (existing) throw new Error('EMAIL_TAKEN')

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
  const user = await createUser(email, passwordHash)

  const accessToken  = signAccessToken({ sub: user.id, email: user.email })
  const refreshToken = signRefreshToken(user.id)
  await saveRefreshToken(user.id, refreshToken, refreshTokenExpiry())

  return { user: { id: user.id, email: user.email }, accessToken, refreshToken }
}

export async function login(email: string, password: string) {
  const user = await findByEmail(email)
  if (!user) throw new Error('INVALID_CREDENTIALS')

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) throw new Error('INVALID_CREDENTIALS')

  const accessToken  = signAccessToken({ sub: user.id, email: user.email })
  const refreshToken = signRefreshToken(user.id)
  await saveRefreshToken(user.id, refreshToken, refreshTokenExpiry())

  return { user: { id: user.id, email: user.email }, accessToken, refreshToken }
}

export async function refresh(token: string) {
  let payload: { sub: string }
  try {
    payload = verifyRefreshToken(token)
  } catch {
    throw new Error('INVALID_TOKEN')
  }

  const stored = await findRefreshToken(token)
  if (!stored)                       throw new Error('INVALID_TOKEN')
  if (stored.revokedAt)              throw new Error('TOKEN_REVOKED')
  if (stored.expiresAt < new Date()) throw new Error('TOKEN_EXPIRED')

  await revokeRefreshToken(token)

  const user = await findById(payload.sub)
  if (!user) throw new Error('USER_NOT_FOUND')

  const accessToken  = signAccessToken({ sub: user.id, email: user.email })
  const refreshToken = signRefreshToken(user.id)
  await saveRefreshToken(user.id, refreshToken, refreshTokenExpiry())

  return { accessToken, refreshToken }
}

export async function logout(token: string) {
  await revokeRefreshToken(token)
}

export async function logoutAll(userId: string) {
  await revokeAllUserTokens(userId)
}
