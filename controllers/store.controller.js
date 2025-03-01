import { COLLECTION } from '../constants/db.constant.js';
import successCode from '../constants/success.constant.js';
import DBManager from '../managers/db.manager.js';
import PermisionManager from '../managers/perm.manager.js';
import { Common } from '../services/common.service.js';
import { StoreService } from '../services/store.service.js';
import { Resp } from '../services/response.service.js';

const perm = new PermisionManager();
const dbManager = new DBManager();
const resp = new Resp();
const common = new Common();
const restrictions = { __v: 0, userId: 0, user: 0 };

export async function getStoreByIdEnd(req, res, next) {
    const store = new StoreService();
    store.getStoreById({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function addStoresEnd(req, res, next) {
    const store = new StoreService();
    store.addStores({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateStoreEnd(req, res, next) {
    const store = new StoreService();
    store.updateStores({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteStoresEnd(req, res, next) {
    const store = new StoreService();
    store.deleteStores({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function reAddStoresEnd(req, res, next) {
    const store = new StoreService();
    store.reAddStores({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getStoresEnd(req, res, next) {
    const store = new StoreService();
    store.getStores({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getMyStoresEnd(req, res, next) {
    // use by users
    const store = new StoreService();
    store.getMyStores({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function addUserStoreEnd(req, res, next) {
    // use by users
    const store = new StoreService();
    store.addUserStore({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteUserStoreEnd(req, res, next) {
    // use by users
    const store = new StoreService();
    store.deleteUserStore({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getStoreStoresEnd(req, res, next) {
    // use by stores
    const store = new StoreService();
    store.getStoreStores({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function addStoreStoreEnd(req, res, next) {
    // use by stores
    const store = new StoreService();
    store.addStoreStore({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateStoreStoreQuantityEnd(req, res, next) {
    // use by stores
    const store = new StoreService();
    store.updateStoreStoreQuantity({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateStoreStoreEnd(req, res, next) {
    // use by stores
    const store = new StoreService();
    store.updateStoreStore({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteStoreStoreEnd(req, res, next) {
    // use by stores
    const store = new StoreService();
    store.deleteStoreStore({ req, res }).then((response) => {
        res.send(response);
    });
}

