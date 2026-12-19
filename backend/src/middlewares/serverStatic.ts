import express, { RequestHandler } from 'express'

export default function serveStatic(baseDir: string): RequestHandler {
    return express.static(baseDir)
}