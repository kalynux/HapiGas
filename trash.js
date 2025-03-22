// console.log(req.body.params)
// const { email, phone, password, role, username } = req.body.params;
// if (!phone && !email && !username)
//     return res.send(resp.getRes(resp.getError('auth', 'emptyData')));

// if (email && !validation.isValidEmail(email))
//     return res.send(resp.getRes(resp.getError('userDetails', 'invalidEmail')));
// if (phone && !validation.isValidPhone(phone))
//     return res.send(resp.getRes(resp.getError('userDetails', 'invalidPhone')));
// if (role && !validation.isValidText(role))
//     return res.send(resp.getRes(resp.getError('auth', 'invalidData')));
// if (password && !validation.isValidPassword(password))
//     return res.send(resp.getRes(resp.getError('auth', 'wrongPassword')));
// if (username && !validation.isValidUsername(username))
//     return res.send(resp.getRes(resp.getError('userDetails', 'invalidUsername')));
// if (role && role === ROLE.AGENT) return checkAgentInfo(req, res, next);
// if (role && role === ROLE.HOTEL) return checkHotelInfo(req, res, next);
// next();

// export function checkAgentInfo(req, res, next) {
//     if (!req.body.params.agentInfo)
//         return res.send(resp.getRes(resp.getError('userDetails', 'agentInfo')));
//     const { agentName, facebook, whatsapp, address, description, avatar } =
//         req.body.params.agentInfo;

//     if (agentName && !validation.isValidText(agentName))
//         return res.send(resp.getRes(resp.getError('auth', 'invalidData')));
//     if (facebook && !validation.isValidFacebook(facebook))
//         return res.send(resp.getRes(resp.getError('userDetails', 'invalidFacebook')));
//     if (whatsapp && !validation.isValidPhone(whatsapp))
//         return res.send(resp.getRes(resp.getError('userDetails', 'invalidWhatsapp')));
//     if (address && !validation.isValidAddress(address))
//         return res.send(resp.getRes(resp.getError('userDetails', 'invalidAddress')));
//     if (description && !validation.isValidText(description))
//         return res.send(resp.getRes(resp.getError('auth', 'invalidData')));
//     next();
// }

// export function checkHotelInfo(req, res, next) {
//     if (!req.body.params.hotelInfo)
//         return res.send(resp.getRes(resp.getError('userDetails', 'hotelInfo')));
//     const {
//         hotelName,
//         address: hotelAddress,
//         website: hotelWebsite,
//         facebook,
//         whatsapp,
//         description,
//         logo,
//         banner,
//     } = req.body.params.hotelInfo;

//     if (hotelName && !validation.isValidText(hotelName))
//         return res.send(resp.getRes(resp.getError('auth', 'invalidData')));
//     if (hotelAddress && !validation.isValidAddress(hotelAddress))
//         return res.send(resp.getRes(resp.getError('userDetails', 'invalidAddress')));
//     if (hotelWebsite && !validation.isValidLink(hotelWebsite))
//         return res.send(resp.getRes(resp.getError('userDetails', 'invalidLink')));
//     if (facebook && !validation.isValidFacebook(facebook))
//         return res.send(resp.getRes(resp.getError('userDetails', 'invalidFacebook')));
//     if (whatsapp && !validation.isValidPhone(whatsapp))
//         return res.send(resp.getRes(resp.getError('userDetails', 'invalidWhatsapp')));
//     if (description && !validation.isValidText(description))
//         return res.send(resp.getRes(resp.getError('auth', 'invalidData')));
//     next();
// }

// const {
//     purpose,
//     category,
//     style,
//     price,
//     currency,
//     duration,
//     advance,
//     region,
//     address,
//     contacts,
//     title,
//     description,
//     rooms,
//     area,
//     amenities,
//     useAccountContact,
//     images, // it is set in the uploader middle ware
//     canPublish,
// } = req.body.params;

// // if adding a residence, then check required fields
// if (req.body?.backAction && req.body.backAction === 'add_residence') {
//     const requiredFields = [
//         'purpose',
//         'category',
//         'style',
//         'price',
//         'currency',
//         'duration',
//         'address',
//     ];
//     const isFieldsProvided = utils.checkRequiredFields(req.body.params, requiredFields);

