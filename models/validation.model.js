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


export const agentSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        nickname: z.string().min(3).max(20),
        region: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        bio: z.string().max(200),
        primaryPhone: phoneValidationSchema,
        momoPaymentNumber: phoneValidationSchema,
        omPaymentNumber: phoneValidationSchema,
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
        momoPaymentNumber: true,
        omPaymentNumber: true,
        otherPhones: true,
        whatsapp: true,
    });

export const storeOwnerSchema = z
    .object({
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        email: z.string().email(),
        primaryPhone: phoneValidationSchema,
        momoPaymentNumber: phoneValidationSchema,
        omPaymentNumber: phoneValidationSchema,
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
        momoPaymentNumber: true,
        omPaymentNumber: true,
        otherPhones: true,
        whatsapp: true,
        bio: true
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