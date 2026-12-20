(function (root) {
  "use strict";
  const doc = root.document;
  if (!doc) return;
  const byId = id => doc.getElementById(id);
  const call = (name, ...args) => {
    const fn = root.OfficeBusinessActions?.[name] || root[name];
    if (typeof fn === "function") return fn(...args);
  };
  function dispatchBusinessAction(event) {
    const target = event.target;
    if (!target || !target.closest) return;
    let button = target.closest("#businessRefreshBtn");
    if (button) { call("businessForceRefresh"); return; }
    button = target.closest("[data-business-accept]");
    if (button) { call("businessAccept", button.dataset.businessAccept); return; }
    button = target.closest("[data-agency-assign]");
    if (button) { call("businessAgencyAssign", button.dataset.agencyAssign, button.dataset.staffId); return; }
    button = target.closest("[data-agency-hire]");
    if (button) { call("businessAgencyHire", button.dataset.agencyHire); return; }
    button = target.closest("[data-train-kind][data-train-staff]");
    if (button) { call("officeTrainCompanyStaff", button.dataset.trainKind, button.dataset.trainStaff); return; }
    button = target.closest("[data-branch-hire]");
    if (button) { call("businessBranchStaffHire", button.dataset.branchHire); return; }
    button = target.closest("[data-branch-staff-toggle]");
    if (button) { call("businessBranchStaffToggle", button.dataset.branchStaffToggle); return; }
    button = target.closest("[data-branch-media]");
    if (button) { call("businessBranchStartMedia", button.dataset.branchMedia); return; }
    if (target.closest("[data-branch-media-claim]")) { call("businessBranchClaimMedia"); return; }
    button = target.closest("[data-branch-trade]");
    if (button) { call("businessBranchStartTrade", button.dataset.branchTrade); return; }
    if (target.closest("[data-branch-trade-claim]")) { call("businessBranchClaimTrade"); return; }
    button = target.closest("[data-branch-invest]");
    if (button) { call("businessBranchStartInvest", button.dataset.branchInvest); return; }
    if (target.closest("[data-branch-invest-claim]")) { call("businessBranchClaimInvest"); return; }
    if (target.closest("[data-open-development]")) { call("go", "development"); call("developmentSelectNode", "stage2"); return; }
    if (target.closest("[data-open-agency-development]")) { call("go", "development"); call("developmentSelectNode", "agency"); }
  }

  function init() {
    if (doc.documentElement.dataset.officeTycoonOverhaul === "1") return;
    doc.documentElement.dataset.officeTycoonOverhaul = "1";

    const offers = byId("businessOffers");
    const branchOps = byId("businessBranchOps");
    if (branchOps) {
      const parking = doc.createElement("div");
      parking.id = "officeBranchOpsParking";
      parking.hidden = true;
      doc.body.appendChild(parking);
      parking.appendChild(branchOps);
    }

    const actions = byId("officeQuickActions");
    if (actions && !actions.querySelector("[data-quick-offers]")) {
      const offerButton = doc.createElement("button");
      offerButton.type = "button";
      offerButton.dataset.quickOffers = "";
      offerButton.setAttribute("aria-label", "Предложения и контракты");
      offerButton.title = "Предложения и контракты";
      offerButton.innerHTML = '<span class="office-quick-offer-icon">▤</span><span class="office-quick-offer-count" data-offer-count>0</span>';
      actions.appendChild(offerButton);
      offerButton.addEventListener("click", openOffers);
    }

    function refreshOfferCount() {
      const count = offers ? offers.querySelectorAll('[data-business-accept]:not(:disabled)').length : 0;
      const badge = actions?.querySelector("[data-offer-count]");
      if (badge) {
        badge.textContent = count > 99 ? "99+" : String(count);
        badge.hidden = count < 1;
      }
      const headerCount = byId("officeOfferHeaderCount");
      if (headerCount) headerCount.textContent = count + " ДОСТУПНО";
      const button = actions?.querySelector("[data-quick-offers]");
      if (button) button.setAttribute("aria-label", "Предложения и контракты. Доступно: " + count);
    }
    function openOffers() {
      root.OfficeBusinessActions.go("tasks");
      root.OfficeBusinessActions.businessSelectView("businessOffers");
    }
    root.officeOpenOffers = openOffers;
    if (offers && typeof root.MutationObserver === "function") {
      const observer = new root.MutationObserver(refreshOfferCount);
      observer.observe(offers, {childList:true, subtree:true, attributes:true, attributeFilter:["disabled"]});
    }
    if (typeof root.businessRender === "function" && !root.businessRender.__officeOffersCountWrapped) {
      const originalRender = root.businessRender;
      const wrappedRender = function () {
        const result = originalRender.apply(this, arguments);
        refreshOfferCount();
        return result;
      };
      wrappedRender.__officeOffersCountWrapped = true;
      root.businessRender = wrappedRender;
    }

    function mountSpecializations() {
      const quickPanel = byId("officeQuickPanel");
      const content = byId("officeQuickContent");
      if (!quickPanel || !content || !branchOps) return;
      let dock = byId("officeSpecializationsDock");
      if (!dock) {
        dock = doc.createElement("section");
        dock.id = "officeSpecializationsDock";
        dock.className = "office-specializations-shell";
        dock.innerHTML =
          '<div class="office-specializations-heading"><div><small>БИЗНЕС-НАПРАВЛЕНИЯ</small><h3>Специализации и операции</h3></div><span>УПРАВЛЕНИЕ</span></div>' +
          '<p class="office-specializations-copy">Нанимайте профильную команду и запускайте медиа, торговые и инвестиционные операции. Состав и результаты сохраняются в корпорации.</p>';
      }
      content.appendChild(dock);
      dock.appendChild(branchOps);
      if (!quickPanel.dataset.officeBusinessActionsBound) {
        quickPanel.addEventListener("click", event => {
          if (event.target.closest("#businessBranchOps")) dispatchBusinessAction(event);
        });
        quickPanel.dataset.officeBusinessActionsBound = "1";
      }
    }

    const originalQuickOpen = root.officeOpenQuickPanel;
    if (typeof originalQuickOpen === "function" && !originalQuickOpen.__officeSpecialtiesWrapped) {
      const wrappedQuickOpen = function (kind) {
        const result = originalQuickOpen.apply(this, arguments);
        if (kind === "employee") mountSpecializations();
        return result;
      };
      wrappedQuickOpen.__officeSpecialtiesWrapped = true;
      root.officeOpenQuickPanel = wrappedQuickOpen;
    }

    // This lobby already owns the Telegram-aware league toggle. Retire the duplicate office toggle,
    // but keep its hidden DOM node because updateUI still refreshes its pressed-state label.
    const oldModePanel = doc.querySelector(".cab-mode-panel");
    if (oldModePanel) {
      oldModePanel.hidden = true;
      oldModePanel.setAttribute("aria-hidden", "true");
      oldModePanel.classList.add("office-mode-switch-retired");
    }

    refreshOfferCount();
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
})(window);
