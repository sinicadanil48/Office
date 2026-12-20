"use strict";
function createAds() {
    const config = window.OfficeAdConfig;
    const block = config?.blockId || "66572";
    const endpoint = "https://lptshcqnuqfdrrffiwat.supabase.co/functions/v1/adsgram-reward";
    let initData = window.Telegram?.WebApp?.initData || "", controller, locked = false, ready = false;
    let remaining = 0;
    let membership = null;
    const member = () => membership && membership.deadline > performance.now() ? membership : null;
    async function purchase(open) {
        const old = membership?.until;
        const { url } = await board("invoice");
        if (typeof url !== "string" || !url.startsWith("https://t.me/"))
            throw Error("Не удалось создать счёт");
        const result = await new Promise(resolve => open(url, resolve));
        if (result === "paid" || result === "pending") {
            return confirmMembership(old);
        }
        return result;
    }
    async function confirmMembership(old) {
        for (let i = 0; i < 5; i++) {
            await refresh();
            if (member() && membership?.until !== old)
                return "active";
            await new Promise(resolve => setTimeout(resolve, 1500));
        }
        return "pending";
    }
    async function setTrial(enabled) {
        if (locked)
            throw Error("Дождитесь обновления статуса.");
        locked = true;
        notify();
        try {
            const { ok, state } = await board(enabled ? "trial" : "trial-off");
            if (ok !== true || (state !== "trial" && state !== "off" && state !== "member"))
                throw Error("Не удалось изменить тестовый режим.");
            await request("status");
            return state;
        }
        finally {
            locked = false;
            notify();
        }
    }
    async function board(action, ids = [], matchId) {
        if (!initData)
            throw Error("Откройте игру в Telegram");
        const response = await fetch(endpoint.replace("adsgram-reward", "board-pass"), {
            method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
            body: JSON.stringify({ action, ids, initData, matchId }), signal: AbortSignal.timeout(10000)
        });
        if (response.status === 401)
            throw Error("Сессия истекла. Откройте игру заново из Telegram.");
        if (response.status === 403 && (action === "trial" || action === "trial-off"))
            throw Error("Этот Telegram-аккаунт не имеет тестового доступа.");
        if (!response.ok)
            throw Error("Сервис Board Pass недоступен");
        return response.json();
    }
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
            ready = r.enabled !== false;
            remaining = r.remaining;
            membership = r.boardUntil && r.joined && r.number ? Object.freeze({
                until: r.boardUntil, joined: r.joined, number: r.number,
                deadline: performance.now() + Date.parse(r.boardUntil) - Date.parse(r.now)
            }) : null;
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
    function playAd(current, options) {
        const events = new Map();
        let timer, success = false;
        let abort;
        const result = new Promise((resolve, reject) => {
            const listen = (name, handler) => {
                if (!current.addEventListener || !current.removeEventListener)
                    return;
                events.set(name, handler);
                current.addEventListener(name, handler);
            };
            const deadline = (ms, message) => { clearTimeout(timer); timer = setTimeout(() => reject(Error(message)), ms); };
            abort = () => reject(Error("Просмотр отменён"));
            if (options.signal?.aborted) {
                abort();
                return;
            }
            options.signal?.addEventListener("abort", abort, { once: true });
            const reportsStart = !!current.addEventListener && !!current.removeEventListener;
            deadline(reportsStart ? 12000 : 90000, "Время загрузки или показа истекло");
            listen("onStart", () => { options.onPhase?.("playing"); deadline(90000, "Время показа истекло"); });
            listen("onReward", () => resolve({ done: true }));
            listen("onSkip", () => reject(Error("Просмотр не завершён")));
            listen("onError", () => reject(Error("Реклама прервалась")));
            listen("onBannerNotFound", () => reject(Error("Сейчас нет доступных роликов")));
            listen("onNonStopShow", () => reject(Error("Подождите перед следующим показом")));
            listen("onTooLongSession", () => reject(Error("Откройте игру заново, чтобы посмотреть рекламу")));
            current.show().then(resolve, reject);
        });
        return result.then(reply => {
            if (reply?.done !== true || reply.error)
                throw Error("Просмотр не завершён");
            success = true;
        }).finally(() => {
            clearTimeout(timer);
            if (abort)
                options.signal?.removeEventListener("abort", abort);
            for (const [name, handler] of events)
                current.removeEventListener?.(name, handler);
            if (!success)
                try {
                    current.destroy?.();
                }
                catch { }
        });
    }
    async function showRewardedAd(placement, options = {}) {
        if (locked || !ready || (!member() && !window.Adsgram))
            throw Error("Реклама пока недоступна");
        if (options.signal?.aborted)
            throw Error("Просмотр отменён");
        locked = true;
        notify();
        let id, completed = false;
        try {
            const start = await request("begin", placement);
            if (start.status === "granted" && start.id && start.placement === placement && member())
                return;
            if (start.status === "limit") {
                // Quota changes between status and a click should simply hide the offer.
                remaining = 0;
                const unavailable = new Error();
                unavailable.name = "RewardNotOffered";
                throw unavailable;
            }
            if (start.status !== "ok" || !start.id)
                throw Error("Дождитесь следующего показа");
            id = start.id;
            if (!window.Adsgram)
                throw Error("Реклама пока недоступна");
            controller ?? (controller = window.Adsgram.init({ blockId: block, debug: config?.dev === true }));
            await playAd(controller, options);
            completed = true;
            options.onPhase?.("checking");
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
    return { board, purchase, setTrial, get member() { return member(); }, showRewardedAd, refresh, left, get busy() { return locked; }, get ready() { return ready && (!!member() || !!window.Adsgram); },
        get remaining() { return remaining; }, };
}
window.OfficeAds = createAds();
