import successCode from "../constants/success.constant";

export class Payment {
    constructor(){}
    
    getPaymentStatusRes(data) {
        if (!data) return 'undefined';
        if (data === 'PENDING') return successCode.paymentPending;
        if (data === 'SUCCESS') return successCode.paymentSuccess;
        if (data === 'FAILED') return successCode.paymentFailed;
    }
}
