const {createHmac, randomInt, timingSafeEqual} = require('node:crypto');
const bcrypt = require('bcrypt');
const {isEmailEnabled, sendPasswordResetEmail} = require('./emailService');
const {createHttpError} = require('./httpError');

const COOLDOWN_MS = 60_000;
const CODE_LIFETIME_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const challenges = new Map();
const acknowledgement = 'If an account exists for that email, a password reset code will be sent.';
const invalidCode = () => createHttpError('The code is invalid or expired. Request a new code if needed.', 400);

function readEmail(body) {
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw createHttpError('Enter a valid email address.', 400);
    }
    return email;
}

const digestCode = (user, code) => createHmac('sha256', process.env.JWT_SECRET)
    .update(JSON.stringify(['carsa-password-reset-code', user.id, user.email, user.password_hash, code]))
    .digest();

async function sendRecoveryCode(User, email) {
    const user = await User.findOne({where: {email, active: true}});
    if (!user) return;
    const now = Date.now();
    const previous = challenges.get(user.id);
    if (previous && now < previous.sentAt + COOLDOWN_MS) return;

    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const challenge = {digest: digestCode(user, code), sentAt: now, attempts: 0};
    challenges.set(user.id, challenge);
    setTimeout(() => {
        if (challenges.get(user.id) === challenge) challenges.delete(user.id);
    }, CODE_LIFETIME_MS).unref();

    await sendPasswordResetEmail(user.email, code);
}

function requestPasswordReset(User, body) {
    const email = readEmail(body);
    if (!process.env.JWT_SECRET || !isEmailEnabled()) {
        throw createHttpError('Email password recovery is temporarily unavailable.', 503);
    }

    setImmediate(() => {
        sendRecoveryCode(User, email).catch(() => {
            console.error('Password reset email could not be prepared.');
        });
    });
    return {status: 202, data: {message: acknowledgement}};
}

async function resetPassword(User, body) {
    const {code, new_password: password} = body || {};
    if (typeof password !== 'string' || password.length < 8 ||
        !password.trim() || Buffer.byteLength(password, 'utf8') > 72) {
        throw createHttpError('Use a password of at least 8 characters and at most 72 bytes.', 400);
    }
    if (typeof code !== 'string' || !/^\d{6}$/.test(code) || !process.env.JWT_SECRET) {
        throw invalidCode();
    }

    const email = readEmail(body);
    const user = await User.findOne({where: {email, active: true}});
    const challenge = user && challenges.get(user.id);
    if (!challenge || Date.now() >= challenge.sentAt + CODE_LIFETIME_MS ||
        challenge.attempts >= MAX_ATTEMPTS) throw invalidCode();

    challenge.attempts += 1;
    if (!timingSafeEqual(challenge.digest, digestCode(user, code))) throw invalidCode();
    // Consume synchronously so concurrent submissions cannot reuse the code.
    challenge.attempts = MAX_ATTEMPTS;

    const password_hash = await bcrypt.hash(password, 10);
    const [updated] = await User.update({password_hash}, {
        where: {id: user.id, email: user.email, password_hash: user.password_hash, active: true},
    });
    if (!updated) throw invalidCode();

    return {status: 200, data: {message: 'Password reset successfully.'}};
}

module.exports = {requestPasswordReset, resetPassword};
