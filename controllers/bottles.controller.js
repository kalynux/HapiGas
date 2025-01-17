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

export async function newBottleEnd(req, res, next) {
    const resi = new ResiService();
    resi[req.body.backAction]({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateBottleEnd(req, res, next) {
    const resi = new ResiService();
    resi[req.body.backAction]({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteBottlesEnd(req, res, next) {
    const resi = new ResiService();
    resi[req.body.backAction]({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function changeBottleStateEnd(req, res, next) {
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

export async function viewBottlesEnd(req, res, next) {
    const resi = new ResiService();
    resi.getResidenceById({ req, res }).then((response) => {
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
