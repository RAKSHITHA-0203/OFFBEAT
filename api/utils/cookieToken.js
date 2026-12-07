const { getCookieTimeDays } = require('./authTokenConfig');

const cookieToken = (user, res) => {
    const token = user.getJwtToken();
    const isProduction = process.env.NODE_ENV === 'production';
    const cookieDays = getCookieTimeDays();

    const options = {
        expires: new Date(
            Date.now() + cookieDays * 24 * 60 * 60 * 1000
        ),
        httpOnly: true, // makes the token available only to backend
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax'
    };

    const safeUser = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
    delete safeUser.password;
    delete safeUser.googleSubject;
    res.status(200).cookie("token", token, options).json({
        success: true,
        user: safeUser
    });
};

module.exports = cookieToken;