"use strict";
function createAds() {
    const config = window.OfficeAdConfig;
    const block = config?.blockId || "66555";
    const endpoint = "https://lptshcqnuqfdrrffiwat.supabase.co/functions/v1/adsgram-reward";
    let initData = "", controller, locked = false, ready = false;
    let remaining = 0, coupon = null;
    const deadlines = { turbo: 0, profit: 0, retry: 0 };
    const left = (key) => Math.max(0, Math.ceil((deadlines[key] - performance.now()) / 1000));
    const notify = () => window.dispatchEvent(new Event("office-ads"));
    async function request(action, placement, id) {
        const abort = new AbortController(), timeout = setTimeout(() => abort.abort(), 8000);
        try {
            const res = await fetch(endpoint, { method: "POST", signal: abort.signal, cache: "no-store",
                headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, block, initData, placement, id }) });
            if (!res.ok)
                throw Error("Сервис наград недоступен");
            const r = await res.json();
            if (r.status === "disabled") {
                ready = false;
                throw Error("Реклама пока недоступна");
            }
            if (!Number.isInteger(r.remaining) || !Number.isFinite(Date.parse(r.now)))
                throw Error("Нет подтверждения сервера");
            ready = true;
            remaining = r.remaining;
            coupon = r.coupon;
            for (const k of ["turbo", "profit", "retry"]) {
                const end = r[k];
                deadlines[k] = end ? performance.now() + Date.parse(end) - Date.parse(r.now) : 0;
            }
            return r;
        }
        finally {
            clearTimeout(timeout);
        }
    }
    async function refresh(data = initData) {
        if (!data || locked)
            return;
        initData = data;
        locked = true;
        try {
            await request("status");
        }
        catch {
            ready = false;
        }
        finally {
            locked = false;
            notify();
        }
    }
    async function showRewardedAd(placement) {
        if (locked || !ready || !window.Adsgram)
            throw Error("Реклама пока недоступна");
        locked = true;
        notify();
        let id, completed = false;
        try {
            controller ?? (controller = window.Adsgram.init({ blockId: block, ...(config?.dev ? { debug: true } : {}) }));
            const start = await request("begin", placement);
            if (start.status !== "ok" || !start.id)
                throw Error(start.status === "limit" ? "Лимит просмотров исчерпан" : "Дождитесь следующего показа");
            id = start.id;
            const result = await controller.show();
            if (result?.done === false)
                throw Error("Просмотр не завершён");
            completed = true;
            for (let i = 0; i < 12; i++) {
                const reply = await request("claim", placement, id);
                if (reply.status === "granted" && reply.id === id && reply.placement === placement)
                    return;
                if (reply.status !== "waiting")
                    break;
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
            throw Error("Сервер не подтвердил просмотр");
        }
        finally {
            if (id && !completed)
                await request("cancel", placement, id).catch(() => { });
            locked = false;
            notify();
        }
    }
    async function spend(token) {
        if (locked || token !== coupon)
            return false;
        locked = true;
        notify();
        try {
            return (await request("consume", undefined, token)).status === "spent";
        }
        catch {
            return false;
        }
        finally {
            locked = false;
            notify();
        }
    }
    return { showRewardedAd, spend, refresh, left, get busy() { return locked; }, get ready() { return ready && !!window.Adsgram; },
        get remaining() { return remaining; }, get coupon() { return coupon; } };
}
window.OfficeAds = createAds();
