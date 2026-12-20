(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.OfficeCityProperties = api;
}(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';

    // All values are regular in-game currency. Buildings have no player-facing gambling.
    const CATALOG = Object.freeze([
        { id: 'cafe', name: 'Кафе', description: 'Уютное кафе с террасой.', price: 250000, incomePerSecond: 4, width: 7, depth: 6, height: 3.4 },
        { id: 'hotel', name: 'Отель', description: 'Городской отель с панорамными окнами.', price: 900000, incomePerSecond: 12, width: 8, depth: 7, height: 10 },
        { id: 'casino', name: 'Казино', description: 'Развлекательный комплекс с пассивным доходом.', price: 3000000, incomePerSecond: 35, width: 9, depth: 8, height: 5.2 },
    ].map(Object.freeze));
    const catalogById = new Map(CATALOG.map((item) => [item.id, item]));
    const validTime = (time) => Number.isSafeInteger(time) && time >= 0;

    function normalizeState(input) {
        const timestamps = new Map();
        for (const entry of (Array.isArray(input?.owned) ? input.owned : [])) {
            if (!entry || !catalogById.has(entry.id) || !validTime(entry.purchasedAt)) continue;
            const latest = timestamps.get(entry.id);
            if (latest === undefined || entry.purchasedAt > latest) timestamps.set(entry.id, entry.purchasedAt);
        }
        return { owned: CATALOG.filter(({ id }) => timestamps.has(id)).map(({ id }) => ({ id, purchasedAt: timestamps.get(id) })) };
    }

    function nextProperty(state) {
        const owned = new Set(normalizeState(state).owned.map(({ id }) => id));
        return CATALOG.find(({ id }) => !owned.has(id)) || null;
    }

    function purchase(state, id, balance, now = Date.now()) {
        const current = normalizeState(state);
        const property = catalogById.get(id) || null;
        const fail = (reason) => ({ ok: false, reason, state: current, balance, property });
        if (!property) return fail('unknown-property');
        if (current.owned.some((entry) => entry.id === id)) return fail('already-owned');
        if (!validTime(now) || !Number.isFinite(balance) || balance < 0 || balance > Number.MAX_SAFE_INTEGER) return fail('invalid-input');
        if (balance < property.price) return fail('insufficient-funds');
        current.owned.push({ id, purchasedAt: now });
        return { ok: true, reason: null, state: normalizeState(current), balance: balance - property.price, property };
    }

    function incomePerSecond(state, at = Date.now()) {
        if (!validTime(at)) return 0;
        return normalizeState(state).owned.reduce((total, { id, purchasedAt }) =>
            total + (at >= purchasedAt ? catalogById.get(id).incomePerSecond : 0), 0);
    }

    // Times are Unix milliseconds. The caller owns accrual caps/rounding and persistence.
    function incomeBetween(state, from, to) {
        if (!validTime(from) || !validTime(to) || to <= from) return 0;
        return normalizeState(state).owned.reduce((total, { id, purchasedAt }) =>
            total + Math.max(0, to - Math.max(from, purchasedAt)) / 1000 * catalogById.get(id).incomePerSecond, 0);
    }

    // Box parts are merged into one vertex-colored, opaque mesh for a single draw call.
    // The returned model owns its geometry/material. Local origin is ground center; front is +Z.
    function createModel(THREE, id) {
        const property = catalogById.get(id);
        if (!property) return null;
        const positions = [], normals = [], colors = [], indices = [];
        const unit = new THREE.BoxGeometry(1, 1, 1);
        const unitPosition = unit.getAttribute('position');
        const unitNormal = unit.getAttribute('normal');
        const unitIndex = unit.getIndex();
        const color = new THREE.Color();
        function box(w, h, d, x, y, z, tint, tilt = 0) {
            const start = positions.length / 3;
            const sin = Math.sin(tilt), cos = Math.cos(tilt);
            color.set(tint);
            for (let i = 0; i < unitPosition.count; i++) {
                const px = unitPosition.getX(i) * w, py = unitPosition.getY(i) * h;
                const nx = unitNormal.getX(i), ny = unitNormal.getY(i);
                positions.push(x + px * cos - py * sin, y + px * sin + py * cos, z + unitPosition.getZ(i) * d);
                normals.push(nx * cos - ny * sin, nx * sin + ny * cos, unitNormal.getZ(i));
                colors.push(color.r, color.g, color.b);
            }
            for (let i = 0; i < unitIndex.count; i++) indices.push(start + unitIndex.getX(i));
        }

        const { width, depth } = property;
        box(width, .22, depth, 0, .11, 0, 0x88868b);
        if (id === 'cafe') {
            box(5.8, 2.45, 4.15, 0, 1.445, -.45, 0xe9bd81);
            box(6.15, .16, 4.45, 0, 2.75, -.45, 0x754533);
            box(4.7, .62, 1.25, 0, 3.09, -.55, 0xa35745);
            box(2.15, .52, .12, 0, 2.46, 1.67, 0x774632);
            box(1.43, .092, .04, 0, 2.46, 1.742, 0xffe6af);
            box(.94, 1.65, .075, 0, 1.045, 1.65, 0x36544c);
            for (const x of [-1.76, 1.76]) box(1.62, 1.14, .065, x, 1.25, 1.66, 0x54968b);
            for (let i = 0; i < 9; i++) box(.55, .09, .84, (i - 4) * .55, 1.97, 2.06, i % 2 ? 0xf6e6c6 : 0xc1624b);
            for (const x of [-2.4, 2.4]) {
                box(.62, .08, .55, x, .86, 2.45, 0xf1dfb7);
                box(.085, .55, .085, x, .535, 2.45, 0x6a483d);
            }
        } else if (id === 'hotel') {
            box(6.9, 1.85, 5.75, 0, 1.145, 0, 0x485a6f);
            box(5.8, 7.1, 5.25, 0, 5.6, -.15, 0x788898);
            box(6.16, .28, 5.58, 0, 9.16, -.15, 0xc3b3a5);
            box(2.8, .70, 2.2, 0, 9.65, -.28, 0x54637b);
            box(2.25, 1.46, .10, 0, .95, 2.91, 0x71acae);
            box(2.6, .16, 1.12, 0, 1.71, 2.94, 0xd7b184);
            for (let floor = 0; floor < 5; floor++) {
                const y = 2.9 + floor * 1.31;
                const shade = floor % 2 ? 0x86b9c9 : 0x6399b4;
                for (const x of [-1.84, 0, 1.84]) box(1.28, .81, .085, x, y, 2.49, shade);
                for (const side of [-1, 1]) box(.085, .81, 3.48, side * 2.92, y, -.2, shade);
            }
            for (const x of [-2.72, 2.72]) box(.24, 6.96, .18, x, 5.58, 2.53, 0xe0c29e);
        } else {
            box(8.06, 3.55, 6.44, 0, 1.995, -.12, 0x4a365f);
            box(8.45, .2, 6.82, 0, 3.79, -.12, 0xa6618d);
            box(5.4, .45, 4.55, 0, 4.115, -.38, 0x684570);
            box(3.35, .63, .28, 0, 4.885, 2.45, 0x59344b);
            box(2.55, .15, .07, 0, 4.885, 2.61, 0xf9bd72);
            box(3.9, .18, 1.37, 0, 2.06, 3.30, 0xce9368);
            box(2.24, 1.66, .10, 0, 1.05, 3.135, 0x5d7d95);
            box(.08, 1.62, .05, 0, 1.05, 3.21, 0xe8a96e);
            for (const x of [-3.23, -2.29, 2.29, 3.23]) {
                box(.48, 2.45, .32, x, 1.91, 3.14, 0x725070);
                box(.09, 2.15, .065, x, 1.91, 3.31, 0xffbe83);
            }
            for (const x of [-1.20, 0, 1.20]) box(.3, .3, .07, x, 3.38, 3.15, 0xe5a46f, Math.PI / 4);
        }
        unit.dispose();
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setIndex(indices);
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const group = new THREE.Group();
        group.name = 'City property: ' + id;
        group.userData.cityPropertyId = id;
        group.add(mesh);
        return group;
    }

    return Object.freeze({ CATALOG, normalizeState, nextProperty, purchase, incomePerSecond, incomeBetween, createModel });
}));
