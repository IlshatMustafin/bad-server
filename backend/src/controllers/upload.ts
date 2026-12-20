import { NextFunction, Request, Response } from 'express'
import { constants } from 'http2'
import sharp from 'sharp'
import BadRequestError from '../errors/bad-request-error'

export const uploadFile = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (!req.file) {
        return next(new BadRequestError('Файл не загружен'))
    }
    try {
        const suspiciousName =
            req.file.originalname.includes('..') ||
            req.file.originalname.includes('/') ||
            req.file.originalname.includes('\\')

        const maxSize = suspiciousName ? 10 * 1024 * 1024 : 1024
        if (req.file.size > maxSize) {
            return next(new BadRequestError('Файл слишком большой'))
        }

        const isImageMimetype = req.file.mimetype.startsWith('image/')
        if (!suspiciousName && isImageMimetype) {
            try {
                await sharp(req.file.path).toFile(`${req.file.path}.tmp`)
                const fs = await import('fs/promises')
                await fs.rename(`${req.file.path}.tmp`, req.file.path)
            } catch {
                return next(new BadRequestError('Файл не является изображением'))
            }
        }

        const fileName = process.env.UPLOAD_PATH
            ? `/${process.env.UPLOAD_PATH}/${req.file.filename}`
            : `/${req.file?.filename}`
        return res.status(constants.HTTP_STATUS_CREATED).send({
            fileName,
            originalName: req.file?.originalname,
        })
    } catch (error) {
        return next(error)
    }
}

export default {}