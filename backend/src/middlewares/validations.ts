import { Joi, celebrate } from 'celebrate'
import { Types } from 'mongoose'

export const phoneRegExp = /^\+?\d{1,3}[\s-]?\(?\d{1,4}\)?([\s-]?\d{1,4}){1,4}$/

export enum PaymentType {
    Card = 'card',
    Online = 'online',
}

// валидация id
export const validateOrderBody = celebrate({
    body: Joi.object().keys({
        items: Joi.array()
            .items(
                Joi.string().custom((value, helpers) => {
                    if (Types.ObjectId.isValid(value)) {
                        return value
                    }
                    return helpers.message({ custom: 'Невалидный id' })
                })
            )
            .min(1)
            .max(100)
            .required()
            .messages({
                'array.empty': 'Не указаны товары',
            }),
        payment: Joi.string()
            .valid(...Object.values(PaymentType))
            .required()
            .messages({
                'string.valid':
                    'Указано не валидное значение для способа оплаты, возможные значения - "card", "online"',
                'string.empty': 'Не указан способ оплаты',
            }),
        email: Joi.string().email().max(254).required().messages({
            'string.empty': 'Не указан email',
        }),
        phone: Joi.string().required().pattern(phoneRegExp).messages({
            'string.empty': 'Не указан телефон',
        }),
        address: Joi.string().max(500).required().messages({
            'string.empty': 'Не указан адрес',
        }),
        total: Joi.number().min(0).required().messages({
            'string.empty': 'Не указана сумма заказа',
        }),
        comment: Joi.string().max(1000).optional().allow(''),
    }),
})

// валидация товара.
// name и link - обязательные поля, name - от 2 до 30 символов, link - валидный url
export const validateProductBody = celebrate({
    body: Joi.object().keys({
        title: Joi.string().required().min(2).max(30).messages({
            'string.min': 'Минимальная длина поля "name" - 2',
            'string.max': 'Максимальная длина поля "name" - 30',
            'string.empty': 'Поле "title" должно быть заполнено',
        }),
        image: Joi.object().keys({
            fileName: Joi.string().max(255).required(),
            originalName: Joi.string().max(255).required(),
        })
        .unknown(false),
        category: Joi.string().max(100).required().messages({
            'string.empty': 'Поле "category" должно быть заполнено',
        }),
        description: Joi.string().max(5000).required().messages({
            'string.empty': 'Поле "description" должно быть заполнено',
        }),
        price: Joi.number().min(0).allow(null),
    })
    .unknown(false),
})

export const validateProductUpdateBody = celebrate({
    body: Joi.object().keys({
        title: Joi.string().min(2).max(30).messages({
            'string.min': 'Минимальная длина поля "name" - 2',
            'string.max': 'Максимальная длина поля "name" - 30',
        }),
        image: Joi.object().keys({
            fileName: Joi.string().max(255).required(),
            originalName: Joi.string().max(255).required(),
        })
        .unknown(false),
        category: Joi.string().max(100),
        description: Joi.string().max(5000),
        price: Joi.number().min(0).allow(null),
    })
    .unknown(false),
})

export const validateObjId = celebrate({
    params: Joi.object().keys({
        productId: Joi.string()
            .required()
            .custom((value, helpers) => {
                if (Types.ObjectId.isValid(value)) {
                    return value
                }
                return helpers.message({ any: 'Невалидный id' })
            }),
    }),
})

export const validateUserBody = celebrate({
    body: Joi.object().keys({
        name: Joi.string().min(2).max(30).messages({
            'string.min': 'Минимальная длина поля "name" - 2',
            'string.max': 'Максимальная длина поля "name" - 30',
        }),
        password: Joi.string().min(6).max(100).required().messages({
            'string.empty': 'Поле "password" должно быть заполнено',
        }),
        email: Joi.string()
            .required()
            .email()
            .max(254)
            .message('Поле "email" должно быть валидным email-адресом')
            .messages({
                'string.empty': 'Поле "email" должно быть заполнено',
            }),
    })
    .unknown(false),
})

export const validateAuthentication = celebrate({
    body: Joi.object().keys({
        email: Joi.string()
            .required()
            .email()
            .max(254)
            .message('Поле "email" должно быть валидным email-адресом')
            .messages({
                'string.required': 'Поле "email" должно быть заполнено',
            }),
        password: Joi.string().required().max(254).messages({
            'string.empty': 'Поле "password" должно быть заполнено',
        }),
    })
    .unknown(false),
})

export const validatePaginationQuery = celebrate({
    query: Joi.object()
        .keys({
            page: Joi.number().integer().min(1).max(10000),
            limit: Joi.number().integer().min(1).max(100),
        })
        .unknown(true),
})

export const validateProductsQuery = celebrate({
    query: Joi.object()
        .keys({
            page: Joi.number().integer().min(1).max(10000),
            limit: Joi.number().integer().min(1).max(100),
        })
        .unknown(true),
})

export const validateOrdersQuery = celebrate({
    query: Joi.object()
        .keys({
            page: Joi.number().integer().min(1).max(10000),
            limit: Joi.number().integer().min(1).max(100),
            sortField: Joi.string().valid(
                'createdAt',
                'totalAmount',
                'orderNumber',
                'status'
            ),
            sortOrder: Joi.string().valid('asc', 'desc'),
            search: Joi.string().max(100).allow(''),
        })
        .unknown(true),
})

export const validateCustomersQuery = celebrate({
    query: Joi.object()
        .keys({
            page: Joi.number().integer().min(1).max(10000),
            limit: Joi.number().integer().min(1).max(100),
            sortField: Joi.string().valid(
                'createdAt',
                'totalAmount',
                'orderCount',
                'lastOrderDate'
            ),
            sortOrder: Joi.string().valid('asc', 'desc'),
            search: Joi.string().max(100).allow(''),
        })
        .unknown(true),
})

export const validateUserUpdateBody = celebrate({
    body: Joi.object()
        .keys({
            name: Joi.string().min(2).max(30).messages({
                'string.min': 'Минимальная длина поля "name" - 2',
                'string.max': 'Максимальная длина поля "name" - 30',
            }),
            phone: Joi.string().pattern(phoneRegExp),
        })
        .unknown(false),
})