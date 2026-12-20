import { CookieOptions } from 'express'
import ms from 'ms'

export const { PORT = '3000' } = process.env
export const { DB_ADDRESS = 'mongodb://127.0.0.1:27017/weblarek' } = process.env
export const { JWT_SECRET = 'JWT_SECRET' } = process.env
export const { ORIGIN_ALLOW = 'http://localhost:5173' } = process.env

const isProduction = process.env.NODE_ENV === 'production'

const getSecret = (value: string | undefined, fallback: string, name: string): string => {
    if (value) {
        return value
    }
    if (isProduction) {
        throw new Error(`${name} is required in production`)
    }
    return fallback
}

export const ACCESS_TOKEN = {
    secret: getSecret(
        process.env.AUTH_ACCESS_TOKEN_SECRET,
        'secret-dev',
        'AUTH_ACCESS_TOKEN_SECRET'
    ),
    expiry: process.env.AUTH_ACCESS_TOKEN_EXPIRY || '10m',
}
export const REFRESH_TOKEN = {
    secret: getSecret(
        process.env.AUTH_REFRESH_TOKEN_SECRET,
        'secret-dev',
        'AUTH_REFRESH_TOKEN_SECRET'
    ),
    expiry: process.env.AUTH_REFRESH_TOKEN_EXPIRY || '7d',
    cookie: {
        name: 'refreshToken',
        options: {
            httpOnly: true,
            sameSite: 'strict',
            secure: false,
            maxAge: ms(process.env.AUTH_REFRESH_TOKEN_EXPIRY || '7d'),
            path: '/',
        } as CookieOptions,
    },
}