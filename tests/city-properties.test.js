const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const THREE = require('three');
const city = require('../city-properties.js');

test('City property definitions are read-only and available in a browser script', () => {
    assert.ok(Object.isFrozen(city.CATALOG));
    assert.deepEqual(city.CATALOG.map(({ id, price, paybackDays }) => [id, price, paybackDays]), [
        ['cafe', 250000, 2], ['hotel', 900000, 2.5], ['casino', 3000000, 3],
    ]);
    for (const property of city.CATALOG) {
        assert.ok(Object.isFrozen(property));
        assert.ok(property.name && property.description);
    }
    const sandbox = {};
    vm.runInNewContext(fs.readFileSync(require.resolve('../city-properties.js'), 'utf8'), sandbox);
    assert.equal(sandbox.OfficeCityProperties.nextProperty(null).id, 'cafe');
});

test('City state filters unknown, legacy/non-object and malformed entries; deduplicates conservatively', () => {
    assert.deepEqual(city.normalizeState(null), { owned: [] });
    assert.deepEqual(city.normalizeState({ owned: 'cafe' }), { owned: [] });
    const owned = Object.freeze([
        { id: 'casino', purchasedAt: 25 },
        { id: 'bogus', purchasedAt: 0 },
        'hotel',
        { id: 'hotel', purchasedAt: -1 },
        { id: 'hotel', purchasedAt: 1.1 },
        { id: 'hotel', purchasedAt: '100' },
        { id: 'hotel', purchasedAt: Infinity },
        { id: 'cafe', purchasedAt: 10 },
        { id: 'cafe', purchasedAt: 15 },
        null,
    ]);
    assert.deepEqual(city.normalizeState({ owned }), {
        owned: [{ id: 'cafe', purchasedAt: 15 }, { id: 'casino', purchasedAt: 25 }],
    });
    assert.equal(owned.length, 10);
});

test('Any listed property is purchasable; exact funds work and double buys do not charge again', () => {
    const start = Object.freeze({ owned: Object.freeze([]) });
    assert.equal(city.purchase(start, 'xyz', 900000, 555).reason, 'unknown-property');
    assert.equal(city.purchase(start, 'hotel', 899999.99, 555).reason, 'insufficient-funds');
    assert.equal(city.purchase(start, 'hotel', '900000', 555).reason, 'invalid-input');
    assert.equal(city.purchase(start, 'hotel', Infinity, 555).reason, 'invalid-input');
    assert.equal(city.purchase(start, 'hotel', 900000, -1).reason, 'invalid-input');
    const buy = city.purchase(start, 'hotel', 900000, 555);
    assert.equal(buy.ok, true);
    assert.deepEqual(buy.state, { owned: [{ id: 'hotel', purchasedAt: 555 }] });
    assert.deepEqual(start.owned, []);
    assert.equal(buy.balance, 0);
    const replay = city.purchase(buy.state, 'hotel', 900000, 777);
    assert.equal(replay.ok, false);
    assert.equal(replay.reason, 'already-owned');
    assert.equal(replay.balance, 900000);
    assert.deepEqual(replay.state, buy.state);
    assert.equal(city.nextProperty(buy.state).id, 'cafe');
    const all = { owned: city.CATALOG.map(({ id }) => ({ id, purchasedAt: 1000 })) };
    assert.equal(city.nextProperty(all), null);
});

test('Accrued city income starts at the purchase timestamp, including within a payout window', () => {
    const state = { owned: [{ id: 'cafe', purchasedAt: 1500 }, { id: 'hotel', purchasedAt: 2200 }] };
    const [cafe, hotel] = city.CATALOG.map(property => property.incomePerSecond);
    assert.equal(city.incomePerSecond(state, 1499), 0);
    assert.equal(city.incomePerSecond(state, 1500), cafe);
    assert.equal(city.incomePerSecond(state, 2200), cafe + hotel);
    assert.equal(city.incomeBetween(state, 0, 1500), 0);
    assert.equal(city.incomeBetween(state, 1000, 2000), cafe * .5);
    assert.equal(city.incomeBetween(state, 1500, 3200), cafe * 1.7 + hotel);
    assert.equal(city.incomeBetween(state, 4000, 3000), 0);
});

