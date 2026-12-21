const assert = require('node:assert/strict');
const {test} = require('node:test');
const {setImmediate: afterTurn} = require('node:timers/promises');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

process.env.EMAIL_ENABLED = 'false';
process.env.JWT_SECRET = 'password-recovery-test-secret';
process.env.PASSWORD_RESET_WEB_URL = 'https://carsa.example.test';

const emailService = require('../src/utils/emailService');
const deliveries = [];
emailService.isEmailEnabled = () => true;
emailService.sendPasswordResetEmail = async (email, link) => {
    deliveries.push({email, link: new URL(link)});
};
const {requestPasswordReset, resetPassword} = require('../src/utils/passwordRecovery');
const Commands = require('../src/config/commands');
const {requiresAuthentication, canAccessCommand} = require('../src/config/permissions');

test('reset links target the configured web page and can only be used once', async (context) => {
    const oldPassword = 'old-password';
    const password = 'new-password';
    const user = {
        id: 1, email: 'owner@example.test', active: true,
        password_hash: await bcrypt.hash(oldPassword, 4),
    };
    const User = {
        findOne: async ({where}) => where.email === user.email && user.active ? {...user} : null,
        findByPk: async id => id === user.id ? {...user} : null,
        update: async (values, {where}) => {
            if (Object.entries(where).some(([key, value]) => user[key] !== value)) return [0];
            Object.assign(user, values);
            return [1];
        },
    };

    for (const command of ['REQUEST_PASSWORD_RESET', 'RESET_PASSWORD']) {
        assert.equal(new Commands().model().includes(command), true);
        assert.equal(requiresAuthentication(command), false);
        assert.equal(canAccessCommand(null, command), true);
    }
    const accepted = requestPasswordReset(User, {email: user.email});
    assert.equal(accepted.status, 202);
    assert.deepEqual(requestPasswordReset(User, {email: 'unknown@example.test'}), accepted);
    assert.deepEqual(requestPasswordReset(User, {email: user.email}), accepted);
    await afterTurn();
    assert.equal(deliveries.length, 1);
    assert.equal(deliveries[0].email, user.email);

    const {link} = deliveries[0];
    assert.equal(link.origin + link.pathname, 'https://carsa.example.test/reset-password');
    assert.equal(link.search, '');
    const token = new URLSearchParams(link.hash.slice(1)).get('token');
    const claims = jwt.decode(token);
    assert.equal(claims.exp - claims.iat, 30 * 60);
    const clock = context.mock.method(Date, 'now', () => (claims.exp + 1) * 1000);
    try {
        await assert.rejects(resetPassword(User, {token, new_password: password}), {statusCode: 400});
    } finally {
        clock.mock.restore();
    }
    const loginToken = jwt.sign({id: user.id, role: 'car_owner'}, process.env.JWT_SECRET, {
        subject: String(user.id), expiresIn: '1h',
    });
    await assert.rejects(resetPassword(User, {token: loginToken, new_password: password}), {statusCode: 400});

    const results = await Promise.allSettled([
        resetPassword(User, {token, new_password: password}),
        resetPassword(User, {token, new_password: password}),
    ]);
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(results.find(result => result.status === 'rejected').reason.statusCode, 400);
    assert.equal(await bcrypt.compare(oldPassword, user.password_hash), false);
    assert.equal(await bcrypt.compare(password, user.password_hash), true);
    await assert.rejects(resetPassword(User, {token, new_password: 'third-password'}), {statusCode: 400});
});

test('HTTP links are restricted to a loopback backend and reset page', () => {
    const oldHost = process.env.HOST;
    const oldUrl = process.env.PASSWORD_RESET_WEB_URL;
    const User = {findOne: async () => null};
    const body = {email: 'local@example.test'};

    try {
        process.env.PASSWORD_RESET_WEB_URL = 'http://localhost:5175';
        process.env.HOST = '127.0.0.1';
        assert.equal(requestPasswordReset(User, body).status, 202);
        process.env.HOST = '0.0.0.0';
        assert.throws(() => requestPasswordReset(User, body), {statusCode: 503});
        process.env.HOST = '127.0.0.1';
        process.env.PASSWORD_RESET_WEB_URL = 'http://carsa.example.test';
        assert.throws(() => requestPasswordReset(User, body), {statusCode: 503});
    } finally {
        if (oldHost === undefined) delete process.env.HOST;
        else process.env.HOST = oldHost;
        process.env.PASSWORD_RESET_WEB_URL = oldUrl;
    }
});
