import libphonenumber from 'google-libphonenumber';
import { symbol } from "joi";
import sanitizeHtml from 'sanitize-html';
import { z } from 'zod';

const phoneValidationSchema = z.string()
    .regex(/^\+(?:[0-9]●?){6,14}[0-9]$/, 'Invalid phone number format.')
    .refine((value) => {
        try {
            const phoneUtil = libphonenumber.PhoneNumberUtil.getInstance();
            const phoneNumber = phoneUtil.parse(value);
            return phoneUtil.isValidNumber(phoneNumber);
        } catch (error) {
            return null;
        }
    }, 'Invalid phone number.');

export const adminLoginSchema = z
    .object({
        username: z.string().max(30),
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
    });

export const userLoginSchema = z
    .object({
        primaryPhone: phoneValidationSchema,
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
    }).partial({
        password: true,
        role: true,
    });

export const userSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        role: z.string().toUpperCase(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        })
    })
    .partial({
        firstName: true,
        lastName: true,
        email: true,
        role: true,
    });

export const userUpdateSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
    })
    .partial({
        firstName: true,
        lastName: true,
        email: true,
        primaryPhone: true,
        otherPhones: true,
    });

export const agentSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        nickname: z.string().min(3).max(20),
        region: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        avatar: z.string(),
        bio: z.string().max(200),
        primaryPhone: phoneValidationSchema,
        paymentNumber: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        address: z.string(),
        cardId: z.string(),
    })
    .partial({
        nickname: true,
        bio: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
    });

export const agentUpdateSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        nickname: z.string().min(3).max(20),
        region: z.string(),
        avatar: z.string(),
        bio: z.string().max(200),
        primaryPhone: phoneValidationSchema,
        paymentNumber: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        oldPassword: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        newPassword: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        address: z.string(),
        cardId: z.string(),
    })
    .partial({
        firstName: true,
        lastname: true,
        nickname: true,
        region: true,
        avatar: true,
        bio: true,
        primaryPhone: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        password: true,
        oldPassword: true,
        newPassword: true,
        address: true,
        cardId: true,
    });

export const agenceAdminSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        email: z.string().email(),
        storeId: z.string(),
        storeCode: z.string(),
        primaryPhone: phoneValidationSchema,
        paymentNumber: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        address: z.string(),
        bio: z.string().max(200),
        cardId: z.string(),
    })
    .partial({
        email: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        bio: true
    });

export const agenceAdminUpdateSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        paymentNumber: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        oldPassword: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        newPassword: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        address: z.string(),
        bio: z.string().max(200),
        cardId: z.string(),
    })
    .partial({
        firstName: true,
        lastName: true,
        email: true,
        primaryPhone: true,
        paymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        region: true,
        password: true,
        oldPassword: true,
        newPassword: true,
        address: true,
        bio: true,
        cardId: true
    });

export const agenceStoreSchema = z
    .object({
        name: z.string().max(50, "Name must be at most 50 characters long").min(2, "Name must be at least 2 characters long"),
        storeCode: z.string().max(7, "Store-Code must be at most 7 characters long").min(5, "Store-Code must be at least 5 characters long"),
        description: z.string(),
        logo: z.string().url("Logo must be a valid URL"),
        banner: z.string().url("Banner must be a valid URL"),
        address: z.string(),
        location: z.object({
            longitude: z.number(),
            latitude: z.number(),
        }),
        contactNumber: phoneValidationSchema,
        website: z.string().url("Website must be a valid URL"),
        facebook: z.string().url("Facebook must be a valid URL"),
        openingHours: z.array(
            z.object({
                day: z.string(),
                open: z.string().regex(/^(0[0-9]|1[0-2]):[0-5][0-9](AM|PM)$/i, "Open time must be in HH:MM AM/PM format"),
                close: z.string().regex(/^(0[0-9]|1[0-2]):[0-5][0-9](AM|PM)$/i, "Close time must be in HH:MM AM/PM format"),
            })
        ),
        servicesOffered: z.array(z.string()),
        paymentMethods: z.array(z.string()),
        bottles: z.array(z.object({
            number: z.number(), // the number of the bottle in stock
            bottle: z.string(), // the id of the bottle
        })),
    })
    .partial({
        description: true,
        logo: true,
        banner: true,
        location: true,
        website: true,
        facebook: true,
        services_offered: true
    });

export const adminSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        username: z.string().min(3).max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        address: z.string(),
        bio: z.string().max(200),
        cardId: z.string(),
    })
    .partial({
        otherPhones: true,
        whatsapp: true,
        bio: true
    });

