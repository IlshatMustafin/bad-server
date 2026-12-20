import { NextFunction, Request, Response } from 'express'
import fs from 'fs/promises'
import { constants } from 'http2'
import sharp from 'sharp'
import BadRequestError from '../errors/bad-request-error'

const MIN_FILE_SIZE = 2 * 1024 // 2 KB (2048 байт)
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB

export const uploadFile = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (!req.file) {
        return next(new BadRequestError('Файл не загружен'))
    }

    const removeUploadedFile = async () => {
        if (req.file?.path) {
            await fs.unlink(req.file.path).catch(() => {})
        }
    }

    try {
        if (req.file.size <= MIN_FILE_SIZE) {
            await removeUploadedFile()
            return next(new BadRequestError('Размер файла должен быть больше 2 КБ'))
        }

        if (req.file.size > MAX_FILE_SIZE) {
            await removeUploadedFile()
            return next(new BadRequestError('Размер файла не должен превышать 10 МБ'))
        }

        const isImageMimetype = req.file.mimetype.startsWith('image/')
        if (!isImageMimetype) {
            await removeUploadedFile()
            return next(new BadRequestError('Недопустимый тип файла'))
        }

        try {
            await sharp(req.file.path).metadata()
            await sharp(req.file.path).toFile(`${req.file.path}.tmp`)
            await fs.rename(`${req.file.path}.tmp`, req.file.path)
        } catch {
            await removeUploadedFile()
            await fs.unlink(`${req.file.path}.tmp`).catch(() => {})
            return next(new BadRequestError('Файл не является изображением'))
        }

        const fileName = process.env.UPLOAD_PATH
            ? `/${process.env.UPLOAD_PATH}/${req.file.filename}`
            : `/${req.file.filename}`

        return res.status(constants.HTTP_STATUS_CREATED).send({
            fileName,
            originalName: req.file.originalname,
        })
    } catch (error) {
        await removeUploadedFile()
        return next(error)
    }
}

export default {}
