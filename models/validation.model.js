import libphonenumber from 'google-libphonenumber';
import sanitizeHtml from 'sanitize-html';
import { z } from 'zod';

export const userLoginSchema = z
    .object({
        username: z.string().min(3).max(20),
        email: z.string().email(),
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
        role: z.string(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^[A-Za-z\d]{4,16}$/),
    })
    .partial({
        password: true,
        role: true,
        email: true,
        username: true,
        phone: true,
    });

export const userSchema = z
    .object({
        username: z.string().min(3).max(20),
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        email: z.string().email(),
        country: z.string(),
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
        role: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^[A-Za-z\d]{4,16}$/),
    })
    .partial({
        password: true,
        role: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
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

export const privateSchema = z
    .object({
        username: z.string().min(3).max(20),
        firstName: z.string().max(30),
        lastName: z.string().max(30),
        country: z.string(),
        city: z.string(),
        postalCode: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        email: z.string().email(),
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
        role: z.string().toUpperCase(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^[A-Za-z\d]{4,16}$/),
        whatsapp: z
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
        facebook: z
            .string()
            .url()
            .regex(
                /^(?:(?:https?:\/\/)?(?:www\.)?(?:facebook\.com|fb\.watch|fb\.me|fb\.com|)\/(?:[\w\-]+\/?)*(?:\?.*)?(?:#.*)?)$/
            ),
        website: z.string().url(),
        address: z.string(),
        companyName: z.string().max(20),
        description: z.string().max(200),
    })
    .partial({
        email: true,
        facebook: true,
        website: true,
        companyName: true,
        description: true,
        firstName: true,
        lastName: true,
    });

export const agentSchema = z
    .object({
        username: z.string().min(3).max(20),
        country: z.string(),
        city: z.string(),
        postalCode: z.string(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        email: z.string().email(),
        bio: z.string().max(200),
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
        role: z.string().toUpperCase(),
        companyId: z.any(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
        whatsapp: z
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
        address: z.string(),
    })
    .partial({
        email: true,
        whatsapp: true,
        firstName: true,
        lastName: true,
        address: true,
        city: true,
    });

export const hotelUserSchema = z
    .object({
        companyId: z.any(),
        agreeToTerms: z.boolean().refine((value) => value === true, {
            message: 'You must agree to our terms and conditions to proceed.',
        }),
        username: z.string().min(3).max(20),
        firstName: z.string(),
        lastName: z.boolean(),
        email: z.string().email(),
        address: z.string(),
        role: z.string().toUpperCase(),
        bio: z.string().max(200),
        country: z.string(),
        city: z.string(),
        postalCode: z.string(),
        password: z
            .string()
            .min(4)
            .max(16)
            .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/),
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
        whatsapp: z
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
    })
    .partial({
        email: true,
        whatsapp: true,
        firstName: true,
        lastName: true,
        address: true,
        city: true,
    });

export const newResiSchema = z
    .object({
        purpose: z.string(),
        category: z.string(),
        style: z.string(),
        price: z.number(),
        currency: z.object({
            code: z.string(),
            label: z.string(),
            symbol: z.string(),
        }),
        period: z.string(),
        advance: z.number(),
        recurrentPay: z.number(),
        country: z.string(),
        region: z.string(),
        address: z.string().regex(/^[A-Za-z0-9\s\-\.,#]+$/),

        title: z.string().max(20),
        description: z.string().refine((html) => {
            try {
                const cleanHtml = sanitizeHtml(html, {
                    // allowedTags: ['p', 'em'],
                    allowedAttributes: {
                        em: ['style'],
                    },
                });
                if (cleanHtml !== html) {
                    return false;
                }
                return cleanHtml;
            } catch (err) {
                return false;
            }
        }),
        bedrooms: z.number(),
        bathrooms: z.number(),
        lengthx: z.number(),
        widthx: z.number(),
        amenities: z.array(
            z.object({
                icon: z.string(),
                label: z.string(),
            })
        ),
        location: z.string().regex(/^[A-Za-z0-9\s\-\.,#]+$/),
        fromRoad: z.number(),
        occupancy: z.number(),
        isAgent: z.boolean(),
        images: z.any(),
        videos: z.any(),
        useAccountContact: z.boolean(),
        contacts: z
            .object({
                email: z.string().email(),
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
                whatsapp: z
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
                facebook: z
                    .string()
                    .url()
                    .regex(
                        /^(?:(?:https?:\/\/)?(?:www\.)?(?:facebook\.com|fb\.watch|fb\.me|fb\.com|)\/(?:[\w\-]+\/?)*(?:\?.*)?(?:#.*)?)$/
                    ),
                website: z.string().url(),
            })
            .partial({
                email: true,
                facebook: true,
                website: true,
            }),
    })
    .partial({
        period: true,
        title: true,
        description: true,
        bedrooms: true,
        bathrooms: true,
        lengthx: true,
        widthx: true,
        amenities: true,
        location: true,
        fromRoad: true,
        advance: true,
        recurrentPay: true,
        occupancy: true,
        images: true,
        videos: true,
        contacts: true,
        isAgent: true,
    });
