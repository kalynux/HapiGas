import { StoreService } from '../services/store.service.js';

export async function addStoreEnd(req, res, next) {
    const store = new StoreService();
    store.addStore({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function updateStoreProfileEnd(req, res, next) {
    const store = new StoreService();
    store.updateStoreProfile({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getAllStoresEnd(req, res, next) {
    const store = new StoreService();
    store.getAllStores({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getStoreInfoEnd(req, res, next) {
    const store = new StoreService();
    store.getStoreInfo({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getStoreProfileEnd(req, res, next) {
    const store = new StoreService();
    store.getStoreProfile({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function addBottleToStoreEnd(req, res, next) {
    const store = new StoreService();
    store.addBottleToStore({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function updateBottleQuantityEnd(req, res, next) {
    const store = new StoreService();
    store.updateBottleQuantity({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function updateAllBottlesEnd(req, res, next) {
    const store = new StoreService();
    store.updateAllBottles({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function deleteBottleFromStoreEnd(req, res, next) {
    const store = new StoreService();
    store.deleteBottleFromStore({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getStoreBottlesEnd(req, res, next) {
    const store = new StoreService();
    store.getStoreBottles({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function addAssistantToStoreEnd(req, res, next) {
    const store = new StoreService();
    console.log({ BACK_ACTION: req.body.backAction });
    console.log({ ASSISTANT_DATA: req.cleanData });
    // return res.send({ ASSISTANT_DATA: req.cleanData, ASSISTANT_DATA: req.cleanData })
    store.addAssistantToStore({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function deleteAssitantFromStoreEnd(req, res, next) {
    const store = new StoreService();
    store.deleteAssitantFromStore({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getStoreAssistantsEnd(req, res, next) {
    const store = new StoreService();
    store.getStoreAssistants({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function requestAgentInStoreEnd(req, res, next) {
    const store = new StoreService();
    store.requestAgentInStore({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getStoresAgentsLinksEnd(req, res, next) {
    const store = new StoreService();
    store.getStoresAgentsLinks({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getStoresAdminsEnd(req, res, next) {
    const store = new StoreService();
    store.getStoresAdmins({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function changeAgentStatusInStoreEnd(req, res, next) {
    const store = new StoreService();
    store.changeAgentStatusInStore({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

