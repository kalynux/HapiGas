import { COLLECTION } from '../constants/db.constant.js';
import successCode from '../constants/success.constant.js';
import DBManager from '../managers/db.manager.js';
import PermisionManager from '../managers/perm.manager.js';
import { Common } from '../services/common.service.js';
import { BottleService } from '../services/bottle.service.js';
import { Resp } from '../services/response.service.js';

const perm = new PermisionManager();
const dbManager = new DBManager();
const resp = new Resp();
const common = new Common();
const restrictions = { __v: 0, userId: 0, user: 0 };

export async function getBottleByIdEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.getBottleById({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function addBottlesEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.addBottles({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateBottleEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.updateBottles({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteBottlesEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.deleteBottles({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function reAddBottlesEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.reAddBottles({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getBottlesEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.getBottles({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getMyBottlesEnd(req, res, next) {
    // use by users
    const bottle = new BottleService();
    bottle.getMyBottles({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function addUserBottleEnd(req, res, next) {
    // use by users
    const bottle = new BottleService();
    bottle.addUserBottle({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteUserBottleEnd(req, res, next) {
    // use by users
    const bottle = new BottleService();
    bottle.deleteUserBottle({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getStoreBottlesEnd(req, res, next) {
    // use by stores
    const bottle = new BottleService();
    bottle.getStoreBottles({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function addStoreBottleEnd(req, res, next) {
    // use by stores
    const bottle = new BottleService();
    bottle.addStoreBottle({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateStoreBottleQuantityEnd(req, res, next) {
    // use by stores
    const bottle = new BottleService();
    bottle.updateStoreBottleQuantity({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateStoreBottleEnd(req, res, next) {
    // use by stores
    const bottle = new BottleService();
    bottle.updateStoreBottle({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteStoreBottleEnd(req, res, next) {
    // use by stores
    const bottle = new BottleService();
    bottle.deleteStoreBottle({ req, res }).then((response) => {
        res.send(response);
    });
}

