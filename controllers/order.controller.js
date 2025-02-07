import { COLLECTION, FEETYPE } from '../constants/db.constant.js';
import successCode from '../constants/success.constant.js';
import DBManager from '../managers/db.manager.js';
import PermisionManager from '../managers/perm.manager.js';
import { Common } from '../services/common.service.js';
import { OrderService } from '../services/order.service.js';
import { Resp } from '../services/response.service.js';
import { getUserCredits } from './user.controller.js';

const perm = new PermisionManager();
const dbManager = new DBManager();
const resp = new Resp();
const common = new Common();
const restrictions = { __v: 0, userId: 0, user: 0 };

export async function newOrderEnd(req, res, next) {
    const order = new OrderService();
    order.addOrders({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateOrderEnd(req, res, next) {
    const order = new OrderService();
    order.updateOrders({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteOrdersEnd(req, res, next) {
    const order = new OrderService();
    order.deleteOrders({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function reAddOrdersEnd(req, res, next) {
    const order = new OrderService();
    order.reAddOrders({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getOrdersEnd(req, res, next) {
    const order = new OrderService();
    order.getOrders({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getMyOrdersEnd(req, res, next) {
    // use by users
    const order = new OrderService();
    order.getMyOrders({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function addUserOrderEnd(req, res, next) {
    // use by users
    const order = new OrderService();
    order.addUserOrder({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteUserOrderEnd(req, res, next) {
    // use by users
    const order = new OrderService();
    order.deleteUserOrder({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function getStoreOrdersEnd(req, res, next) {
    // use by stores
    const order = new OrderService();
    order.getStoreOrders({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function addStoreOrderEnd(req, res, next) {
    // use by stores
    const order = new OrderService();
    order.addStoreOrder({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateStoreOrderQuantityEnd(req, res, next) {
    // use by stores
    const order = new OrderService();
    order.updateStoreOrderQuantity({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateStoreOrderEnd(req, res, next) {
    // use by stores
    const order = new OrderService();
    order.updateStoreOrder({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function deleteStoreOrderEnd(req, res, next) {
    // use by stores
    const order = new OrderService();
    order.deleteStoreOrder({ req, res }).then((response) => {
        res.send(response);
    });
}

// ------------------------------------
// ------------------------------------
// ------------------------------------

export async function changeOrderStateEnd(req, res, next) {
    const action = req.body.backAction;
    const order = new OrderService();
    if (action === 'update_residence_active_state') {
        order.updateActiveState({ req, res }).then((response) => {
            res.send(response);
        });
    } else if (action === 'update_residence_publish_state') {
        order.updatePublishState({ req, res }).then((response) => {
            res.send(response);
        });
    }
}

// getters

export async function viewOrdersEnd(req, res, next) {
    const order = new OrderService();
    order.getResidenceById({ req, res }).then((response) => {
        res.send(response);
    });
}



export async function countResidencesEnd(req, res, next) {
    const order = new OrderService();
    order.count({ req, res }).then((response) => {
        res.send(response);
    });
}

// checkers
