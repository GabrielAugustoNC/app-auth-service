import { getPool } from '../utils/db'
import type { User } from '../models/user'

export async function findByEmail(email: string): Promise<User | null> {
  const { rows } = await getPool().query<User>(
    'SELECT id, email, password_hash AS "passwordHash", created_at AS "createdAt" FROM users WHERE email = $1',
    [email]
  )
  return rows[0] ?? null
}

export async function findById(id: string): Promise<User | null> {
  const { rows } = await getPool().query<User>(
    'SELECT id, email, password_hash AS "passwordHash", created_at AS "createdAt" FROM users WHERE id = $1',
    [id]
  )
  return rows[0] ?? null
}

export async function createUser(email: string, passwordHash: string): Promise<User> {
  const { rows } = await getPool().query<User>(
    `INSERT INTO users (email, password_hash)
     VALUES ($1, $2)
     RETURNING id, email, password_hash AS "passwordHash", created_at AS "createdAt"`,
    [email, passwordHash]
  )
  return rows[0]
}
