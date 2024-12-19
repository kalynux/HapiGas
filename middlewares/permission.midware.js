import { ROLE } from '../constants/db.constant.js';
import PermisionManager from '../managers/perm.manager.js';
import { AgentService } from '../services/agent.service.js';
import { HotelService } from '../services/hotel.service.js';
import { Resp } from '../services/response.service.js';
import futureRoles from '../future-role-setup.json' assert { type: 'json' };

const resp = new Resp();
const perm = new PermisionManager();

export function permissionChecker(req, res, next) {
    if (req.body.backAction) {
        const backAction = req.body.backAction;
        // is know or unknow user
        if (req.authInfo) {
            const { role: userRole, userId, agentId, hotelId } = req.authInfo;
            if (backAction === 'add_residence' || backAction === 'update_residence') {
                if (perm.canRoleAddResidence(userRole)) {
                    if (userRole === ROLE.HOTEL) {
                        const hotelService = new HotelService();
                        if (hotelService.hasActivePlan(hotelId)) {
                            return next();
                        } else {
                            req.body.params = { ...req.body.params, canPublish: false };
                            return next();
                        }
                    } else if (userRole === ROLE.AGENT) {
                        const agentService = new AgentService();
                        if (agentService.hasCredit(agentId)) {
                            return next();
                        } else {
                            req.body.params = { ...req.body.params, canPublish: false };
                            return next();
                        }
                    } else {
                        return next();
                    }
                } else {
                    return res.send(resp.getRes(resp.getError('permission', 'addResidence')));
                }
            } else if (backAction.includes('update_residence_')) {
                if (perm.canRoleChangeResidenceState(userRole, backAction)) {
                    if (userRole === ROLE.HOTEL) {
                        const hotelService = new HotelService();
                        if (hotelService.hasActivePlan(hotelId)) {
                            return next();
                        } else {
                            req.body.params = { ...req.body.params, canPublish: false };
                            return next();
                        }
                    } else if (userRole === ROLE.AGENT) {
                        const agentService = new AgentService();
                        if (agentService.hasCredit(agentId)) {
                            return next();
                        } else {
                            req.body.params = { ...req.body.params, canPublish: false };
                            return next();
                        }
                    } else {
                        return next();
                    }
                } else {
                    return res.send(
                        resp.getRes(resp.getError('permission', 'updateResidenceState'))
                    );
                }
            } else {
                return res.send(resp.getRes(resp.getError('permission', 'badAction')));
            }
        } else {
            return res.send(resp.getRes(resp.getError('permission', 'unknownUser')));
        }
    } else {
        return res.send(resp.getRes(resp.getError('permission', 'unknownAction')));
    }
}

export function checkPermissions(req, res, next) {
    if (req.body.backAction) {
        const backAction = req.body.backAction;
        if (req.authInfo) {
            const { role: userRole, userId, agentId, hotelId, type } = req.authInfo;
            console.log(futureRoles);
            console.log(req.authInfo);
            const userBackActions = futureRoles[type][userRole]['privileges'];
            if (userBackActions.includes(backAction)) {
                return next();
            } else {
                const errorMessage = resp.getRes(resp.getError('permission', backAction));
                if (errorMessage) return res.send(errorMessage);
                return res.send(resp.getRes(resp.getError('permission', 'badAction')));
            }
        } else {
            return res.send(resp.getRes(resp.getError('permission', 'unknownUser')));
        }
    } else {
        return res.send(resp.getRes(resp.getError('permission', 'unknownAction')));
    }
}
