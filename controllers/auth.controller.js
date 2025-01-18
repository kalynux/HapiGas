import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import { COLLECTION, ROLE } from '../constants/db.constant.js';
import { tokenCookieProps } from '../constants/utils.constant.js';
import DBManager from '../managers/db.manager.js';
import enc from '../managers/enc.manager.js';
import { XSani } from '../middlewares/sanitisers.midware.js';
import Utility from '../utils/util.js';
import bcrypt from 'bcrypt';
import passport from 'passport';
import { AuthService } from '../services/auth.service.js';
import { Common } from '../services/common.service.js';

const dbManager = new DBManager();
const restrictions = { __v: 0 };

export async function registerEnd(req, res, next) {
    const auth = new AuthService();
    auth.register({ req, res }).then((response) => {
        if (res.local) res.set(res.local.name, res.local.token);
        if (res.access) res.cookie(res.access.name, res.access.token, res.access.props);
        res.send(response);
    });
}

export async function loginEnd(req, res) {
    const auth = new AuthService();
    auth.checkLoginAttemp({ req, res }).then((response) => {
        if (res.local) res.set(res.local.name, res.local.token);
        if (res.access) res.cookie(res.access.name, res.access.token, res.access.props);
        res.send(response);
    });
}

export async function authEnd(req, res) {
    const auth = new AuthService();
    auth.authUser({ req, res }).then((response) => {
        if (res.local) res.set(res.local.name, res.local.token);
        if (res.access) res.cookie(res.access.name, res.access.token, res.access.props);
        res.send(response);
    });
}

export async function googlePassportConfig(req, res, next) {
    passport.use(
        new GoogleStrategy(
            {
                clientID: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                callbackURL: '/api/v1/google/callback',
                scope: ['profile', 'email'],
            },
            async function (accessToken, refreshToken, profile, cb) {
                req.profile = profile || {};
                const response = await socialEnd(req, res);
                return cb(null, response);
            }
        )
    );

    next();
}

export async function facebookPassportConfig(req, res, next) {
    passport.use(
        new FacebookStrategy(
            {
                clientID: process.env.FACEBOOK_APP_ID,
                clientSecret: process.env.FACEBOOK_APP_SECRET,
                callbackURL: '/api/v1/facebook/callback',
                profileFields: ['id', 'displayName', 'picture', 'email'],
            },
            async function (accessToken, refreshToken, profile, cb) {
                profile['_json'].picture = profile['_json'].picture.data.url;
                req.profile = profile || {};
                const response = await socialEnd(req, res);
                return cb(null, response);
            }
        )
    );

    next();
}

export async function socialEnd(req, res) {
    const auth = new AuthService();
    return auth.socialLogin({ req, res }).then((response) => {
        return response;
    });
}

export async function updateAgentEnd(req) {
    const {
        agentName: name,
        facebook,
        whatsapp,
        address,
        description,
        logo,
        banner,
    } = req.body.params.agentInfo;
    const agentInfo = { name, facebook, whatsapp, address, description, logo, banner };
    const saniAddress = [...address].map((item) => XSani(item));
    const updatedData = await dbManager.updateOne({
        modelName: COLLECTION.AGENT,
        filters: { user: req.authInfo.userId },
        updateData: { ...agentInfo, address: saniAddress },
        restrictions,
    });

    return updatedData;
}

export async function updateHotelEnd(req) {
    const {
        hotelName,
        address: hotelAddress,
        website: hotelWebsite,
        facebook,
        whatsapp,
        description,
        logo,
        banner,
    } = req.body.params.hotelInfo;
    const hotelInput = {
        hotelName,
        hotelAddress,
        hotelWebsite,
        facebook,
        whatsapp,
        description,
        logo,
        banner,
    };
    const saniAddress = [...hotelAddress].map((item) => XSani(item));
    const updatedData = await dbManager.updateOne({
        modelName: COLLECTION.HOTEL,
        filters: { user: req.authInfo.userId },
        updateData: { ...hotelInput, hotelAddress: saniAddress },
        restrictions,
    });

    return updatedData;
}
