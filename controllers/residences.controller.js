import { COLLECTION, FEETYPE } from '../constants/db.constant.js';
import successCode from '../constants/success.constant.js';
import DBManager from '../managers/db.manager.js';
import PermisionManager from '../managers/perm.manager.js';
import { Common } from '../services/common.service.js';
import { ResiService } from '../services/residence.service.js';
import { Resp } from '../services/response.service.js';
import { getUserCredits } from './user.controller.js';

const perm = new PermisionManager();
const dbManager = new DBManager();
const resp = new Resp();
const common = new Common();
const restrictions = { __v: 0, userId: 0, user: 0 };

export async function addResidenceEnd(req, res, next) {
    const resi = new ResiService();
    resi[req.body.backAction]({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateResidenceEnd(req, res, next) {
    const resi = new ResiService();
    resi[req.body.backAction]({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteResidencesEnd(req, res, next) {
    const resi = new ResiService();
    resi[req.body.backAction]({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateResidenceStateEnd(req, res, next) {
    const action = req.body.backAction;
    const resi = new ResiService();
    if (action === 'update_residence_active_state') {
        resi.updateActiveState({ req, res }).then((response) => {
            res.send(response);
        });
    } else if (action === 'update_residence_publish_state') {
        resi.updatePublishState({ req, res }).then((response) => {
            res.send(response);
        });
    }
}

// getters

export async function getResidenceEnd(req, res, next) {
    const resi = new ResiService();
    resi.getResidenceById({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getEntResidencesEnd(req, res, next) {
    // get the residence base on the privateId or agentId called by :
    /*
    -users who want to see the residence of a private person or and an agent
    -and agent manager whow want to see the residence of the company
    ...
     */

    const resi = new ResiService();
    resi.getAgentPrivateResidences({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getMyResidencesEnd(req, res, next) {
    // get the residence base on userId called by :
    /*
    -the owner of the residence (a private person or a agent)
    ...
     */

    const resi = new ResiService();
    resi.getMyResidences({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getResidencesEnd(req, res, next) {
    const resi = new ResiService();
    resi.getResidences({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function countResidencesEnd(req, res, next) {
    const resi = new ResiService();
    resi.count({ req, res }).then((response) => {
        res.send(response);
    });
}

// checkers
