const assert = require('node:assert/strict');
const {test} = require('node:test');

const Garage = require('../src/models/Garage');
const OilProduct = require('../src/models/OilProduct');
const Service = require('../src/models/Service');
const ServiceCatalog = require('../src/models/ServiceCatalog');
const Vehicle = require('../src/models/Vehicle');

test('the legacy Engine oil service rejects gearbox products on create and update', async (context) => {
    const catalog = {name: 'Engine oil', service_kind: 'gearbox_oil_change'};
    const gearboxOil = {id: 10, category: 'gearbox_oil'};
    const engineOil = {id: 11, category: 'engine_oil'};
    const user = {id: 1, role: 'super_admin'};
    const service = {service_catalog: catalog, oil_product_id: engineOil.id};
    const save = context.mock.fn();
    service.save = save;

    context.mock.method(Vehicle, 'findByPk', async () => ({id: 1}));
    context.mock.method(ServiceCatalog, 'findByPk', async () => catalog);
    context.mock.method(Garage, 'findByPk', async () => null);
    context.mock.method(Service, 'findByPk', async () => service);
    context.mock.method(OilProduct, 'findByPk', async (id) => id === gearboxOil.id ? gearboxOil : engineOil);

    const create = (oil_product_id) => Service.createService({
        body: {vehicle_id: 1, service_catalog_id: 1, garage_id: 1, oil_product_id}, user,
    });
    const mismatch = {statusCode: 400, details: {expected_oil_category: 'engine_oil'}};
    await assert.rejects(create(gearboxOil.id), mismatch);
    await assert.rejects(create(engineOil.id), {statusCode: 404, message: 'Garage not found'});

    await assert.rejects(Service.updateService({
        params: {id: 1}, body: {oil_product_id: gearboxOil.id}, user,
    }), mismatch);
    assert.equal(service.oil_product_id, engineOil.id);
    assert.equal(save.mock.callCount(), 0);
});
