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
            const { userId, role, storeId } = req.authInfo;
            const details = req.cleanTicketData;

            try {
                if (details.status && ([TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED]).includes(details.status)) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Cannot create ticket with status as resolved or closed')));
                }

                if (role === ROLE.USER || role === ROLE.DELIVERY_AGENT) {
                    details.status = undefined;
                    details.priority = undefined;
                    details.assignedTo = undefined;
                    details.assignedRole = undefined;
                } else if (role === ROLE.ADMIN || role === ROLE.ASSISTANT) {
                    details.agencyId = storeId;
                }

                const ticketCode = (this.utils.generateRandomString({ type: 'alphaNumeric', length: 9 })).toUpperCase();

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
                error.message = `Error in addTicket: ${error.message}`;
                reject(error);
            }
        });
    }

    getTicketById({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { ticketId } = req.body.params;

                const { data: tickets, status: fetchStatus } = await this.db.getOneWithRefs({
                    modelName: COLLECTION.TICKETS,
                    filters: { _id: ticketId },
                    refs: [
                        { path: 'userInfo', select: 'firstName lastName email primaryPhone role' },
                        { path: 'assignedToInfo', select: 'firstName lastName email primaryPhone role' },
                    ]
                });

                if (fetchStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, tickets)));
                }

                // Return success response with the updated ticket
                return resolve(this.resp.getRes(tickets));
            } catch (error) {
                error.message = `Error in getTicketById: ${error.message}`;
                reject(error);
            }

        });
    }

    getTicketByCode({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role, storeId } = req.authInfo;
                const { ticketCode } = req.body.params;

                const { data: tickets, status: fetchStatus } = await this.db.getOneWithRefs({
                    modelName: COLLECTION.TICKETS,
                    filters: { conditions: { ticketCode: { contains: ticketCode } }, agencyId: storeId },
                    refs: [
                        { path: 'userInfo', select: 'firstName lastName email primaryPhone role' },
                        { path: 'assignedToInfo', select: 'firstName lastName email primaryPhone role' },
                    ]
                });

                if (fetchStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, tickets)));
                }

                // Return success response with the updated ticket
                return resolve(this.resp.getRes(tickets));
            } catch (error) {
                error.message = `Error in getTicketByCode: ${error.message}`;
                reject(error);
            }
        });
    }

    getMyTickets({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo; // Authenticated user ID
            const { status, priority } = req.body.params; // Optional filters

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
                error.message = `Error in getMyTickets: ${error.message}`;
                reject(error);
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
                error.message = `Error in getStoreTickets: ${error.message}`;
                reject(error);
            }
        });
    }

    // updateTicket({ req, res }) {
    //     return new Promise(async (resolve, reject) => {
    //         const { userId, role, storeId } = req.authInfo; // Authenticated user ID
    //         const { ticketId, subject, description, assignedTo, assignedRole, status, priority, updateNotes: notes } = req.cleanTicketData; // Ticket details to update

    //         try {
    //             // make sure there is a note when role is not user updating ticket
    //             if (role !== ROLE.USER && !!!notes) {
    //                 return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Update notes are required')));
    //             }


    //             const { data: existingTicket, status: fetchStatus } = await this.db.getOne({
    //                 modelName: COLLECTION.TICKETS,
    //                 filters: { _id: ticketId },
    //                 restrictions: this.restrictions,
    //             });

    //             if (fetchStatus === 'error') {
    //                 return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, existingTicket)));
    //             }

    //             const { assignedTo: existingAssignedTo, agencyId: existingAgencyId, storeId: existingStoreId, userId: existingUserId, } = existingTicket;

    //             const canUpdate = {
    //                 [ROLE.ADMIN]: existingAgencyId.toString() === storeId.toString() && existingUserId.toString() === userId.toString() ? { subject, description, assignedTo, assignedRole, status, priority } : existingAgencyId.toString() === storeId.toString() ? { assignedTo, assignedRole, status, priority } : {},
    //                 [ROLE.SUPER_ADMIN]: existingUserId.toString() === userId.toString() ? { subject, description, assignedTo, assignedRole, status, priority } : {},
    //                 [ROLE.SUPER_ASSISTANT]: existingAssignedTo.toString() === userId.toString() ? { status } : existingUserId.toString() === userId.toString() && existingTicket.status === TICKET_STATUS.ON_HOLD ? { priority } : existingUserId.toString() === userId.toString() && existingTicket.status === TICKET_STATUS.OPEN ? { subject, description } : {},
    //                 [ROLE.ASSISTANT]: existingAgencyId.toString() === storeId.toString() && existingAssignedTo.toString() === userId.toString() ? { status } : existingAgencyId.toString() === storeId.toString() && existingUserId.toString() === userId.toString() ? { subject, description, status, priority } : {},
    //                 [ROLE.DELIVERY_AGENT]: existingAssignedTo.toString() === userId.toString() ? { status } : existingUserId.toString() === userId.toString() && existingTicket.status === TICKET_STATUS.OPEN ? { subject, description } : undefined,
    //                 [ROLE.USER]: existingUserId.toString() === userId.toString() && existingTicket.status === TICKET_STATUS.OPEN ? { subject, description } : {},
    //             }

    //             const updateNotes = JSON.stringify({
    //                 notes,
    //                 updateData: {
    //                     subject,
    //                     description,
    //                     assignedTo,
    //                     assignedRole,
    //                     status,
    //                     priority,
    //                 },
    //                 timestamp: new Date(),
    //                 updatedBy: userId,
    //                 role,
    //             })

    //             console.log(role)

    //             console.log(existingTicket.userId === userId)
    //             console.log(existingTicket.status === TICKET_STATUS.OPEN)

    //             console.log(canUpdate[role])

    //             // Update the ticket in the database
    //             const { data: updatedTicket, status: updateStatus } = await this.db.updateOne({
    //                 modelName: COLLECTION.TICKETS,
    //                 filters: { _id: ticketId },
    //                 updateData: { ...canUpdate[role], conditions: { updateNotes: { push: updateNotes } } },
    //                 restrictions: this.restrictions,
    //             });

    //             if (updateStatus === 'error') {
    //                 return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedTicket)));
    //             }

    //             // Return success response with the updated ticket
    //             return resolve(this.resp.setCustomRes({
    //                 response: this.resp.getRes(updatedTicket),
    //                 message: 'Ticket updated successfully',
    //                 field: 'info',
    //             }));
    //         } catch (error) {
    //             error.message = `Error in updateTicket: ${error.message}`;
    //             reject(error);
    //         }
    //     });
    // }

    updateTicket({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo; // Authenticated user ID
            const { ticketId, subject, description, assignedTo, assignedRole, status, priority, updateNotes: notes } = req.cleanTicketData; // Ticket details to update

            try {
                // make sure there is a note when role is not user updating ticket
                if (role !== ROLE.USER && !!!notes) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Update notes are required')));
                }

                const { data: existingTicket, status: fetchStatus } = await this.db.getOne({
                    modelName: COLLECTION.TICKETS,
                    filters: { _id: ticketId },
                    restrictions: this.restrictions,
                });

                if (fetchStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, existingTicket)));
                }

                const {
                    assignedTo: existingAssignedTo,
                    agencyId: existingAgencyId,
                    storeId: existingStoreId,
                    userId: existingUserId,
                } = existingTicket || {};

                const canUpdate = {
                    [ROLE.ADMIN]:
                        existingAgencyId && storeId && existingUserId && userId &&
                            existingAgencyId.toString() === storeId.toString() &&
                            existingUserId.toString() === userId.toString()
                            ? { subject, description, assignedTo, assignedRole, status, priority }
                            : (existingAgencyId && storeId && existingAgencyId.toString() === storeId.toString())
                                ? { assignedTo, assignedRole, status, priority }
                                : {},

                    [ROLE.SUPER_ADMIN]:
                        existingUserId && userId && existingUserId.toString() === userId.toString()
                            ? { subject, description, assignedTo, assignedRole, status, priority }
                            : {},

                    [ROLE.SUPER_ASSISTANT]:
                        existingAssignedTo && userId && existingAssignedTo.toString() === userId.toString()
                            ? { status }
                            : (existingUserId && userId && existingUserId.toString() === userId.toString() && existingTicket.status === TICKET_STATUS.ON_HOLD)
                                ? { priority }
                                : (existingUserId && userId && existingUserId.toString() === userId.toString() && existingTicket.status === TICKET_STATUS.OPEN)
                                    ? { subject, description }
                                    : {},

                    [ROLE.ASSISTANT]:
                        existingAgencyId && storeId && existingAssignedTo && userId &&
                            existingAgencyId.toString() === storeId.toString() &&
                            existingAssignedTo.toString() === userId.toString()
                            ? { status }
                            : (existingAgencyId && storeId && existingUserId && userId &&
                                existingAgencyId.toString() === storeId.toString() &&
                                existingUserId.toString() === userId.toString())
                                ? { subject, description, status, priority }
                                : {},

                    [ROLE.DELIVERY_AGENT]:
                        existingAssignedTo && userId && existingAssignedTo.toString() === userId.toString()
                            ? { status }
                            : (existingUserId && userId &&
                                existingUserId.toString() === userId.toString() &&
                                existingTicket.status === TICKET_STATUS.OPEN)
                                ? { subject, description }
                                : undefined,

                    [ROLE.USER]:
                        existingUserId && userId &&
                            existingUserId.toString() === userId.toString() &&
                            existingTicket.status === TICKET_STATUS.OPEN
                            ? { subject, description }
                            : {},
                }

                console.log({ canUpdate: canUpdate[role] })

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
                error.message = `Error in updateTicket: ${error.message}`;
                reject(error);
            }
        });
    }

}
