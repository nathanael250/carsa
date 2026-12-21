const {createHmac} = require('node:crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const {isEmailEnabled, sendPasswordResetEmail} = require('./emailService');
const {createHttpError} = require('./httpError');

const RESET_AUDIENCE = 'carsa-password-reset';
const COOLDOWN_MS = 60_000;
const recentRequests = new Set();
const acknowledgement = 'If an account exists for that email, a password reset link will be sent.';
const invalidLink = () => createHttpError('This reset link is invalid or expired. Request a new link.', 400);

// Bind a reset token to the current email and password so account changes revoke it.
const signingKey = (user) => createHmac('sha256', process.env.JWT_SECRET)
    .update(JSON.stringify([RESET_AUDIENCE, user.id, user.email, user.password_hash]))
    .digest();

function getResetUrl() {
    try {
        const url = new URL('/reset-password', process.env.PASSWORD_RESET_WEB_URL);
        if (url.username || url.password) return null;
        const loopback = ['localhost', '127.0.0.1', '[::1]'];
        const localTest = url.protocol === 'http:' &&
            loopback.includes(url.hostname) && loopback.includes(process.env.HOST);
        return url.protocol === 'https:' || localTest ? url : null;
    } catch (_) {
        return null;
    }
}

async function sendRecoveryLink(User, email, url) {
    const user = await User.findOne({where: {email, active: true}});
    if (!user || recentRequests.has(user.id)) return;
    recentRequests.add(user.id);
    setTimeout(() => recentRequests.delete(user.id), COOLDOWN_MS).unref();

    const token = jwt.sign({}, signingKey(user), {
        algorithm: 'HS256',
        audience: RESET_AUDIENCE,
        subject: String(user.id),
        expiresIn: '30m',
    });
    // Fragments stay in the browser and out of web server request logs.
    url.hash = new URLSearchParams({token}).toString();
    await sendPasswordResetEmail(user.email, url.toString());
}

function requestPasswordReset(User, body) {
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw createHttpError('Enter a valid email address.', 400);
    }
    const url = getResetUrl();
    if (!process.env.JWT_SECRET || !isEmailEnabled() || !url) {
        throw createHttpError('Email password recovery is temporarily unavailable.', 503);
    }

    // SMTP and account lookup happen after the same response for every address.
    setImmediate(() => {
        sendRecoveryLink(User, email, url).catch(() => {
            console.error('Password reset email could not be prepared.');
        });
    });
    return {status: 202, data: {message: acknowledgement}};
}

async function resetPassword(User, body) {
    const {token, new_password: password} = body || {};
    if (typeof password !== 'string' || password.length < 8 ||
        !password.trim() || Buffer.byteLength(password, 'utf8') > 72) {
        throw createHttpError('Use a password of at least 8 characters and at most 72 bytes.', 400);
    }
    if (typeof token !== 'string' || token.length > 1024 || !process.env.JWT_SECRET) {
        throw invalidLink();
    }

    const claims = jwt.decode(token);
    if (typeof claims?.sub !== 'string' || !/^[1-9]\d{0,9}$/.test(claims.sub)) {
        throw invalidLink();
    }
    const user = await User.findByPk(Number(claims.sub));
    if (!user?.active) throw invalidLink();

    try {
        jwt.verify(token, signingKey(user), {algorithms: ['HS256'], audience: RESET_AUDIENCE});
    } catch (_) {
        throw invalidLink();
    }

    const password_hash = await bcrypt.hash(password, 10);
    // Only the first submission using this password hash can update the account.
    const [updated] = await User.update({password_hash}, {
        where: {id: user.id, email: user.email, password_hash: user.password_hash, active: true},
    });
    if (!updated) throw invalidLink();

    return {status: 200, data: {message: 'Password reset successfully.'}};
}

module.exports = {requestPasswordReset, resetPassword};
