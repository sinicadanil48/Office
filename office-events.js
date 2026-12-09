(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.OfficeGameEvents = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  function collectCompanyObjects(buildingFloors, floorLayouts) {
    const floors = Array.isArray(buildingFloors) ? buildingFloors : [];
    const layouts = floorLayouts && typeof floorLayouts === "object" ? floorLayouts : {};
    return floors.flatMap(floor => {
      if (!floor || !Number.isInteger(Number(floor.id))) return [];
      const floorId = Number(floor.id);
      const objects = Array.isArray(layouts[floorId]) ? layouts[floorId] : [];
      return objects
        .filter(object => object && typeof object.type === "string")
        .map(object => ({ floorId, object }));
    });
  }

  function collectFloorObjects(floorId, floorLayouts) {
    const id = Number(floorId);
    if (!Number.isInteger(id) || id < 0) return [];
    const layouts = floorLayouts && typeof floorLayouts === "object" ? floorLayouts : {};
    const objects = Array.isArray(layouts[id]) ? layouts[id] : [];
    return objects
      .filter(object => object && typeof object.type === "string")
      .map(object => ({ floorId: id, object }));
  }

  function eligibleIncidents(definitions, entries) {
    const incidents = Array.isArray(definitions) ? definitions : [];
    const objects = Array.isArray(entries) ? entries : [];
    return incidents.filter(incident => {
      if (!incident || typeof incident !== "object") return false;
      const hasRequired = !incident.requires ||
        objects.some(entry => entry.object?.type === incident.requires);
      const anyRequired = !Array.isArray(incident.requiresAny) ||
        incident.requiresAny.length === 0 ||
        incident.requiresAny.some(type => objects.some(entry => entry.object?.type === type));
      return hasRequired && anyRequired;
    });
  }

  function hasCyberSecurityFacility(entries) {
    return (Array.isArray(entries) ? entries : []).some(entry =>
      entry.object?.type === "security" || entry.object?.type === "itsec"
    );
  }

  function cyberSecurityLevel(entries) {
    return (Array.isArray(entries) ? entries : []).reduce((level, entry) => {
      if (entry.object?.type !== "security" && entry.object?.type !== "itsec") return level;
      return Math.max(level, Math.max(1, Math.min(4, Number(entry.object.level) || 1)));
    }, 0);
  }

  function findIncidentTarget(incident, entries) {
    const fallbackTypes = Array.isArray(incident?.requiresAny) ? incident.requiresAny :
      (incident?.requires ? [incident.requires] : []);
    const preferred = {
      printer: ["printer"],
      server_heat: ["server"],
      network_outage: ["server"],
      desk: ["desk"],
      power: ["server", "itinfra", "itservice", "security", "itsec", "desk", "ceo"],
      request: ["desk", "ceo", "manager", "sysadmin", "reception"],
      client_order: ["reception", "ceo", "desk", "agency_contract_hub", "agency_project", "agency_studio"],
      investor_visit: ["invest_terminal"],
      media_request: ["media_ads", "media_studio"],
      trade_signal: ["trade_terminal"],
      security_audit: ["security", "itsec"]
    };
    const types = preferred[incident?.id] || fallbackTypes;
    return (Array.isArray(entries) ? entries : []).find(entry =>
      entry.object && types.includes(entry.object.type)
    ) || null;
  }

  return {
    collectCompanyObjects,
    collectFloorObjects,
    eligibleIncidents,
    hasCyberSecurityFacility,
    cyberSecurityLevel,
    findIncidentTarget
  };
});
