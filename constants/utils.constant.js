export const tokenExpireIn = '32d';
export const accessTokenExpireIn = '1h';
export const tokenCookieProps = {
    httpOnly: true,
    domain: 'localhost',
    path: '/',
    sameSite: 'strict',
    secure: true,
};

export const notiConst = {
    insuficientCredits:
        'You do not have enough credits. \nYour residences will be unpublished. Please recharge your account ',
    lowCredits: 'You balance is lower than normal. \nPlease recharge your account.',
};
