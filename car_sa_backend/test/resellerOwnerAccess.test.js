const assert = require('node:assert/strict');
const {test} = require('node:test');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

process.env.EMAIL_ENABLED = 'false';
process.env.JWT_SECRET = 'reseller-owner-access-test';
const User = require('../src/models/User');
const auth = require('../src/middleware/auth');
const {canAccessCommand} = require('../src/config/permissions');

test('reseller and car owner sessions keep separate permissions and owner access can be revoked', async (context) => {
    const account = {
        id: 1, email: 'reseller@example.test', active: true,
        role: 'reseller', car_owner_access: false,
        password_hash: await bcrypt.hash('test-password', 4),
    };
    context.mock.method(User, 'findOne', async () => account);
    context.mock.method(User, 'findByPk', async () => account);

    const credentials = {body: {email: account.email, password: 'test-password'}};
    const ordinary = await User.login(credentials);
    assert.equal(ordinary.data.car_owner_token, undefined);

    account.car_owner_access = true;
    const {data} = await User.login(credentials);
    assert.equal(jwt.verify(data.car_owner_token, process.env.JWT_SECRET).id, account.id);
    const authenticate = async token => {
        const req = {headers: {authorization: `Bearer ${token}`}};
        await auth.optionalAuthenticate(req, {}, () => {});
        return req.user;
    };

    const reseller = await authenticate(data.token);
    assert.equal(reseller.role, 'reseller');
    assert.equal(canAccessCommand(reseller.role, 'RESELLER_DASHBOARD'), true);
    assert.equal(canAccessCommand(reseller.role, 'LIST_VEHICLES_BY_OWNER'), false);

    const owner = await authenticate(data.car_owner_token);
    assert.equal(owner.role, 'car_owner');
    assert.equal(canAccessCommand(owner.role, 'RESELLER_DASHBOARD'), false);
    assert.equal(canAccessCommand(owner.role, 'LIST_VEHICLES_BY_OWNER'), true);
    await assert.rejects(User.deleteMyAccount({user: owner}), {statusCode: 403});

    account.car_owner_access = false;
    assert.equal(await authenticate(data.car_owner_token), null);
    assert.equal((await authenticate(data.token)).role, 'reseller');
});
