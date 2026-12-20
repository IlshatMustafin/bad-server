import { NextFunction, Request, Response } from 'express'
import ForbiddenError from '../errors/forbidden-error'

const CSRF_COOKIE = '_csrf'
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

    const cookieToken = req.cookies?.[CSRF_COOKIE]

    const headerToken =
        req.header('csrf-token') ||
        req.header('x-csrf-token') ||
        req.header('xsrf-token') ||
        req.header('x-xsrf-token')

    const bodyToken =
        req.body && typeof req.body === 'object'
            ? ((req.body as Record<string, unknown>)[CSRF_COOKIE] as
                  | string
                  | undefined)
            : undefined

    const queryToken = req.query?.[CSRF_COOKIE] as string | undefined

    const token = headerToken || bodyToken || queryToken

    if (!cookieToken || !token || cookieToken !== token) {
        return next(new ForbiddenError('CSRF токен не валиден'))
    }

    return next()
}