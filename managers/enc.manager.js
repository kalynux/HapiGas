import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { accessTokenExpireIn, tokenExpireIn } from '../constants/utils.constant.js';
dotenv.config();

class ENC {
    constructor() {}

    signToken(data) {
        return jwt.sign(data, process.env.TOKEN_ENCRYPTION_KEY, {
            expiresIn: tokenExpireIn,
        });
    }

    signAccessToken(data) {
        return jwt.sign(data, process.env.ACCESS_TOKEN_ENCRYPTION_KEY, {
            expiresIn: accessTokenExpireIn,
        });
    }

    getTokenInfo(token) {
        try {
            const info = jwt.verify(token, process.env.TOKEN_ENCRYPTION_KEY);
            return info;
        } catch (error) {
            if (error instanceof jwt.TokenExpiredError) {
                return false;
            }
            return 'SYSTEM-ERROR';
        }
    }

    validateAccessToken(token) {
        try {
            const info = jwt.verify(token, process.env.ACCESS_TOKEN_ENCRYPTION_KEY);
            return !!info?.valid;
        } catch (error) {
            if (error instanceof jwt.TokenExpiredError) {
                return false;
            }
            return 'SYSTEM-ERROR';
        }
    }

    generateRefreshToken(token) {
        const { userId, role } = token;
        const accessToken = this.signAccessToken({ userId, role, valid: true });
        return accessToken;
    }
}

const enc = new ENC();
export default enc;
