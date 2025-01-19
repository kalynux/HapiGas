

                
                // user must provide pwd if has a pwd in db
                if (data.password && !password)
                    return resolve(this.resp.getRes(this.resp.getError('auth', 'password')));

                const { _id: userId, role, email, primaryPhone, username } = data;

                // if user has no password, then generate token and send it to client else compare password
                if (!data.password) {
                    const token = enc.signToken({ userId, role, email, primaryPhone, username });
                    res.local = { name: 'token', token, props: tokenCookieProps };
                    const accessToken = enc.signAccessToken({ userId, role, valid: true });
                    res.access = {
                        name: 'accessToken',
                        token: accessToken,
                        props: tokenCookieProps,
                    };

                    data && (data.password = null);
                    resolve(this.resp.getRes(data));
                } else {
                    const verifiedPassword = await bcrypt.compare(password, data.password);
                    if (verifiedPassword) {
                        const token = enc.signToken({ userId, role, email, primaryPhone, username });
                        res.local = { name: 'token', token, props: tokenCookieProps };
                        const accessToken = enc.signAccessToken({
                            userId,
                            role,
                            valid: true,
                        });
                        res.access = {
                            name: 'accessToken',
                            token: accessToken,
                            props: tokenCookieProps,
                        };

                        data && (data.password = null);
                        resolve(this.resp.getRes(data));
                    } else {
                        resolve(this.resp.getRes(this.resp.getError('auth', 'wrongPassword')));
                    }
                }


                // Registeration Trash

                

    // register({ req, res }) {
    //     // registers user or privates
    //     return new Promise((resolve, reject) => {
    //         // try to login the user first
    //         this.login({ req, res }).then(async (response) => {
    //             if (response.code === errors.auth.notFound.code) {
    //                 console.log(response.code);
    //                 console.log('Registration has STARTED');
    //                 // registration starts
    //                 const { agreeToTerms, password, role, primaryPhone } = req.cleanData;
    //                 const userInput = req.cleanData;

    //                 const modelName = this.getCollectionForRole[role]

    //                 // check agreeToTerms
    //                 if (!!!agreeToTerms)
    //                     return resolve(this.resp.getRes(this.resp.getError('auth', 'terms')));
    //                 if (!!!primaryPhone)
    //                     return resolve(
    //                         this.resp.getRes(this.resp.getError('userDetails', 'primaryPhone'))
    //                     );

    //                 // next
    //                 const userPass = password ? await bcrypt.hash(password, 12) : null;
    //                 const userSaved = await this.db.save({
    //                     modelName,
    //                     data: { ...userInput, password: userPass },
    //                 });

    //                 if (userSaved.status === 'error') {
    //                     if (userSaved.data.includes('11000')) {
    //                         return resolve(
    //                             this.resp.getRes(this.resp.getError('auth', 'alreadyExist'))
    //                         );
    //                     }
    //                     return resolve(this.resp.getRes(this.resp.getError()));
    //                 }

    //                 if (!userInput.role || userInput.role === ROLE.USER) {
    //                     const { _id: userId, role, email, primaryPhone } = userSaved.data;
    //                     const token = enc.signToken({
    //                         userId,
    //                         role,
    //                         email,
    //                         primaryPhone,
    //                     });
    //                     const accessToken = enc.signAccessToken({
    //                         userId,
    //                         role,
    //                         valid: true,
    //                     });
    //                     res.access = {
    //                         name: 'accessToken',
    //                         token: accessToken,
    //                         props: tokenCookieProps,
    //                     };
    //                     res.local = { name: 'token', token, props: tokenCookieProps };
    //                     userSaved.data && (userSaved.data.password = null);
    //                     return resolve(this.resp.getRes(userSaved.data));
    //                 } else {
    //                     return resolve(
    //                         this.resp.getRes(this.resp.getError('userDetails', 'register'))
    //                     );
    //                 }
    //             } else {
    //                 return resolve(response);
    //             }
    //         });
    //     });
    // }