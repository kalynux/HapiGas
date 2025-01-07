import passport from 'passport';
import Redis from 'ioredis';
import { RateLimiterRedis } from 'rate-limiter-flexible';
import { COLLECTION, loginAttemptCount, REDIS_DB, ROLE } from '../constants/db.constant.js';
import errors from '../constants/error.constant.js';
import { tokenCookieProps } from '../constants/utils.constant.js';
import DBManager from '../managers/db.manager.js';
import enc from '../managers/enc.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import { UserService } from './user.service.js';
import bcrypt from 'bcrypt';
import Validation from '../managers/validation.manager.js';

// const redisClient = new Redis({ enableOfflineQueue: false, db: REDIS_DB.loggingAttempts });

// const slowBruteProps = loginAttemptCount['login_fail_ip_per_day'];
// const consecutiveFailProps = loginAttemptCount['login_fail_consecutive_username_and_ip'];

// const limiterSlowBruteByIP = new RateLimiterRedis({
//     storeClient: redisClient,
//     keyPrefix: slowBruteProps.prefix,
//     points: slowBruteProps.points,
//     duration: slowBruteProps.duration,
//     blockDuration: slowBruteProps.blockFor,
// });

// const limiterConsecutiveFailsByUsernameAndIP = new RateLimiterRedis({
//     storeClient: redisClient,
//     keyPrefix: consecutiveFailProps.prefix,
//     points: consecutiveFailProps.points,
//     duration: consecutiveFailProps.duration,
//     blockDuration: consecutiveFailProps.blockFor,
// });

