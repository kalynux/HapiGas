import { COMMISSION } from "../constants/commision.constant.js";
import { COLLECTION } from "../constants/db.constant.js";
import successCode from "../constants/success.constant.js";
import exRate from "../managers/currency.manager.js";
import DBManager from "../managers/db.manager.js";
import notification from "../managers/notification.manager.js";
import PermisionManager from "../managers/perm.manager.js";
import Utility from "../utils/util.js";
import { getUserCredits, updateAgentCredits } from "./user.controller.js";
import { updateResidenceStateEnd } from "./residences.controller.js";
import { Resp } from "../services/response.service.js";

const dbManager = new DBManager()
const utils = new Utility()
const resp = new Resp()
const perm = new PermisionManager()
const restrictions = { __v: 0 }

export async function getUserContactsEnd(req, res, next) {
    const { residenceId, agentId, contactOwner } = req.body.params;
    let getContacts = null
    if (req.authInfo && req.authInfo.userId) {
        res.local.savedAction = await saveContactAction(req, res, next)
    }

    if (!!contactOwner) {
        getContacts = await dbManager.getOne({ modelName: COLLECTION.RESIDENCES, filters: { _id: residenceId }, restrictions: { owner: 1 } })
    } else {
        // const agentContacts = await dbManager.getOne({ modelName: COLLECTION.AGENT, filters: { _id: agentId }, restrictions: { phone: 1, whatsapp: 1, facebook: 1 } })
        getContacts = await dbManager.getOne({ modelName: COLLECTION.AGENT, filters: { _id: agentId }, restrictions: { ...restrictions, user: 0, credits: 0 } })
        // const agentContacts = await dbManager.getOne({ modelName: COLLECTION.AGENT, filters: { user: agentId }, restrictions: { ...restrictions, user: 0 } })
    }

    if (getContacts.status === "error" || !!!getContacts.data) return res.send(resp.getRes(resp.setCustomRes({response: { error: getContacts.data, local: res.local }, message: resp.getError()})))
    res.send(resp.getRes(resp.setCustomRes({message: res.local, response: getContacts.data})))
}

export async function saveContactAction(req, res, next) {
    const { residenceId, agentId: contactingAGENT, contactOwner: hasAnotherOwner, contactMethod: contactMedium } = req.body.params;
    const { userId: contactingUser } = req.authInfo
    const feeApplied = req.feeInformations

    const data = { residenceId, contactingAGENT, contactingUser, hasAnotherOwner, contactMedium, feeApplied }

    const savedAction = await dbManager.save({ modelName: COLLECTION.CONTACT_FEES, data })

    if (savedAction.status === "error" || !!!savedAction.data) return resp.getRes(resp.setCustomRes({response: savedAction.data, message: resp.getError()}))
    return resp.getRes(savedAction)
}

export async function applyCommission(req, res, next) {
    res.local = {}
    const { agentId, residenceId, contactMethod } = req.body.params;
    if (!contactMethod || !agentId) return res.send(resp.getRes(resp.setCustomRes({response: "contact method and agentId must be provided", message: resp.getError('request', 'noData')})))
    const userCredits = getUserCredits({ agentId })
    if (userCredits === false) { res.local.getCredit = resp.getRes(resp.setCustomRes({response: userCredits, message: resp.getError()})) }

    // apply percentage fee
    const productPrice = await dbManager.getOne({ modelName: COLLECTION.RESIDENCES, filters: { _id: residenceId }, restrictions: { price: 1, priceUnit: 1 } })
    if (productPrice.status === "error" || !!!productPrice.data) { res.local.priceError = resp.getRes(resp.setCustomRes({response: productPrice.data, message: resp.getError()})) }
    const { price, priceUnit } = productPrice.data
    const commissionFee = COMMISSION[contactMethod]
    if (utils.isEmpty(commissionFee)) { res.local.inValidMethod = resp.getRes(resp.setCustomRes({response: "Please provide a correct contact method", message: resp.getError()})) }
    const feeToApply = price * commissionFee.percent

    // let creditToApply = await exRate.getCredits(feeToApply, priceUnit)
    let creditToApply = await exRate.getCredits(feeToApply, "XAF")
    // check if credit does not exceed the max
    if (creditToApply > commissionFee.max) {
        creditToApply = commissionFee.max
    }

    // apply the fee
    const updatedCredits = await updateAgentCredits({ params: { agentId }, credits: creditToApply, action: "decrement" })
    if (updatedCredits === false) { res.local.updatedCredit = resp.getRes(resp.getError()) }

    // gather transaction information
    const feeApplied = {
        amount: feeToApply,
        currency: priceUnit,
        credits: creditToApply
    }

    req.feeInformations = feeApplied

    // check if user still has enough credits
    if (!perm.isEnoughCredits(updatedCredits.credits)) {
        console.log("in Insuficient credits", updatedCredits)

        const updateResidences = await dbManager.update({ modelName: COLLECTION.RESIDENCES, filters: { agentId }, updateData: { publish: 0 }, restrictions })
        // const updateResidences = await dbManager.update({ modelName: COLLECTION.RESIDENCES, filters: { userId: agentId }, updateData: { publish: 0 }, restrictions })

        if (updateResidences.status === "error" || !!!updateResidences.data) {
            res.local = {
                ...res.local,
                isResidencePublished: undefined,
                residencestate: undefined,
                updateResidences,
                error: "true",
                errorReason: resp.getError()
            }
        } else {
            res.local = {
                ...res.local,
                isResidencePublished: updateResidences.data[0].publish ? true : false,
                updateResidences,
                updateResidencesMessage: updateResidences.data[0].publish ? `Your residences has been ${successCode.published.message}` : `Oops! Your residences has NOT been ${successCode.published.message}`,
            }
        }

        // send notification to agent about his credits state
        const message = await notification.getMessage({ reason: "insuficientCredits", sendTo: !updatedCredits.name ? { user: updatedCredits.name } : { id: updatedCredits.user } })
        notification.sendHttpSMS({ message })
    }

    if (!perm.isNormalCreditsState(updatedCredits.credits)) {
        const message = await notification.getMessage({ reason: "lowCredits", sendTo: !updatedCredits.name ? { user: updatedCredits.name } : { id: updatedCredits.user } })
        notification.sendHttpSMS({ message })
    }

    next()
}
