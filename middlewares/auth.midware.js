import { tokenCookieProps } from '../constants/utils.constant.js';
import enc from '../managers/enc.manager.js';
import { Resp } from '../services/response.service.js';

const resp = new Resp();

export function authStrictToken(req, res, next) {
    const token = req.headers.authorization && req.headers.authorization.split(' ')[1];
    const accessToken = req.cookies['accessToken'];
    // console.log({ token, accessToken });
    if (!token || !accessToken) return res.send(resp.getRes(resp.getError('auth', 'expiredToken')));
    const isAccessTokenValid = enc.validateAccessToken(accessToken);
    const tokenInfo = enc.getTokenInfo(token);
    if (!tokenInfo || tokenInfo === 'SYSTEM-ERROR')
        return res.send(resp.getRes(resp.getError('auth', 'invalidToken')));
    if (!isAccessTokenValid) {
        const accessToken = enc.generateRefreshToken(tokenInfo);
        res.cookie('accessToken', accessToken, tokenCookieProps);
    } else if (isAccessTokenValid === 'SYSTEM-ERROR') {
        return res.send(resp.getRes(resp.getError('auth', 'system')));
    }
    req.authInfo = tokenInfo;
    next();
}

export function authToken(req, res, next) {
    const token = req.headers.authorization && req.headers.authorization.split(' ')[1];
    if (!token) {
        req.authInfo = {};
        return next();
    }
    const tokenInfo = enc.getTokenInfo(token);
    // if (!tokenInfo || tokenInfo === 'SYSTEM-ERROR')
    //     return res.send(resp.getRes(resp.getError('auth', 'invalidToken')));
    if (tokenInfo) req.authInfo = tokenInfo;
    next();
}