export class AuthService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.users = new UserService();
        this.db = new DBManager();
        this.validation = new Validation();
    }

    getUsernameIPkey(name, ip) {
        return `${name}_${ip}`;
    }

    register({ req, res }) {
        // registers user or privates
        return new Promise((resolve, reject) => {
            // try to login the user first
            this.login({ req, res }).then(async (response) => {
                if (response.code === errors.auth.notFound.code) {
                    console.log(response.code);
                    console.log('Registration has STARTED');
                    // registration starts
                    const { agreeToTerms, password, role, phone } = req.cleanData;
                    const userInput = req.cleanData;
                    const modelName =
                        role === ROLE.AGENT
                            ? COLLECTION.AGENT
                            : role === ROLE.HOTEL
                                ? COLLECTION.HOTEL_USER
                                : COLLECTION.USERS;
                    const type = role === ROLE.PRIVATE ? 'AGENCE' : undefined;

                    // check agreeToTerms
                    if (!!!agreeToTerms)
                        return resolve(this.resp.getRes(this.resp.getError('auth', 'terms')));
                    if (!!!phone)
                        return resolve(
                            this.resp.getRes(this.resp.getError('userDetails', 'phone'))
                        );

                    // next
                    const userPass = password ? await bcrypt.hash(password, 12) : null;
                    const userSaved = await this.db.save({
                        modelName,
                        data: { ...userInput, password: userPass, type },
                    });

                    if (userSaved.status === 'error') {
                        if (userSaved.data.includes('11000')) {
                            return resolve(
                                this.resp.getRes(this.resp.getError('auth', 'alreadyExist'))
                            );
                        }
                        return resolve(this.resp.getRes(this.resp.getError()));
                    }

                    if (!userInput.role || userInput.role === ROLE.USER) {
                        const { _id: userId, role, email, phone, username, type } = userSaved.data;
                        const token = enc.signToken({
                            userId,
                            role,
                            email,
                            phone,
                            username,
                            type,
                        });
                        const accessToken = enc.signAccessToken({
                            userId,
                            role,
                            valid: true,
                            type,
                        });
                        res.access = {
                            name: 'accessToken',
                            token: accessToken,
                            props: tokenCookieProps,
                        };
                        res.local = { name: 'token', token, props: tokenCookieProps };
                        userSaved.data && (userSaved.data.password = null);
                        return resolve(this.resp.getRes(userSaved.data));
                    } else {
                        return resolve(
                            this.resp.getRes(this.resp.getError('userDetails', 'register'))
                        );
                    }
                } else {
                    return resolve(response);
                }
            });
        });
    }

    login({ req, res, type = null }) {
        return new Promise(async (resolve, reject) => {
            const { password, role, ...userInput } = req.cleanLData;
            const modelName = this.getUserTable(role)
            const { status, data } = await this.db.getOne({
                modelName,
                filters: userInput,
                restrictions: this.restrictions,
            });

            if (status === 'error') return resolve(this.resp.getRes(this.resp.getError()));

            if (data && data._id) {
                // user must provide pwd if has a pwd in db
                if (data.password && !password)
                    return resolve(this.resp.getRes(this.resp.getError('auth', 'password')));

                const { _id: userId, role, email, phone, username, type } = data;

                // if user has no password, then generate token and send it to client else compare password
                if (!data.password) {
                    const token = enc.signToken({ userId, role, email, phone, username, type });
                    res.local = { name: 'token', token, props: tokenCookieProps };
                    const accessToken = enc.signAccessToken({ userId, role, valid: true, type });
                    res.access = {
                        name: 'accessToken',
                        token: accessToken,
                        props: tokenCookieProps,
                    };

                    data && (data.password = null);
                    resolve(this.resp.getRes(data));
                } else {
                    const verifiedPassword = await bcrypt.compare(password, data.password);
                    if (verifiedPassword) {
                        const token = enc.signToken({ userId, role, email, phone, username, type });
                        res.local = { name: 'token', token, props: tokenCookieProps };
                        const accessToken = enc.signAccessToken({
                            userId,
                            role,
                            valid: true,
                            type,
                        });
                        res.access = {
                            name: 'accessToken',
                            token: accessToken,
                            props: tokenCookieProps,
                        };

                        data && (data.password = null);
                        resolve(this.resp.getRes(data));
                    } else {
                        resolve(this.resp.getRes(this.resp.getError('auth', 'wrongPassword')));
                    }
                }
            } else {
                console.log('NOT FOUND');
                resolve(this.resp.getRes(this.resp.getError('auth', 'notFound')));
            }
        });
    }

    async isRegistered() {
        const { email, phone, username } = this.req.body.params;
        const userInput = this.common.removeEmptyInput({ email, phone, username });

        const { status, data } = await this.db.getOne({
            modelName: COLLECTION.USERS,
            filters: userInput,
            restrictions: this.restrictions,
        });

        if (status === 'error' || this.utils.isEmpty(data)) return false;

        return true;
    }

    socialLogin({ req, res }) {
        return new Promise((resolve, reject) => {
            const { provider } = req.profile;
            const { phone, agreeToTerms } = req.query || {};
            const { success, data, error } = this.validation.zIsValidUserSocialLogin({
                phone,
                agreeToTerms,
            });

            // return res.send({ success, data, error });

            if (success && !!data) {
                req['cleanData'] = data;
            } else {
                return resolve(
                    this.resp.setCustomRes({
                        response: this.resp.getError('request', 'badRequest'),
                        message: error.issues,
                        field: 'errors',
                    })
                );
            }

            const {
                email,
                given_name: firstName,
                family_name: lastName,
                picture: avatar,
                name: username,
            } = req.profile['_json'];
            req['cleanData'] = {
                ...req['cleanData'],
                email,
                firstName,
                lastName,
                avatar,
                provider,
                username,
            };

            this.register({ req, res }).then((response) => {
                return resolve(response);
            });
        });
    }

    authUser({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { status, data } = await this.users.getUserInfo({ userId });
            if (status === 'error') return resolve(this.resp.getRes(data));
            const { email, phone, username, role, type } = data;
            const token = enc.signToken({ userId, role, email, phone, username, type });
            const accessToken = enc.signAccessToken({ userId, role, valid: true, type });
            res.access = { name: 'accessToken', token: accessToken, props: tokenCookieProps };
            res.local = { name: 'token', token, props: tokenCookieProps };

            // check user role and get his ID in other roles
            if (data.role && data.role === ROLE.AGENT) {
                const agentId = await this.users.getAgentId({ userId: data._id });
                if (agentId.data?._id) {
                    data.agentId = agentId.data._id;
                }
            }
            if (data.role && data.role === ROLE.HOTEL) {
                const hotelId = await this.users.getHotelId({ userId: data._id });
                if (hotelId.data._id) {
                    data.hotelId = hotelId.data._id;
                }
            }
            data && (data.password = null);
            resolve(this.resp.getRes(data));
            // this.login({ req, res }).then(response => resolve(response)).catch(error => reject(error));
        });
    }

    logoutUser() {
        // create a blacklist table in redis to store log out token for a short period of time befaore deleteing it
        return new Promise((resolve, reject) => {
            res.clearCookie('token');
            res.clearCookie('accessToken');
            resolve(this.resp.getRes({ message: 'Logged out successfully' }));
        });
    }


    getUserTable(role) {
        const roleToCollectionMap = {
            [ROLE.ADMIN]: COLLECTION.ADMINS,
            [ROLE.ASSISTANT]: COLLECTION.ADMINS,
            [ROLE.SUPER_ADMIN]: COLLECTION.ADMINS,
            [ROLE.STORE_OWNER]: COLLECTION.STORE_OWNER,
            [ROLE.DELIVERY_AGENT]: COLLECTION.DELIVERY_AGENT,
            [ROLE.USER]: COLLECTION.USERS,
        };

        return roleToCollectionMap[role] || COLLECTION.USERS;
    }

    async checkLoginAttemp({ req, res }) {
        // check later if it is possible to pass the login as a callback
        return new Promise(async (resolve, reject) => {
            await this.login({ req, res }).then((response) => resolve(response));
        });

        // use the below code when all set with REDIS DB
        return new Promise(async (resolve, reject) => {
            const ipAddr = req.ip;
            const { username, phone, email, password } = req.cleanData;
            const input = phone || username || email;
            const usernameIPkey = this.getUsernameIPkey(input, ipAddr);

            const [resUsernameAndIP, resSlowByIP] = await Promise.all([
                limiterConsecutiveFailsByUsernameAndIP.get(usernameIPkey),
                limiterSlowBruteByIP.get(ipAddr),
            ]);

            let retrySecs = 0;

            // Check if IP or Username + IP is already blocked
            if (resSlowByIP !== null && resSlowByIP.consumedPoints > slowBruteProps.points) {
                retrySecs = Math.round(resSlowByIP.msBeforeNext / 1000) || 1;
            } else if (
                resUsernameAndIP !== null &&
                resUsernameAndIP.consumedPoints > consecutiveFailProps.points
            ) {
                retrySecs = Math.round(resUsernameAndIP.msBeforeNext / 1000) || 1;
            }

            if (retrySecs > 0) {
                res.set('Retry-After', String(retrySecs));
                resolve(
                    this.resp.setCustomRes({
                        response: this.resp.getError('request', 'tooManyRequests'),
                        message: `Retry in ${Math.round(retrySecs / 60)} minutes`,
                        field: 'warning',
                    })
                );
            } else {
                await this.login({ req, res }).then(async (loginData) => {
                    const isNotLogin = loginData.res !== 'OK' || loginData?.code;
                    if (isNotLogin) {
                        try {
                            const promises = [
                                limiterSlowBruteByIP.consume(ipAddr),
                                limiterConsecutiveFailsByUsernameAndIP.consume(usernameIPkey),
                            ];

                            await Promise.all(promises);

                            resolve(loginData);
                        } catch (issue) {
                            if (issue instanceof Error) {
                                resolve(this.resp.getError('auth', 'system', issue));
                            } else {
                                res.set(
                                    'Retry-After',
                                    String(Math.round(issue.msBeforeNext / 1000)) || 1
                                );
                                resolve(
                                    this.resp.setCustomRes({
                                        response: this.resp.getError('request', 'tooManyRequests'),
                                        message: `Retry in ${Math.round(retrySecs / 60)} minutes`,
                                        field: 'warning',
                                    })
                                );
                            }
                        }
                    }

                    if (!isNotLogin) {
                        if (resUsernameAndIP !== null && resUsernameAndIP.consumedPoints > 0) {
                            // Reset on successful authorisation
                            await limiterConsecutiveFailsByUsernameAndIP.delete(usernameIPkey);
                        }
                        resolve(loginData);
                    }
                });
            }
        });
    }
}
