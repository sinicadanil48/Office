(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.OfficeCityProperties = api;
}(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';

    // All values are regular in-game currency. Buildings have no player-facing gambling.
    const DAY_MS = 86400000, HOUR_MS = 3600000;
    const offlineRentHours = (boardPass = false) => boardPass === true ? 8 : 4;
    const CATALOG = Object.freeze([
        { id: 'cafe', name: 'Кафе', description: 'Уютное кафе с террасой.', price: 250000, paybackDays: 2, perk: "manualDeal", perkRate: .12, perkLabel: "к выплате за ручные сделки", width: 7, depth: 6, height: 3.4 },
        { id: 'hotel', name: 'Отель', description: 'Городской отель с панорамными окнами.', price: 900000, paybackDays: 2.5, perk: "offlineOffice", perkRate: .10, perkLabel: "к доходу офиса офлайн", width: 8, depth: 7, height: 10 },
        { id: 'casino', name: 'Казино', description: 'Развлекательный комплекс с пассивным доходом.', price: 3000000, paybackDays: 3, perk: "clientContract", perkRate: .08, perkLabel: "к оплате новых контрактов", width: 9, depth: 8, height: 5.2 },
    ].map(item => Object.freeze({ ...item, incomePerSecond: item.price / (item.paybackDays * DAY_MS / 1000) })));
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

    function settleRent(state, cursor, now = Date.now(), boardPass = false) {
        if (!validTime(cursor) || !validTime(now) || now <= cursor) return { cursor, reward: 0 };
        return { cursor: now, reward: incomeBetween(state, Math.max(cursor, now - offlineRentHours(boardPass) * HOUR_MS), now) };
    }

    const catalogByPerk = new Map(CATALOG.map((item) => [item.perk, item]));

    function perkPurchaseTime(state, perk) {
        const property = catalogByPerk.get(perk);
        return property ? normalizeState(state).owned.find(({ id }) => id === property.id)?.purchasedAt : undefined;
    }

    function perkRate(state, perk, at = Date.now()) {
        const purchasedAt = perkPurchaseTime(state, perk);
        return validTime(at) && purchasedAt !== undefined && purchasedAt <= at ? catalogByPerk.get(perk).perkRate : 0;
    }

    // The caller supplies the capped interval and offline efficiency. City rent is never
    // boosted; the gross rate is constant over each interval split at purchase times.
    function offlineOfficeBonus(state, officePerSecond, from, to, efficiency) {
        const purchasedAt = perkPurchaseTime(state, "offlineOffice");
        if (purchasedAt === undefined || !validTime(from) || !validTime(to) || to <= from ||
            !Number.isFinite(officePerSecond) || officePerSecond < 0 ||
            !Number.isFinite(efficiency) || efficiency < 0) return 0;
        return Math.max(0, to - Math.max(from, purchasedAt)) / 1000 * efficiency *
            officePerSecond * catalogByPerk.get("offlineOffice").perkRate;
    }

    // A single small light map per property. The city's day/night switch drives it.
    // Upper three strips hold the name, glazing and facade details. The bottom
    // strip supplies solid samples for unlit stone, brass lamps and neon.
    const DARK = [32, 224, 0, 0], GOLD = [128, 224, 0, 0], NEON = [224, 224, 0, 0];
    const SIGN = [2, 2, 252, 60], GLASS = [2, 66, 252, 60], DETAIL = [2, 130, 252, 60];

    function facadeLights(THREE, property) {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        function rect(color, x, y, w, h) {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, w, h);
        }
        function line(color, width, ...points) {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.beginPath();
            for (const [x, y] of points) ctx.lineTo(x, y);
            ctx.stroke();
        }
        rect('#000', 0, 0, 256, 256);
        rect('#ffb961', 96, 196, 64, 60);
        rect('#ff3652', 192, 196, 64, 60);
        const cafe = property.id === 'cafe', casino = property.id === 'casino';
        ctx.fillStyle = '#fff1b7';
        ctx.textAlign = 'center';
        ctx.font = cafe ? 'bold 53px Georgia, serif' : 'bold 47px Arial, sans-serif';
        ctx.fillText(property.name.toUpperCase(), cafe ? 151 : 128, 49, cafe ? 172 : 224);
        if (cafe) {
            // Demitasse, handle and steam.
            rect('#fff1b7', 15, 25, 30, 19);
            line('#fff1b7', 4, [44, 27], [53, 27], [53, 36], [44, 39]);
            line('#fff1b7', 4, [11, 49], [49, 49]);
            for (const x of [24, 34]) line('#ffbe78', 3, [x, 20], [x-3, 14], [x, 7]);
        }
        if (casino) {
            for (let x = 7; x < 256; x += 11) {
                for (const y of [5, 56]) rect('#ff9a4f', x, y, 4, 4);
            }
            // Inlaid sunbursts on the wings.
            for (let x = 4; x < 256; x += 18) {
                line('#ce7332', 3, [128, 192], [x, 132 + Math.abs(128-x) * .17]);
            }
            line('#ffba61', 4, [5, 184], [128, 136], [251, 184]);
            line('#ff3e59', 3, [5, 191], [128, 150], [251, 191]);
        }
        // Window strips include deep mullions, reflected sky and drawn curtains.
        const rooms = cafe ? 4 : 8;
        const rows = casino ? 1 : 2;
        for (let row = 0; row < rows; row++) {
            const y = 67 + row * 64, w = 256 / rooms;
            for (let i = 0; i < rooms; i++) {
                const x = i * w + 3;
                const lit = cafe || casino || (i * 3 + row) % 7 < 2;
                const sky = ctx.createLinearGradient(0, y, 0, y+57);
                sky.addColorStop(0, lit ? '#ffd687' : '#6496ac');
                sky.addColorStop(1, lit ? '#884426' : '#142434');
                rect(sky, x, y, w-5, 57);
                rect(lit ? '#a8562b' : '#385464', x, y, w * .18, 57);
                if (cafe) {
                    rect('#452620', x, y+39, w-5, 18);
                    line('#1b1615', 2, [x+29, y], [x+29, y+12]);
                    rect('#ffedac', x+21, y+12, 16, 6);
                }
                line('rgba(255,255,255,.16)', 4, [x+w*.74, y], [x+w*.3, y+34]);
            }
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }

    // Emit only the exposed faces. One opaque, indexed mesh also serves as the
    // pick target. Local ground center is (0,0,0), the entrance faces +Z.
    function modelBuilder(THREE) {
        const positions = [], normals = [], colors = [], indices = [], uvs = [];
        const color = new THREE.Color();
        const edge = new THREE.Vector3(), normal = new THREE.Vector3(), origin = new THREE.Vector3();
        function face(points, tint, [u, v, w, h] = DARK) {
            const start = positions.length / 3;
            origin.fromArray(points[0]);
            edge.fromArray(points[1]).sub(origin);
            normal.fromArray(points[2]).sub(origin);
            normal.crossVectors(edge, normal).normalize();
            color.set(tint);
            points.forEach(([x, y, z], i) => {
                positions.push(x, y, z);
                normals.push(normal.x, normal.y, normal.z);
                colors.push(color.r, color.g, color.b);
                uvs.push((u + (i === 1 || i === 2 ? w : 0)) / 256, 1 - (v + (i < 2 ? h : 0)) / 256);
                if (i >= 2) indices.push(start, start + i - 1, start + i);
            });
        }

        // Rectangular or chamfered footprint, optionally tapered at the roof.
        function tier(w, h, d, x, y, z, tint, cut = 0, inset = 0, light = DARK) {
            function outline(a, b, level) {
                const corners = cut ? [
                    [-a+cut, b], [a-cut, b], [a, b-cut], [a, -b], [-a, -b], [-a, b-cut]
                ] : [[-a, b], [a, b], [a, -b], [-a, -b]];
                return corners.map(([dx, dz]) => [x+dx, level, z+dz]);
            }
            const base = outline(w/2, d/2, y), top = outline(w/2-inset, d/2-inset, y+h);
            for (let i = 0; i < base.length; i++) {
                const j = (i+1) % base.length;
                face([base[i], base[j], top[j], top[i]], tint, light);
            }
            face(top, tint, light);
        }
        // A sloping fascia, canopy or vertical window. y,z mark the lower edge.
        function panel(w, h, x, y, z, tint, light = DARK, run = 0) {
            const l = x-w/2, r = x+w/2;
            face([[l,y,z], [r,y,z], [r,y+h,z-run], [l,y+h,z-run]], tint, light);
        }
        function sign(w, h, x, y, z, tint, trim) {
            tier(w+.16, h, .24, x, y, z-.68, tint);
            const l = x-w/2-.08, r = x+w/2+.08;
            face([[l,y,z-.56],[l,y,z],[l,y+h,z-.56]], tint);
            face([[r,y,z],[r,y,z-.56],[r,y+h,z-.56]], tint);
            panel(w+.16, h, x, y, z, trim, DARK, .56);
            panel(w, h-.08, x, y+.04, z+.005, tint, SIGN, .56*(h-.08)/h);
        }
        function geometry() {
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
            geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
            geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
            geo.setIndex(indices);
            geo.computeBoundingBox();
            geo.computeBoundingSphere();
            return geo;
        }
        return { tier, panel, face, sign, geometry };
    }

    function cafeModel({ tier, panel, face, sign }) {
        const wood = 0x85634a, cream = 0xefe3cb, brick = 0x678276, pine = 0x2d5048;
        tier(6.6, .12, 2.24, 0, .22, 1.8, 0xb98058);
        tier(5.96, 2, 3.65, 0, .22, -.82, 0xc9ae8a);
        tier(6.06, .28, 3.74, 0, .22, -.82, wood);
        for (const side of [-1, 1]) {
            panel(2.04, 1.39, side*1.72, .51, 1.02, 0x21342f, GLASS);
            for(const q of [-.67,0,.67])panel(.06,1.43,side*1.72+q,.49,1.070,wood);
            panel(2.12,.06,side*1.72,1.18,1.073,wood);
            const x = side*2.99, a = side*1.39;
            face([[x,.54,-.8+a],[x,.54,-.8-a],[x,1.93,-.8-a],[x,1.93,-.8+a]], pine, GLASS);
            // Bistro tables, chairs and low hedges on the terrace.
            tier(.16, .60, .16, side*1.7, .30, 2.22, wood);
            tier(.77, .09, .69, side*1.7, .90, 2.22, cream, .16);
            for (const dx of [-.64,.64]) {
                tier(.38, .39, .46, side*1.7+dx, .30, 2.22, pine);
                panel(.38, .35, side*1.7+dx, .68, 2.42, pine);
            }
            tier(.51, .44, 1.68, side*2.97, .30, 1.95, brick);
            tier(.58, .38, 1.74, side*2.97, .74, 1.95, 0x58864a, .12, .09);
        }
        tier(1.13, 1.72, .18, 0, .30, 1.04, pine);
        panel(.84, 1.26, 0, .59, 1.14, 0x122629, [5,68,54,54]);
        // Pitched striped awning and its hanging valance.
        for (let i = -6; i <= 6; i++) {
            const tint = i%2 ? cream : brick;
            panel(.46, .41, i*.46, 1.75, 1.89, tint, DARK, .9);
            panel(.46, .18, i*.46, 1.57, 1.89, tint);
        }
        tier(6.38, .14, 4.02, 0, 2.16, -.82, wood);
        tier(6.32, .85, 3.96, 0, 2.30, -.82, 0x766b5a, 0, 1.38);
        // Terracotta hip roof, standing seams and chimney.
        for (const side of [-1, 1]) {
            for (let i = -4; i <= 4; i++) {
                const x = i*.38;
                const z = -.82 + side*1.98;
                panel(side*.045, .85, x, 2.314, z, 0xa39a81, DARK, side*1.38);
            }
        }
        tier(3.64, .12, 1.26, 0, 3.15, -.82, 0x8c3925);
        tier(.57, .81, .59, -2.13, 2.46, -1.28, wood);
        tier(.74, .12, .76, -2.13, 3.27, -1.28, cream);
        panel(.43, 0, -2.13, 3.4, -1.08, wood, DARK, .4);
        sign(3.56, .87, 0, 2.49, 1.13, pine, cream);
    }

    function hotelModel({ tier, panel, face, sign }) {
        const stone = 0xe9d8bd, slate = 0x324b50, glass = 0x264955, brass = 0xc6a06b;
        // Recessed lobby, carpet and porte-cochere.
        tier(7.46, 1.77, 5.57, 0, .22, -.39, slate, .52);
        panel(6.32, 1.54, 0, .26, 2.41, 0x28272a, GLASS);
        tier(2.15, .21, 1.15, 0, .22, 2.91, 0xaf3528);
        for (const side of [-1, 1]) {
            tier(.20, 1.47, .2, side*1.6, .22, 3.19, brass);
            tier(.26, .71, .24, side*2.35, .64, 2.46, brass, 0, 0, GOLD);
        }
        tier(3.84, .19, 1.33, 0, 1.69, 2.81, brass, .24);
        tier(3.63, .07, 1.22, 0, 1.88, 2.81, slate, .19);
        panel(3.22, 0, 0, 1.962, 3.34, brass, DARK, .085);
        panel(3.28, .065, 0, 1.74, 3.49, brass, GOLD);
        tier(7.59, .25, 5.8, 0, 1.99, -.4, stone, .53);
        // Wraparound ribbons of glazing, alternating occupied rooms.
        tier(6.04, 6.3, 4.86, 0, 2.24, -.43, glass);
        for (let floor = 0; floor < 5; floor++) {
            const y = 2.24 + floor*1.26;
            const strip = floor%2 ? DETAIL : GLASS;
            panel(5.96, .96, 0, y+.05, 2.01, glass, strip);
            panel(.07,.97,0,y+.045,2.055,brass);
            panel(-5.96, .96, 0, y+.05, -2.88, glass, strip);
            for (const side of [-1, 1]) {
                const x = side*3.04, a = -.43+side*2.39, b = -.43-side*2.39;
                face([[x,y+.05,a],[x,y+.05,b],[x,y+1.01,b],[x,y+1.01,a]], glass, strip);
            }
            tier(6.43, .23, 5.27, 0, y+1.03, -.43, stone);

        }
        // Tall brass fins flank the projecting center bay.
        tier(1.34, 6.55, .50, 0, 2.24, 2.13, slate);
        for (const side of [-1, 1]) {
            tier(.18, 6.55, .6, side*.69, 2.24, 2.15, brass);
            panel(.052, 6.31, side*.69, 2.35, 2.46, brass, GOLD);
        }
        for (let i = 0; i < 5; i++) panel(1.1, .84, 0, 2.4+i*1.26, 2.4, glass, [4,68,57,56]);
        tier(6.55, .25, 5.5, 0, 8.54, -.28, slate, .37);
        tier(6.69, .18, 5.61, 0, 8.79, -.28, stone, .4);
        // A rooftop plunge pool with a timber deck and paired loungers.
        tier(5.98, .07, 4.75, 0, 8.97, -.28, 0xb58057, .25);
        tier(3.69, .12, 2.74, -.88, 9.04, -.92, 0xfff0ce, .38);
        tier(3.37, .02, 2.42, -.88, 9.16, -.92, 0x209fa7, .27);
        for (const x of [1.52, 2.34]) {
            tier(.56, .12, 1.57, x, 9.04, -.78, 0xffedc7);
            panel(.56, .33, x, 9.16, -1.29, stone, DARK, .42);
            panel(.56, 0, x, 9.172, -.23, 0x448781, DARK, .27);
        }
        for (let i = 0; i < 3; i++) {
            const x = -.13 - i*.34, z = -1.24 + i*.27;
            face([[x-.65,9.19,z], [x,9.19,z], [x+.22,9.19,z-.09], [x-.43,9.19,z-.09]], 0x8dd6cb);
        }
        sign(4.62, .96, 0, 9.04, 2.05, slate, brass);
    }

    function casinoModel({ tier, panel, face, sign }) {
        const wine = 0x31534e, plum = 0x172b33, gold = 0xd5ad75, pink = 0x8c4c56;
        tier(8.67, .37, 6.89, 0, .22, -.35, plum, .96);
        tier(8.32, 2.39, 6.53, 0, .59, -.35, wine, .88);
        tier(8.54, .12, 6.75, 0, 2.98, -.35, pink, .91, 0, NEON);
        tier(8.68, .15, 6.89, 0, 3.10, -.35, gold, .98);
        tier(8.39, .17, 6.6, 0, 3.25, -.35, plum, .9);
        // Gold pinstripes and illuminated fans on both wings.
        for (const side of [-1, 1]) {
            const x = side*4.18, a = -.35+side*2.29, b = -.35-side*2.29;
            face([[x,.69,a],[x,.69,b],[x,2.88,b],[x,2.88,a]], plum, DETAIL);
            panel(1.38, 2, side*2.48, .77, 2.93, plum, DETAIL);
            for(const q of [-.47,.47]){panel(.045,1.80,side*2.48+q,.87,2.966,gold);panel(.028,1.45,side*2.48+q+.082,1.02,3.012,0x557c78,DETAIL);}
            tier(.38, 2.93, .41, side*3.23, .59, 2.85, gold);
            panel(.14, 2.49, side*3.23, .8, 3.07, pink, NEON);
        }
        // Broad lit marquee over a red-carpeted staircase.
        tier(3.57, .17, 1.48, 0, .22, 3.18, wine, .26);
        tier(3.12, .2, 1.18, 0, .39, 3.07, pink, .19);
        panel(3, 1.55, 0, .59, 2.94, plum, GLASS);
        tier(4.09, .2, 1.55, 0, 2.14, 3.20, gold, .29, 0, GOLD);
        tier(4.19, .13, 1.58, 0, 2.34, 3.20, wine, .31);

        for (const x of [-.75, 0, .75]) {
            face([[x,2.48,3.83], [x+.24,2.48,3.43], [x,2.48,3.03], [x-.24,2.48,3.43]], gold, GOLD);
        }
        // Setbacks and the radiating brass crown are visible from the city orbit.
        tier(6.76, .42, 4.99, 0, 3.42, -.65, wine, .86);
        tier(6.88, .10, 5.11, 0, 3.84, -.65, gold, .92, 0, GOLD);
        tier(6.52, .12, 4.83, 0, 3.94, -.65, plum, .83);
        tier(4.83, .4, 3.34, 0, 4.06, -.69, wine, .72, .24);
        tier(4.42, .08, 2.93, 0, 4.46, -.69, gold, .48, 0, GOLD);
        tier(4.16, .15, 2.68, 0, 4.54, -.69, plum, .43);
        for (let i = -4; i <= 4; i++) {
            const x = i*.38, h = .51 - Math.abs(i)*.09;
            tier(.23, h, 2.12 - Math.abs(i)*.26, x, 4.69, -.48, gold, 0, 0, i%2 ? DARK : GOLD);
        }
        sign(5.58, 1.31, 0, 3.42, 2.98, plum, gold);
    }

    function createModel(THREE, id) {
        const property = catalogById.get(id);
        if (!property) return null;
        const builder = modelBuilder(THREE);
        builder.tier(property.width, .22, property.depth, 0, 0, 0, 0xa0958a);
        if (id === 'cafe') cafeModel(builder);
        else if (id === 'hotel') hotelModel(builder);
        else casinoModel(builder);
        const geometry = builder.geometry();
        const lights = facadeLights(THREE, property);
        const material = new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: .78, metalness: 0,
            emissiveMap: lights, emissive: lights ? 0xffffff : 0, emissiveIntensity: .82
        });
        material.userData.lightLevels = [.82, 1.24];
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const group = new THREE.Group();
        group.name = 'City property: ' + id;
        group.userData.cityPropertyId = id;
        group.add(mesh);
        return group;
    }

    return Object.freeze({ CATALOG, normalizeState, nextProperty, purchase, incomePerSecond, incomeBetween, offlineRentHours, settleRent, perkRate, offlineOfficeBonus, createModel });
}));
