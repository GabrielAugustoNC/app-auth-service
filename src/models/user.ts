export interface User {
  id: string
  email: string
  passwordHash: string
  createdAt: Date
}

export interface RefreshToken {
  id: string
  userId: string
  tokenHash: string   // stored hashed — never raw
  expiresAt: Date
  revokedAt: Date | null
  createdAt: Date
}