//     if (!isFieldsProvided) {
//         return res.send(
//             resp.setCustomRes({
//                 message: `Missing fields, please check: [ ${requiredFields.join(', ')} ]`,
//                 response: resp.getError('request', 'noData'),
//             })
//         );
//     }
// }

// let fields = {
//     purpose,
//     category,
//     style,
//     price,
//     currency,
//     duration,
//     advance,
//     region,
//     address,
//     title,
//     description,
//     bedrooms: rooms?.bedrooms,
//     bathrooms: rooms?.bathrooms,
//     lengthx: area?.lengthx,
//     widthx: area?.widthx,
//     canPublish,
//     useAccountContact,
// };

// fields = sanitiser.objSani(fields);

// // if adding a residence, then set the publisher Ids
// if (req.body?.backAction && req.body.backAction === 'add_residence') {
//     // set publisher id
//     const { agentId, privateId, userId } = req.authInfo;
//     // if (!agentId && !privateId) {
//     //     return res.send(
//     //         resp.setCustomRes({
//     //             message: 'Unknown Account Type, No "Id" was found',
//     //             response: resp.getError('request', 'badRequest'),
//     //         })
//     //     );
//     // }
//     fields.publisherId = userId;
//     if (!!agentId) {
//         fields = { ...fields, agentId };
//     }
//     if (!!privateId) {
//         fields = { ...fields, privateId };
//     }

//     // useAccountContact is set to use the agent or private contacts
//     if (!useAccountContact) {
//         if (!contacts?.phone && !contacts?.whatsapp) {
//             return res.send(
//                 resp.setCustomRes({
//                     message: 'You must provide either a phone or whatsapp number.',
//                     response: resp.getError('request', 'badRequest'),
//                 })
//             );
//         }
//         // let contacts = {
//         //     email,
//         //     phone,
//         //     whatsapp,
//         //     facebook,
//         //     website,
//         // };
//         fields.contacts = sanitiser.objSani(contacts);
//     }
// }

// // checking the validity of amenities fields
// let amenitiesErrors = 0;
// if (!!amenities && Array.isArray(amenities)) {
//     fields.amenities = [];
//     amenities.forEach((amenity) => {
//         if (typeof amenity !== 'string') return amenitiesErrors++;
//         fields.amenities.push(sanitiser.XSani(amenity));
//     });
// }

// if (!!amenities && !!amenitiesErrors) {
//     return res.send(
//         resp.setCustomRes({
//             message: 'Expected features as an array of string',
//             response: resp.getError('request', 'badRequest'),
//         })
//     );
// }

// // reload the sanitized data
// const resiObj = {};
// resiObj['images'] = images;
// Object.keys(fields).forEach((key) => {
//     resiObj[key] = fields[key];
// });
// req.resiObj = resiObj;

// next();

// expose server on web via ngrok : ngrok http --domain=key-solely-raven.ngrok-free.app 8022



            try {
                const { data, status } = await this.db.getManyAg({
                    modelName: COLLECTION.ORDERS,
                    filters: {
                        ag: [
                            {
                                $match: {
                                    storeId, // Filter by store ID
                                    'paymentInfo.paidStatus': true, // Only consider fully paid orders
                                    'paymentInfo.amountLeft': 0, // Ensure no amount is left to pay
                                    ...(startDate || endDate ? { createdAt: { ...(startDate ? { $gte: new Date(startDate) } : {}), ...(endDate ? { $lte: new Date(endDate) } : {}) } } : {}),
                                },
                            },
                            {
                                $unwind: '$orderItems', // Unwind the orderItems array
                            },
                            {
                                $group: {
                                    _id: null, // Group all orders
                                    totalAmount: { $sum: '$orderItems.service_fee' }, // Sum the service_fee
                                },
                            },
                        ]
                    },
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                console.log({ data })

                // If no orders are found, return 0
                return resolve(this.resp.getRes(data.length > 0 ? data[0] : { totalAmount: 0 }));
            } catch (error) {
                console.log(`Error getting total amount for store: ${error.message}`);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }