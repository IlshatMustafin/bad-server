import { errors } from 'celebrate'
import cookieParser from 'cookie-parser'

import cors from 'cors'
import 'dotenv/config'
import express, { json } from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import path from 'path'
import { DB_ADDRESS, ORIGIN_ALLOW } from './config'
import { csrfProtection } from './middlewares/csrf-protection'
import errorHandler from './middlewares/error-handler'
import serveStatic from './middlewares/serverStatic'
import routes from './routes'
import { apiLimiter } from './middlewares/rate-limit'

const { PORT = 3000 } = process.env
const app = express()
app.set('trust proxy', 1)

app.use(cors({ origin: ORIGIN_ALLOW, credentials: true }))
app.use(
    helmet({
        contentSecurityPolicy: false,
        crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
)
app.use(cookieParser())

app.use(serveStatic(path.join(__dirname, 'public')))

app.use(json({ limit: '1mb' }))

app.use(apiLimiter)
app.use(csrfProtection)
app.use(routes)
app.use(errors())
app.use(errorHandler)

// eslint-disable-next-line no-console

const bootstrap = async () => {
    try {
        await mongoose.connect(DB_ADDRESS)
        app.listen(PORT, () => console.log('ok'))
    } catch (error) {
        console.error(error)
    }
}

bootstrap()
