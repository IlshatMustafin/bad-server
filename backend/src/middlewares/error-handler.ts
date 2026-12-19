import { ErrorRequestHandler } from 'express'

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err.name === 'MulterError') {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).send({ message: 'Файл слишком большой' })
        }
        return res.status(400).send({ message: 'Ошибка загрузки файла' })
    }

    const statusCode = err.statusCode || 500
    const message =
        statusCode >= 500 ? 'На сервере произошла ошибка' : err.message

    if (statusCode >= 500) {
        console.error('[error]', statusCode, err.name)
    }

    res.status(statusCode).send({ message })
}

export default errorHandler