test('Distinct Three.js buildings fit their advertised dimensions and use one low-poly mesh each', () => {
    assert.equal(city.createModel(THREE, 'unknown'), null);
    const signatures = new Set();
    for (const { id, width, height, depth } of city.CATALOG) {
        const group = city.createModel(THREE, id);
        assert.equal(group.userData.cityPropertyId, id);
        assert.equal(group.children.length, 1);
        const { geometry, material } = group.children[0];
        assert.equal(material.vertexColors, true);
        assert.equal(material.transparent, false);
        assert.ok(geometry.index.count / 3 <= 420);
        const size = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
        assert.ok(Math.abs(size.x - width) < 1e-5, [id, size.x, width]);
        assert.ok(Math.abs(size.y - height) < 1e-5, [id, size.y, height]);
        assert.ok(Math.abs(size.z - depth) < 1e-5, [id, size.z, depth]);
        assert.equal(geometry.boundingBox.min.y, 0);
        const { position, normal, color } = geometry.attributes;
        assert.equal(position.count, normal.count);
        assert.equal(position.count, color.count);
        assert.ok(Array.from(position.array).every(Number.isFinite));
        signatures.add(position.count);
        geometry.dispose();
        material.dispose();
    }
    assert.equal(signatures.size, city.CATALOG.length);
});

test('Property facades have valid light-map coordinates and consistently wound, flat-shaded triangles', () => {
    for (const { id } of city.CATALOG) {
        const [mesh] = city.createModel(THREE, id).children;
        const { geometry, material } = mesh;
        const { position, normal, uv } = geometry.attributes;
        assert.equal(uv.count, position.count);
        assert.ok(uv.array.every(value => value >= 0 && value <= 1), id);
        assert.equal(geometry.groups.length, 0);
        const [day, evening] = material.userData.lightLevels;
        assert.ok(evening > day && day > 0);
        const triangle = new THREE.Triangle();
        const n = new THREE.Vector3(), vertexNormal = new THREE.Vector3();
        for (let i = 0; i < geometry.index.count; i += 3) {
            const indices = geometry.index.array.subarray(i, i + 3);
            triangle.setFromAttributeAndIndices(position, ...indices);
            triangle.getNormal(n);
            for (const j of indices) {
                vertexNormal.fromBufferAttribute(normal, j);
                assert.ok(n.dot(vertexNormal) > .9999, id + ' triangle ' + i / 3);
            }
        }
        geometry.dispose();
        material.dispose();
    }
});




test("Perks start once per property at purchase; the hotel prorates only eligible offline office time", () => {
    const state = { owned: [
        { id: 'cafe', purchasedAt: 900 },
        { id: 'hotel', purchasedAt: 1500 },
        { id: 'casino', purchasedAt: 2000 },
    ] };
    assert.equal(city.perkRate(state, 'manualDeal', 899), 0);
    assert.equal(city.perkRate(state, 'manualDeal', 900), .12);
    assert.equal(city.perkRate(state, 'clientContract', 1999), 0);
    assert.equal(city.perkRate(state, 'clientContract', 2000), .08);
    assert.equal(city.perkRate(state, 'incorrect', 2000), 0);
    assert.equal(city.perkRate({}, 'manualDeal', 2000), 0);
    assert.equal(city.offlineOfficeBonus(state, 80, 0, 1000, .25), 0);
    assert.equal(city.offlineOfficeBonus(state, 80, 1000, 1500, .25), 0);
    assert.equal(city.offlineOfficeBonus(state, 80, 1000, 3500, .25), 4);
    assert.equal(city.offlineOfficeBonus(state, 80, 2500, 3500, .25), 2);
    assert.equal(city.offlineOfficeBonus(state, 0, 1000, 3500, .25), 0);
    assert.equal(city.offlineOfficeBonus(state, 80, 1000, 3500, NaN), 0);
});


test("Rent repays its price after 48–72 accrued hours and caps each absence at 4h or 8h", () => {
    const start = 10 * 86400000;
    const hour = 3600000;
    for (const { id, price, paybackDays, incomePerSecond } of city.CATALOG) {
        const { state } = city.purchase(null, id, price, start);
        let cursor = start, collected = 0;
        for (let h = 2; h <= paybackDays * 24; h += 2) {
            const settled = city.settleRent(state, cursor, start + h * hour);
            collected += settled.reward;
            cursor = settled.cursor;
        }
        assert.ok(Math.abs(collected - price) < 1e-8, id);
        const afterward = start + 24 * hour * paybackDays;
        assert.equal(city.settleRent(state, cursor, afterward).reward, 0);
        assert.equal(city.settleRent(state, cursor, afterward - 3000).cursor, cursor);
        assert.ok(city.settleRent(state, cursor, afterward + 60000).reward > 0);
        const free = city.settleRent(state, start, start + 3 * 86400000);
        const paid = city.settleRent(state, start, start + 3 * 86400000, true);
        assert.ok(Math.abs(free.reward - incomePerSecond * 4 * 3600) < 1e-8, id);
        assert.ok(Math.abs(paid.reward - incomePerSecond * 8 * 3600) < 1e-8, id);
        assert.equal(free.cursor, paid.cursor);
        assert.equal(city.settleRent(state, free.cursor, paid.cursor, true).reward, 0);
    }
});
