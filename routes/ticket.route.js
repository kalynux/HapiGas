import express from 'express';
import { checkTicketInfo } from '../middlewares/checker.midware.js';
import { authStrictToken } from '../middlewares/auth.midware.js';
import { addTicketEnd, getMyTicketsEnd, getStoreTicketsEnd, getTicketByCodeEnd, getTicketByIdEnd, updateTicketEnd } from "../controllers/ticket.controller.js";
import { checkPermissions } from "../middlewares/permission.midware.js";

const router = express.Router();

router.post('/ticket/new', authStrictToken, checkPermissions, checkTicketInfo, addTicketEnd);
router.post('/ticket/id', authStrictToken, checkPermissions, getTicketByIdEnd);
router.post('/ticket/code', authStrictToken, checkPermissions, getTicketByCodeEnd);
router.post('/ticket/user', authStrictToken, checkPermissions, getMyTicketsEnd);
router.post('/ticket/store', authStrictToken, checkPermissions, getStoreTicketsEnd);
router.post('/ticket/update', authStrictToken, checkPermissions, checkTicketInfo, updateTicketEnd);

export { router as ticketRoute };
