import crypto from 'crypto'
import { Request, Response } from 'express'

const CSRF_COOKIE = '_csrf'

export const getCsrfToken = (req: Request, res: Response) => {
    const existing = req.cookies?.[CSRF_COOKIE]
    const token =
        typeof existing === 'string' && existing.length > 0
            ? existing
            : crypto.randomBytes(32).toString('hex')

    res.cookie(CSRF_COOKIE, token, {
        httpOnly: false,
        sameSite: 'strict',
        secure: false,
        path: '/',
        maxAge: 24 * 60 * 60 * 1000,
    })

    return res.status(200).json({ csrfToken: token })
}