export const adminUpdateSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        username: z.string().min(3).max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        otherPhones: z.array(phoneValidationSchema),
        whatsapp: phoneValidationSchema,
        region: z.string(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        oldPassword: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        newPassword: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        address: z.string(),
        bio: z.string().max(200),
        cardId: z.string(),
    })
    .partial({
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        primaryPhone: true,
        otherPhones: true,
        whatsapp: true,
        region: true,
        password: true,
        oldPassword: true,
        newPassword: true,
        address: true,
        bio: true,
        cardId: true
    });

export const newBottleSchema = z
    .object({
        type: z.string(),
        brand: z.string(),
        size: z.number(),
        sizeUnit: z.object({
            symbol: z.string(),
            label: z.string(),
        }),
        price: z.number(),
        currency: z.object({
            code: z.string(),
            label: z.string(),
            symbol: z.string(),
        }),
        images: z.array(z.string()),
    })
    .partial({
        type: true,
        sizeUnit: true,
        currency: true,
        images: true,
    });

export const updateBottleSchema = z
    .object({
        bottleId: z.string(),
        type: z.string(),
        brand: z.string(),
        size: z.number(),
        sizeUnit: z.object({
            symbol: z.string(),
            label: z.string(),
        }),
        price: z.number(),
        currency: z.object({
            code: z.string(),
            label: z.string(),
            symbol: z.string(),
        }),
        images: z.array(z.string()),
    })
    .partial({
        type: true,
        brand: true,
        size: true,
        price: true,
        sizeUnit: true,
        currency: true,
        images: true,
    });

export const newOrderSchema = z
    .object({
        storeId: z.string(),
        agentId: z.string(),
        orderItems: z.array(z.object({
            gasBottleId: z.string(),
            quantity: z.number(),
            service_fee: z.number(),
            delivery_fee: z.number(),
        })),
        totalAmount: z.number(),
        status: z.string(),
        deliveryAddress: z.string(),
    })
    .partial({
        status: true,
    });

export const updateOrderSchema = z
    .object({
        orderId: z.string(),
        storeId: z.string(),
        agentId: z.string(),
        orderItems: z.array(z.object({
            gasBottleId: z.string(),
            quantity: z.number(),
            service_fee: z.number(),
            delivery_fee: z.number(),
        })),
        totalAmount: z.number(),
        deliveryAddress: z.string(),
    })
    .partial({
        storeId: true,
        agentId: true,
        orderItems: true,
        totalAmount: true,
        deliveryAddress: true,
    });

export const changeOrderStatusSchema = z
    .object({
        orderId: z.string(),
        newStatus: z.string(),
        userOrderCode: z.number(),
        storeOrderCode: z.number(),
        agentId: z.string(),
    })
    .partial({
        userOrderCode: true,
        storeOrderCode: true,
        agentId: true,
    });


export const paymentSchema = z
    .object({
        receiverId: z.string(),
        paymentType: z.string(),
        typeId: z.number(),
        amount: z.number(),
        paymentInfo: z.any(),
    })
    .partial({
        userOrderCode: true,
        storeOrderCode: true,
        agentId: true,
    });


export const newTicketSchema = z
    .object({
        agencyId: z.string(),
        subject: z.string().max(50),
        description: z.string().min(50).max(360),
        status: z.string(),
        priority: z.string(),
        assignedTo: z.string(),
        assignedRole: z.string(),
    })
    .partial({
        status: true,
        priority: true,
        assignedTo: true,
        assignedRole: true,
    });

export const updateTicketSchema = z
    .object({
        ticketId: z.string(),
        subject: z.string().max(50),
        description: z.string().min(50).max(360),
        status: z.string(),
        priority: z.string(),
        assignedTo: z.string(),
        assignedRole: z.string(),
        updateNotes: z.string(),
    })
    .partial({
        subject: true,
        description: true,
        status: true,
        priority: true,
        assignedTo: true,
        assignedRole: true,
        updateNotes: true,
    });


export const userSocialLoginSchema = z.object({
    phone: z
        .string()
        .regex(/^\+(?:[0-9]●?){6,14}[0-9]$/)
        .refine((value) => {
            try {
                const phoneUtil = libphonenumber.PhoneNumberUtil.getInstance();
                const phoneNumber = phoneUtil.parse(value);
                return phoneUtil.isValidNumber(phoneNumber);
            } catch (error) {
                return null;
            }
        }),
    agreeToTerms: z.boolean().refine((value) => value === true, {
        message: 'You must agree to our terms and conditions to proceed.',
    }),
});