import type { Request, Response } from 'express'
import { z } from 'zod'
import * as authService from '../services/authService'
import type { AuthRequest } from '../middleware/authenticate'

const credentialsSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = credentialsSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }

  try {
    const result = await authService.register(parsed.data.email, parsed.data.password)
    res.status(201).json(result)
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_TAKEN') {
      res.status(409).json({ error: 'Email already in use' })
    } else {
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = credentialsSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }

  try {
    const result = await authService.login(parsed.data.email, parsed.data.password)
    res.status(200).json(result)
  } catch (err) {
    if (err instanceof Error && err.message === 'INVALID_CREDENTIALS') {
      res.status(401).json({ error: 'Invalid email or password' })
    } else {
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const { refreshToken } = req.body as { refreshToken?: string }
  if (!refreshToken) {
    res.status(400).json({ error: 'refreshToken is required' })
    return
  }

  try {
    const tokens = await authService.refresh(refreshToken)
    res.status(200).json(tokens)
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    const status = msg === 'INVALID_TOKEN' || msg === 'TOKEN_REVOKED' || msg === 'TOKEN_EXPIRED' ? 401 : 500
    res.status(status).json({ error: msg || 'Internal server error' })
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  const { refreshToken } = req.body as { refreshToken?: string }
  if (!refreshToken) {
    res.status(400).json({ error: 'refreshToken is required' })
    return
  }
  await authService.logout(refreshToken)
  res.status(204).end()
}

export async function logoutAll(req: AuthRequest, res: Response): Promise<void> {
  await authService.logoutAll(req.userId!)
  res.status(204).end()
}

export function me(req: AuthRequest, res: Response): void {
  res.json({ id: req.userId, email: req.userEmail })
}
