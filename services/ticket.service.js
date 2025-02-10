import { COLLECTION, ROLE, TICKET_STATUS } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';

export class TicketService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0, assignedRole: 0, updateNotes: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
        this.assignedRole = [ROLE.ASSISTANT, ROLE.ADMIN]
    }

    addTicket({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role } = req.authInfo; // Authenticated user ID
            const details = req.cleanTicketData; // Ticket details

            try {
                if (role === ROLE.USER || role === ROLE.DELIVERY_AGENT) {
                    details.status = undefined;
                    details.priority = undefined;
                    details.assignedTo = undefined;
                    details.assignedRole = undefined;
                }

                const ticketCode = details.agencyId.toString() + '_' + (this.utils.generateRandomString({ type: 'character', length: 9 })).toUpperCase()

                // Save the ticket to the database
                const { data: savedTicket, status: saveStatus } = await this.db.save({
                    modelName: COLLECTION.TICKETS,
                    data: { ...details, userId, userRole: role, ticketCode },
                    restrictions: this.restrictions,
                });

                if (saveStatus === 'error' || !!!savedTicket) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedTicket)));
                }

                // Return success response with the created ticket
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(savedTicket),
                    message: 'Ticket created successfully',
                    field: 'info',
                }));
            } catch (error) {
                console.error('Error in addTicket:', error.message);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Failed to create ticket")));
            }
        });
    }

    getTicketById({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { ticketId } = req.body.params;

            const { data: tickets, status: fetchStatus } = await this.db.findOne({
                modelName: COLLECTION.TICKETS,
                filters: { _id: ticketId },
            });

            if (fetchStatus === 'error') {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, tickets)));
            }

            // Return success response with the updated ticket
            return resolve(this.resp.getRes(tickets));
        });
    }

    getTicketByCode({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo; // Authenticated user ID
            const { ticketCode: code } = req.body.params;

            const ticketCode = storeId.toString() + '_' + code;

            const { data: tickets, status: fetchStatus } = await this.db.findOne({
                modelName: COLLECTION.TICKETS,
                filters: { ticketCode }
            });

            if (fetchStatus === 'error') {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, tickets)));
            }

            // Return success response with the updated ticket
            return resolve(this.resp.getRes(tickets));
        });
    }

    getMyTickets({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo; // Authenticated user ID
            const { status, priority } = req.body; // Optional filters

            try {
                const filters = {
                    ...(status ? { status } : {}),
                    ...(priority ? { priority } : {}),
                    userId,
                };

                // Fetch tickets from the database
                const { data: tickets, status: ticketStatus } = await this.db.getMany({
                    modelName: COLLECTION.TICKETS,
                    filters,
                    restrictions: this.restrictions,
                });

                if (ticketStatus === 'error' || !tickets) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, tickets)));
                }

                // Return success response with the tickets
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(tickets),
                    message: 'Tickets fetched successfully',
                    field: 'info',
                }));
            } catch (error) {
                console.error('Error in getTickets:', error.message);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }
        });
    }

    getStoreTickets({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo; // Authenticated user ID
            const { status, priority } = req.body; // Optional filters

            try {
                if (storeId === undefined && role !== ROLE.DELIVERY_AGENT) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Store ID is required for this operation')));
                }

                const filters = {
                    ...(status ? { status } : {}),
                    ...(priority ? { priority } : {}),
                    ...(role !== ROLE.DELIVERY_AGENT ? { agencyId: storeId } : {}), // Filter by store ID
                    ...(role === ROLE.ASSISTANT || role === ROLE.SUPER_ASSISTANT || role === ROLE.DELIVERY_AGENT ? { assignedTo: userId } : {}),
                };

                // Fetch tickets from the database
                const { data: tickets, status: ticketStatus } = await this.db.getMany({
                    modelName: COLLECTION.TICKETS,
                    filters,
                    restrictions: this.restrictions,
                });

                if (ticketStatus === 'error' || !tickets) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, tickets)));
                }

                // Return success response with the tickets
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(tickets),
                    message: 'Tickets fetched successfully',
                    field: 'info',
                }));
            } catch (error) {
                console.error('Error in getTickets:', error.message);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }
        });
    }

    updateTicket({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo; // Authenticated user ID
            const { ticketId, subject, description, assignedTo, assignedRole, status, priority, updateNotes: notes } = req.cleanTicketData; // Ticket details to update

            try {
                const { data: existingTicket, status: fetchStatus } = await this.db.findOne({
                    modelName: COLLECTION.TICKETS,
                    filters: { _id: ticketId },
                    restrictions: this.restrictions,
                });

                if (fetchStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, existingTicket)));
                }

                const canUpdate = {
                    [ROLE.ADMIN]: existingTicket.agencyId === storeId && existingTicket.userId === userId ? { subject, description, assignedTo, assignedRole, status, priority } : existingTicket.agencyId === storeId ? { assignedTo, assignedRole, status, priority } : {},
                    [ROLE.SUPER_ADMIN]: existingTicket.userId === userId ? { subject, description, assignedTo, assignedRole, status, priority } : {},
                    [ROLE.SUPER_ASSISTANT]: existingTicket.assignedTo === userId ? { status } : existingTicket.userId === userId && existingTicket.status === TICKET_STATUS.ON_HOLD ? { priority } : existingTicket.userId === userId && existingTicket.status === TICKET_STATUS.OPEN ? { subject, description } : {},
                    [ROLE.ASSISTANT]: existingTicket.agencyId === storeId && existingTicket.assignedTo === userId ? { status } : existingTicket.agencyId === storeId && existingTicket.userId === userId ? { subject, description, status, priority } : {},
                    [ROLE.DELIVERY_AGENT]: existingTicket.assignedTo === userId ? { status } : existingTicket.userId === userId && existingTicket.status === TICKET_STATUS.OPEN ? { subject, description } : undefined,
                    [ROLE.USER]: existingTicket.userId === userId && existingTicket.status === TICKET_STATUS.OPEN ? { subject, description } : {},
                }

                const updateNotes = JSON.stringify({
                    notes,
                    updateData: {
                        subject,
                        description,
                        assignedTo,
                        assignedRole,
                        status,
                        priority,
                    },
                    timestamp: new Date(),
                    updatedBy: userId,
                    role,
                })

                // Update the ticket in the database
                const { data: updatedTicket, status: updateStatus } = await this.db.updateOne({
                    modelName: COLLECTION.TICKETS,
                    filters: { _id: ticketId },
                    updateData: { ...canUpdate[role], conditions: { updateNotes: { push: updateNotes } } },
                    restrictions: this.restrictions,
                });

                if (updateStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedTicket)));
                }

                // Return success response with the updated ticket
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(updatedTicket),
                    message: 'Ticket updated successfully',
                    field: 'info',
                }));
            } catch (error) {
                console.error('Error in updateTicket:', error.message);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }
        });
    }

}
