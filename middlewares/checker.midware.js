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
    const { success, data, error } = validation.zIsValidLoginInput(req.body.params, req.body.params?.role);

    // // there should be atleast one params
    // const { primaryPhone, email } = req.body.params;
    // if (!primaryPhone && !email) {
    //     return res.send(resp.getRes(resp.getError('auth', 'emptyData')));
    // }

    if (success && !!data) {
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
    const { success: l_success, data: l_data, error: l_error } = validation.zIsValidLoginInput(req.body.params, req.body.params?.role);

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

export function checkUserUpdateInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidUserUpdateInput(
        req.body.params,
        req.body.params?.role
    );

    if (success && !!data) {
        req['cleanUserInfo'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error?.issues,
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

// BOTTLES
export function checkBottleInfo(req, res, next) {
    console.log("// BODY ///// BODY ///// BODY ////// BODY //")
    console.log(req.body)
    const isNewBottle = req.body.backAction == "addBottles";

    req.body.size = req.body.size ? Number(req.body.size) : undefined;
    req.body.price = req.body.price ? Number(req.body.price) : undefined;

    // req.body.currency = JSON.parse(req.body.currency);
    req.body.sizeUnit = req.body.sizeUnit ? JSON.parse(req.body.sizeUnit) : isNewBottle ? {} : undefined;
    req.body.currency = req.body.currency ? JSON.parse(req.body.currency) : isNewBottle ? {} : undefined;
    req.body.images = req.body.images ? JSON.parse(req.body.images) : isNewBottle ? [] : undefined;
    req.body.imagesToReplace = req.body.imagesToReplace ? JSON.parse(req.body.imagesToReplace) : isNewBottle ? [] : undefined;


    const { success, data, error } = validation[isNewBottle ? 'zIsValidNewBottleInput' : 'zIsValidUpdateBottleInput'](req.body);

    if (success && !!data) {
        req['cleanBottleData'] = data;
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
export function checkBottleIdInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidBottleIdInput(req.body.params);

    if (success && !!data) {
        req['cleanBottleIdData'] = data;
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

export function checkOrderInfo(req, res, next) {
    const isNewOrder = req.body.backAction == "addOrder";

    const { success, data, error } = validation[isNewOrder ? 'zIsValidNewOrderInput' : 'zIsValidUpdateOrderInput'](req.body);

    if (success && !!data) {
        req['cleanOrderData'] = data;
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

export function checkChangeOrderStatusInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidChangeOrderStatusInput(req.body);

    if (success && !!data) {
        req['cleanOrderData'] = data;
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

// export function checkPaymentInfo(req, res, next) {
//     const { success, data, error } = validation.zIsValidPaymentInput(req.body);

//     if (success && !!data) {
//         req['cleanPaymentData'] = data;
//         next();
//     } else {
//         res.send(
//             resp.setCustomRes({
//                 response: resp.getError('request', 'badRequest'),
//                 message: error.issues,
//                 field: 'errors',
//             })
//         );
//     }
// }


export function checkTicketInfo(req, res, next) {
    const isNewTicket = req.body.backAction == "addTicket";

    const { success, data, error } = validation[isNewTicket ? 'zIsValidNewTicketInput' : 'zIsValidUpdateTicketInput'](req.body);

    if (success && !!data) {
        req['cleanTicketData'] = data;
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
