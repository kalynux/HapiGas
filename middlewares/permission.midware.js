import PermisionManager from '../managers/perm.manager.js';
import { Resp } from '../services/response.service.js';

const resp = new Resp();
const perm = new PermisionManager();

export function checkPermissions(req, res, next) {
    if (req.body.backAction) {
        const backAction = req.body.backAction;
        if (req.authInfo) {
            const { role } = req.authInfo;
            const hasPermission = perm.hasPermission(role, backAction);
            if (hasPermission) {
                return next();
            } else {
                const errorMessage = resp.getError('permission', backAction);
                if (errorMessage) return res.send(resp.getRes(errorMessage));
                return res.send(resp.getRes(resp.getError('permission', 'badAction')));
            }
        } else {
            return res.send(resp.getRes(resp.getError('permission', 'unknownUser')));
        }
    } else {
        return res.send(resp.getRes(resp.getError('permission', 'unknownAction')));
    }
}

export function checkChangeStatusPermission(req, res, next) {
    if (req.body.newStatus) {
        const newStatus = req.body.newStatus;
        if (req.authInfo) {
            const { role } = req.authInfo;
            const hasPermission = perm.canChangeOrderStatus(role, newStatus);
            if (hasPermission) {
                return next();
            } else {
                const errorMessage = resp.getError('orderStatus', newStatus);
                if (errorMessage) return res.send(resp.getRes(errorMessage));
                return res.send(resp.getRes(resp.getError('orderStatus', 'badAction')));
            }
        } else {
            return res.send(resp.getRes(resp.getError('permission', 'unknownUser')));
        }
    } else {
        return res.send(resp.getRes(resp.getError('orderStatus', 'unknownAction')));
    }
}
