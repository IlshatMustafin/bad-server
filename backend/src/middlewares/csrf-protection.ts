import { NextFunction, Request, Response } from 'express'
import ForbiddenError from '../errors/forbidden-error'

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS']

export const csrfProtection = (
    req: Request,
    _res: Response,
    next: NextFunction
) => {
    if (SAFE_METHODS.includes(req.method)) {
        return next()
    }

    if (req.header('Authorization')?.startsWith('Bearer ')) {
        return next()
    }

    const cookieToken = req.cookies?.csrfToken
    const headerToken = req.header('X-CSRF-Token')

    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
        return next(new ForbiddenError('CSRF токен не валиден'))
    }

    return next()
}