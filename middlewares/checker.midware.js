import Utility from '../utils/util.js';
import Validation from '../managers/validation.manager.js';
import { ROLE } from '../constants/db.constant.js';
import { Resp } from '../services/response.service.js';
import { Sanitizer } from '../services/sanitiser.service.js';
import { Common } from '../services/common.service.js';

const utils = new Utility();
const validation = new Validation();
const resp = new Resp();
const sanitiser = new Sanitizer();
const common = new Common();

export function checkUserLoginInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidLoginInput(req.body.params);

    // there should be atleast one params
    const { phone, username, email } = req.body.params;
    if (!phone && !username && !email) {
        return res.send(resp.getRes(resp.getError('request', 'emptyData')));
    }

    if (success && !!data) {
        console.log('moving to next');
        req['cleanLData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
}

export function checkUserInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidRegistrationInput(
        req.body.params,
        req.body.params?.role
    );
    const { success: l_success, data: l_data, error: l_error } = validation.zIsValidLoginInput(req.body.params);

    if (success && l_success && !!data && !!l_data) {
        req['cleanData'] = data;
        req['cleanLData'] = l_data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error?.issues || l_error.issues,
                field: 'errors',
            })
        );
    }
}

export function checkSocialUserInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidRegistrationInput(
        req.body.params,
        req.body.params?.role
    );

    // return res.send({ success, data, error });

    if (success && !!data) {
        req['cleanData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
}

export function checkBottleInfo(req, res, next) {
    // req['cleanData'] = req.body;
    // next();
    // req.body.price = Number(req.body.price);
    // req.body.currency = JSON.parse(req.body.currency);
    // req.body.useAccountContact = utils.stringToBoolean(req.body.useAccountContact);
    const { success, data, error } = validation.zIsValidNewBottleInput(req.body);

    if (success && !!data) {
        req['cleanData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
}

export function checkSearchInfo(req, res, next) {
    const searchText = req.params.text || req.body.params.text || req.query.text;
    if (!searchText) return res.send(resp.getRes(resp.getError('request', 'noData')));
    req.searchText = sanitiser.XSani(searchText);
    next();
}
