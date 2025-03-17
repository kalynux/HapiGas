import { BottleService } from '../services/bottle.service.js';

export async function getBottleByIdEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.getBottleById({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function addBottlesEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.addBottles({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function updateBottleEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.updateBottles({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function deleteBottlesEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.deleteBottles({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function reAddBottlesEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.reAddBottles({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getBottlesEnd(req, res, next) {
    const bottle = new BottleService();
    bottle.getBottles({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getMyBottlesEnd(req, res, next) {
    // use by users
    const bottle = new BottleService();
    bottle.getMyBottles({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function addUserBottleEnd(req, res, next) {
    // use by users
    const bottle = new BottleService();
    bottle.addUserBottle({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function deleteUserBottleEnd(req, res, next) {
    // use by users
    const bottle = new BottleService();
    bottle.deleteUserBottle({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

// export async function getStoreBottlesEnd(req, res, next) {
//     // use by stores
//     const bottle = new BottleService();
//     bottle.getStoreBottles({ req, res }).then((response) => {
//         res.send(response);
//     });
// }

// export async function addStoreBottleEnd(req, res, next) {
//     // use by stores
//     const bottle = new BottleService();
//     bottle.addStoreBottle({ req, res }).then((response) => {
//         res.send(response);
//     });
// }

// export async function updateStoreBottleQuantityEnd(req, res, next) {
//     // use by stores
//     const bottle = new BottleService();
//     bottle.updateStoreBottleQuantity({ req, res }).then((response) => {
//         res.send(response);
//     });
// }

// export async function updateStoreBottleEnd(req, res, next) {
//     // use by stores
//     const bottle = new BottleService();
//     bottle.updateStoreBottle({ req, res }).then((response) => {
//         res.send(response);
//     });
// }

// export async function deleteStoreBottleEnd(req, res, next) {
//     // use by stores
//     const bottle = new BottleService();
//     bottle.deleteStoreBottle({ req, res }).then((response) => {
//         res.send(response);
//     });
// }

