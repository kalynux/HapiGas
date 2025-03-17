import { COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import { TicketService } from "../services/ticket.service.js";

export async function addTicketEnd(req, res, next) {
    const ticket = new TicketService(req, res);
    return ticket.addTicket({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getTicketByIdEnd(req, res, next) {
    const ticket = new TicketService(req, res);
    return ticket.getTicketById({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getTicketByCodeEnd(req, res, next) {
    const ticket = new TicketService(req, res);
    return ticket.getTicketByCode({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getMyTicketsEnd(req, res, next) {
    const ticket = new TicketService(req, res);
    return ticket.getMyTickets({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getStoreTicketsEnd(req, res, next) {
    const ticket = new TicketService(req, res);
    return ticket.getStoreTickets({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function updateTicketEnd(req, res, next) {
    const ticket = new TicketService(req, res);
    return ticket.updateTicket({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}



