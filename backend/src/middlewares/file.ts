import { Request, Express } from 'express'
import multer, { FileFilterCallback } from 'multer'
import { mkdirSync } from 'fs'
import { join } from 'path'
import crypto from 'crypto'

type DestinationCallback = (error: Error | null, destination: string) => void
type FileNameCallback = (error: Error | null, filename: string) => void

const storage = multer.diskStorage({
    destination: (
        _req: Request,
        _file: Express.Multer.File,
        cb: DestinationCallback
    ) => {
        const destinationPath = join(
            __dirname,
            process.env.UPLOAD_PATH_TEMP
                ? `../public/${process.env.UPLOAD_PATH_TEMP}`
                : '../public'
        )

        mkdirSync(destinationPath, { recursive: true })

        cb(null, destinationPath)
    },

    filename: (
        _req: Request,
        file: Express.Multer.File,
        cb: FileNameCallback
    ) => {
        const ext = file.originalname.includes('.')
            ? `.${file.originalname.split('.').pop()?.toLowerCase()}`
            : ''
        const safeExt = /^\.(png|jpg|jpeg|gif)$/.test(ext) ? ext : ''
        cb(null, `${crypto.randomUUID()}${safeExt}`)
    },
})

const fileFilter = (
    _req: Request,
    _file: Express.Multer.File,
    cb: FileFilterCallback
) => cb(null, true)

export default multer({
    storage,
    fileFilter,
    limits: {
        files: 1,
        fileSize: 10 * 1024 * 1024, // 10 MB
    },
})
