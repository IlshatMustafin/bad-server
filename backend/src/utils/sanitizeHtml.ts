import sanitize from 'sanitize-html'

const options: sanitize.IOptions = {
    allowedTags: [
        'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'strike',
        'a', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre',
    ],
    allowedAttributes: {
        a: ['href', 'target', 'rel'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
}

export default function sanitizeHtml(value: string): string {
    return sanitize(value, options)
}