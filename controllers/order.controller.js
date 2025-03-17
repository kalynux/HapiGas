import { COLLECTION } from '../constants/db.constant.js';
import successCode from '../constants/success.constant.js';
import DBManager from '../managers/db.manager.js';
import PermisionManager from '../managers/perm.manager.js';
import { Common } from '../services/common.service.js';
import { OrderService } from '../services/order.service.js';
import { Resp } from '../services/response.service.js';

const perm = new PermisionManager();
const dbManager = new DBManager();
const resp = new Resp();
const common = new Common();
const restrictions = { __v: 0, userId: 0, user: 0 };

export async function addOrdersEnd(req, res, next) {
    const order = new OrderService();
    order.addOrders({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function updateOrdersEnd(req, res, next) {
    const order = new OrderService();
    order.updateOrders({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function deleteOrdersEnd(req, res, next) {
    const order = new OrderService();
    order.deleteOrders({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getMyOrdersEnd(req, res, next) {
    // use by users
    const order = new OrderService();
    order.getMyOrders({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getMyOrderHistoryEnd(req, res, next) {
    // use by users
    const order = new OrderService();
    order.getMyOrderHistory({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getStoreOrdersEnd(req, res, next) {
    // use by stores
    const order = new OrderService();
    order.getStoreOrders({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getStoreOrderHistoryEnd(req, res, next) {
    // use by stores
    const order = new OrderService();
    order.getStoreOrderHistory({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getAgentOrdersEnd(req, res, next) {
    // use by stores
    const order = new OrderService();
    order.getAgentOrders({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getAgentOrderHistoryEnd(req, res, next) {
    // use by stores
    const order = new OrderService();
    order.getAgentOrderHistory({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function changeOrderStatusEnd(req, res, next) {
    const order = new OrderService();
    order.changeOrderStatus({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getTotalAmountForStoreEnd(req, res, next) {
    const order = new OrderService();
    order.getTotalAmountForStore({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getTotalAmountForAgentEnd(req, res, next) {
    const order = new OrderService();
    order.getTotalAmountForAgent({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getAllOrdersEnd(req, res, next) {
    const order = new OrderService();
    order.getAllOrders({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
};

export async function countOrdersEnd(req, res, next) {
    const order = new OrderService();
    order.countOrders({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
};

// ------------------------------------
// ------------------------------------
// ------------------------------------

export async function reAssignOrderEnd(req, res, next) {
    const order = new OrderService();
    order.reAssignOrder({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
};
