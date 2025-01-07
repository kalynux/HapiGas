/*eslint-disable*/
import libphonenumber from 'google-libphonenumber';
import { z } from 'zod';
import { ROLE } from '../constants/db.constant.js';
import {
    agentSchema,
    newBottleSchema,
    adminSchema,
    userLoginSchema,
    userSchema,
    userSocialLoginSchema,
    storeOwnerSchema,
} from '../models/validation.model.js';
// import Joi from 'joi';

class Validation {
    constructor() { }

    isValidUsername = (data) => {
        const regex = /^(?![_\.])(?!.*[_.]{2})[a-zA-Z0-9_]{3,16}$/;
        return regex.test(data);
    };

    isValidEmailO = (data) => {
        const regex = /\w+@\w+\.\w+/;
        return regex.test(data);
    };

    isValidEmail = (data) => {
        const regex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$/;
        return regex.test(data);
    };

    isValidPhone = (data) => {
        const regex = /^\+(?:[0-9]●?){6,14}[0-9]$/;
        if (!regex.test(data)) return false;
        try {
            const phoneUtil = libphonenumber.PhoneNumberUtil.getInstance();
            const phoneNumber = phoneUtil.parse(data);
            return phoneUtil.isValidNumber(phoneNumber);
        } catch (error) {
            return null;
        }
    };

    isValidNumberO = (data) => {
        const regex = /^(?=.{8,100}$)\d+$/;
        return regex.test(data);
    };

    isValidNumber = (data) => {
        const regex = /^-?\d*\.?\d+$/;
        return regex.test(data);
    };

    isValidText = (data) => {
        const regex = /^[A-Za-z\s]+$/;
        return regex.test(data);
    };

    isValidUserPass = (data) => {
        const regex = /^[a-zA-Z0-9@#&]{4,100}$/;
        return regex.test(data);
    };

    isValidPassword = (data) => {
        const regex = /^(?!.*(--))(?!.*[<>])(?!.*[<>])[A-Za-z\d@$!%*?&#£]{4,16}$/;
        return regex.test(data);
        // const regex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/; // the strongest regex pass
        // const regex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{4,16}$/;
        // const regex = /^(?![_\.])(?!.*[_.]{2})[a-zA-Z0-9._]{3,16}$/;
    };

    isValidAddress(data) {
        const regex = /^[A-Za-z0-9\s\-\.,#]+$/;
        return regex.test(data);
        const regexe = /^[a-zA-Z0-9,-]+$/;
    }

    isValidFacebook(data) {
        const regex =
            /^(?:(?:https?:\/\/)?(?:www\.)?(?:facebook\.com|fb\.watch|fb\.me|fb\.com|)\/(?:[\w\-]+\/?)*(?:\?.*)?(?:#.*)?)$/;
        return regex.test(data);
    }

    isValidLink(data) {
        const regex = /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.){1,}[a-zA-Z]{2,}$/;
        return regex.test(data);
    }

    isValidOrgName = (data) => {
        const regex = /^[a-zA-Z0-9-]+$/;
        return regex.test(data);
    };

    isValidOrgLoc = (data) => {
        const regex = /^[a-zA-Z0-9,-]+$/;
        return regex.test(data);
    };

    isValidOrgPass = (data) => {
        const regex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*\W).{6,}$/;
        return regex.test(data);
    };

    // JoiIsValidRegistrationInput() {
    //     const schema = Joi.object({
    //         username: Joi.string().alphanum().min(3).max(20),
    //         email: Joi.string().email(),
    //         phone: Joi.string()
    //             .regex(/^\+(?:[0-9]●?){6,14}[0-9]$/)
    //             .required(),
    //         role: Joi.string().required(),
    //         password: Joi.string()
    //             .min(8)
    //             .max(16)
    //             .regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,16}$/),
    //         address: Joi.string().min(5).max(100).required(),
    //         // facebook: Joi.string().regex(/^(?:(?:https?:\/\/)?(?:www\.)?(?:facebook\.com|fb\.watch|fb\.me|fb\.com|)))
    //     }).with('password', 'repeat_password');
    // }

    zIsValidLoginInput(input) {
        return userLoginSchema.safeParse(input);
    }

    zIsValidRegistrationInput(input, role = '') {
        if (role === ROLE.DELIVERY_AGENT) {
            return agentSchema.safeParse(input);
        } else if (role === ROLE.ADMIN || role === ROLE.ASSISTANT || role === ROLE.SUPER_ADMIN) {
            return adminSchema.safeParse(input);
        } else if (role === ROLE.STORE_OWNER) {
            return storeOwnerSchema.safeParse(input);
        } else {
            return userSchema.safeParse(input);
        }
    }

    zIsValidUserSocialLogin(input) {
        return userSocialLoginSchema.safeParse(input);
    }

    zIsValidNewBottleInput(input) {
        return newBottleSchema.safeParse(input);
    }
}
export default Validation;
