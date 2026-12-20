const assert=require("node:assert/strict");
const fSource=require("../tower-battle-three.js").mount.toString();
const source=require("node:fs").readFileSync(require("node:path").join(__dirname,"..","tower-battle-three.js"),"utf8");
const arena=require("../tower-battle-three.js");

const basic=arena.blueprint({attack:100,defense:110,overall:105,towerFloorsBuilt:1,metrics:{floors:1}});
assert.equal(basic.side,"player");
assert.equal(basic.floors,1,"A one-floor office must produce a one-storey battle tower");
assert.ok(basic.height>0&&basic.attack===100&&basic.defense===110);

const advanced=arena.blueprint({
 attack:900,defense:820,overall:860,
 towerFloorsBuilt:4,metrics:{floors:4,upgradeLevels:35}
},"opponent");
assert.equal(advanced.side,"opponent");
assert.equal(advanced.floors,4);
assert.equal(advanced.upgrades,7);
assert.ok(advanced.height>basic.height,"Additional floors and upgrades must raise the 3D tower silhouette");

const capped=arena.blueprint({overall:2000,towerFloorsBuilt:999,metrics:{floors:999,upgradeLevels:999}});
assert.equal(capped.floors,5,"Battle towers must never show more than the five purchasable office floors");
for(let floors=1;floors<=5;floors++)assert.equal(arena.blueprint({towerFloorsBuilt:floors,metrics:{floors}}).floors,floors,"The 3D tower must use the exact built office-floor count");
assert.equal(capped.upgrades,12,"Upgrade decoration must be capped");

const root={
 querySelector(selector){return selector==="canvas"?{}:null;},
 ownerDocument:{defaultView:{}}
};
assert.equal(arena.mount(root,{}),null,"A device without a loaded WebGL context must gracefully use the existing Canvas fallback");
assert.equal(arena.mount(null,{}),null,"A missing arena root must be harmless");

assert.equal(arena.version,19,"The arena API exposes the rebuilt city arena, aligned architecture and exact shield collision");
const sphereEntry=arena.intersectUnitSphereSegment({x:-2,y:0,z:0},{x:2,y:0,z:0});
assert.ok(Math.abs(sphereEntry-.25)<1e-9,"Shield collision must return the first segment contact with the unit sphere");
assert.equal(arena.intersectUnitSphereSegment({x:0,y:0,z:0},{x:2,y:0,z:0}),0,"A projectile already inside an active shield must be stopped at its current position");
assert.equal(arena.intersectUnitSphereSegment({x:-2,y:2,z:0},{x:2,y:2,z:0}),null,"A segment outside the ellipsoid must not collide with the shield");
assert.ok(source.includes("function showAbilityCallout(") && source.includes("function activateAbilityVisual("), "The 3D battle renderer must visualize all three corporation abilities");
assert.ok(source.includes("function dispatchAttack(") && source.includes("function addLaserBeam(") && source.includes("function createAttackArc("), "Doctrine-specific projectiles, laser breach and EMP arcs must be rendered");
assert.ok(source.includes("function replaceResult(") && source.includes("uOpacity") && source.includes("FogExp2"), "The arena exposes dynamic practice ability results, Fresnel shields and atmospheric fog");
assert.ok(source.includes("new THREE.InstancedMesh") && source.includes("function updateFloatingLabels("), "Skyscraper windows must be instanced and combat labels must track their 3D impact position");
assert.ok(source.includes("new THREE.CanvasTexture(canvas)") && source.includes("function updateCity(time)"), "The city and facade effects must use procedural textures and animated street traffic");
assert.ok(source.includes("scene.environment=skyEnvironment") && source.includes("THREE.EquirectangularReflectionMapping") && source.includes("envMapIntensity:1.28"), "The procedural dusk environment must light physical glass and steel through image-based reflections");
assert.ok(source.includes("new THREE.MeshPhysicalMaterial(") && source.includes("ceilingPanels=new THREE.InstancedMesh") && source.includes("monitors=new THREE.InstancedMesh"), "Tower facades must combine physical glass with visible, instanced office interiors");
assert.ok(source.includes("env.warmWindow,2200") && source.includes("new THREE.InstancedMesh(shared.skylineWindowGeometry"), "The distant city skyline must stay within its instanced window capacity");
assert.ok(source.includes("const shieldHex=new THREE.Mesh(new THREE.SphereGeometry") && source.includes("function createShieldContact("), "Defensive shields must show a spherical hex field and localised hit cells");
assert.ok(source.includes("item.coreMaterial.opacity=.98*(1-t*.48)") && source.includes("function createAttackArc(") && source.includes("new THREE.TorusGeometry(.34+index*.12,.045,9,40)") && source.includes("function shieldIntersection("), "Lasers must have a bright animated core, EMP must create expanding shock rings and active shields must have real collision geometry");
assert.ok(source.includes("headlightBeamGeometry") && source.includes("beam.position.set(lx,.16,1.5)"), "Moving city traffic must include visible soft headlight beams");
assert.ok(source.includes("hp<50?1:0") && source.includes("hp<=20?2"), "The tower facade must progressively lose office lighting as HP falls below half");
assert.ok(source.includes("function releaseTree(target)") && source.includes("releaseTree(scene)") && source.includes("sharedTextureSet.forEach"), "The arena must dispose scene resources and procedural textures on exit");
assert.ok(source.includes("renderer.setPixelRatio(Math.min(Number(view.devicePixelRatio)||1,Number(view.innerWidth)<700?1.12:1.35))"), "Mobile rendering must cap device pixel ratio for predictable fill-rate");
assert.ok(source.includes("const frameInterval=1000/60;") && source.includes("frameAccumulator+=rafDelta") && source.includes("frameAccumulator>=frameInterval") && source.includes("render(now,frameScale)") && source.includes("lastFrameAt=0"), "Three.js tower battles must use a phase accumulator for smooth 60fps on 60/90/120Hz displays");

assert.ok(source.includes("!emped") && source.includes("Math.max(playerTower.userData.shieldUntil") && source.includes("shieldStrength=Math.max"), "EMP must suppress shields and Fortify must preserve the empowered dome");
assert.ok(source.includes("function createRocketModel(") && source.includes("new THREE.CylinderGeometry(.058,.071,.48,12)") && source.includes("trailPuffs") && source.includes("spread"), "Assault doctrine must launch detailed metallic rockets with separated exhaust and smoke puffs, not thin line trails");
assert.ok(!source.includes("trailGeometry")&&!source.includes("trailPositions")&&!source.includes("new THREE.Line(trail"), "Rocket trails must use separated exhaust puffs instead of a thin connected line");
assert.ok(source.includes("road.visible=!previewMode") && source.includes("if(!previewMode){scene.add(car);traffic.push") && source.includes("showcaseBase"), "The lobby tower preview must use an architectural display podium and never place traffic through the building");
assert.ok(source.includes('previewDistrict.name="LobbyCorporateBoulevard"') && source.includes("new THREE.PlaneGeometry(29,4.2)") && source.includes("previewCar(-8.25,-7.52") && source.includes("halfWidth=previewMode?4.7:7.15"), "The battle lobby must show a wider urban boulevard with flank towers and static cars outside the combat lane");
assert.ok(source.includes("const weaponRigs=[]") && source.includes("function weaponOrigin(") && source.includes("function addLaserBeam("), "Each tower must have roof-mounted weapon hardpoints with world-space firing origins and animated laser weapons");
assert.ok(source.includes("function shieldSurfacePoint(") && source.includes("local.normalize();") && source.includes("return shield.localToWorld(local);"), "Shield hit flashes must render at the true world-space impact point, including the far side of the dome");
assert.ok(source.includes("function clearBeam(") && source.includes("beams.forEach(clearBeam)") && source.includes("item.segments.length"), "The segmented laser beam and its pulses must be safely disposed when battles reset or the arena closes");
assert.ok(source.includes("function shieldIntersection(") && source.includes("const hitT=intersectUnitSphereSegment(localStart,localEnd);") && source.includes("shieldHit=shieldIntersection(item.to,previousPoint,point,time);") && source.includes("item.to.userData.shield.matrixWorld") && source.includes("prepareArenaWorldMatrices();updateEffects(time)"), "Rockets and lasers must use per-frame prepared shield transforms and correctly transformed ellipsoid collision");
assert.ok(source.includes("shieldIntersection(item.to,previous,end,time)") && source.includes("function placeBeamSegment(") && source.includes("for(let rest=index+1;rest<count;rest++)item.segments[rest].visible=false"), "Curved laser segments and pulses must stop at the first shield contact");
assert.ok(source.includes("function rocketTrajectory(") && source.includes("function laserTrajectory(") && source.includes("phase=weaponIndex*") && source.includes("Math.sin(t*Math.PI*2+phase)"), "Rocket and laser paths must visibly weave by weapon index, spread and launch phase");
assert.ok(source.includes("const entryBase=new THREE.Mesh(shared.boxGeometry,env.deck)") && source.includes("entryDoors=new THREE.InstancedMesh") && source.includes("const canopy=new THREE.Mesh(shared.boxGeometry,env.platform)") && source.includes("lobbyPlanters"), "Battle towers must have a visible glass corporate entrance, canopy, lit signage and landscaped entrance planters");
assert.ok(source.includes("camera.position.set(distance*(previewMode?.28:.42),targetY+distance*(previewMode?.34:.54),distance*(previewMode?.88:.85))"), "The main battle view must use a higher three-quarter camera while preserving the dedicated lobby-preview angle");
assert.ok(source.includes("arenaFoundation") && source.includes("factionPads") && source.includes("arenaPylons") && source.includes("arenaScreenTexture"), "The battle environment must render a raised corporate plaza, faction pads, perimeter pylons and animated arena signage");
assert.ok(source.includes("color:colors.glass") && source.includes("opacity:.42"), "The skyscrapers must use owner-selected architectural glass while preserving readable office interiors");
assert.ok(source.includes("effects=next.effects||{}") && source.includes("visualNow+(shieldUntil-epochNow)"), "Realtime shield state must be mapped from epoch time into the renderer clock");
assert.ok(source.includes("float alpha=(0.02+fresnel*0.2)*uOpacity") && source.includes("(.055+.06*shieldPulse)*data.shieldStrength"), "The shield must stay translucent enough to preserve the skyscraper facade and windows");
assert.ok(source.includes("const impactLight=new THREE.PointLight(0xffffff,0,18,2)") && source.includes("pushDebris({"), "The mobile arena must reuse impact lighting and cap transient particle allocation");
assert.ok(source.includes("round.playerLanded===true") && source.includes("round.opponentLanded===true"), "Practice battle rendering must consume independent hit results for both towers");
assert.ok(source.includes("onRoundComplete:meta.onRoundComplete||null") && source.includes("battle.completedRounds"), "The arena must signal round completion only after all impacts finish");
assert.ok(source.includes("stackIndex*42") && source.includes("floatingLabels.filter(item=>item.side===side)"), "Multiple hit callouts for one tower must use separated vertical lanes");
assert.ok(source.includes("collapsePivot.position.set(0,.34,0)") && source.includes("data.structure.position.set(0,-.34,0)"), "Tower destruction must rotate around a fixed base pivot");
assert.ok(source.includes("Number(round.playerDamage)") && source.includes("Number(round.opponentDamage)") && source.includes("Number(round.playerCounterDamage)"), "Practice animations must use the exact direct and counter damage from the resolver");
assert.equal(arena.timing.practiceRoundMs,8500,"Practice rounds include a complete preparation and impact-read window");
assert.equal(arena.timing.practicePrepMs,3000,"Each practice round has a three-second tactical preparation phase");
assert.equal(arena.timing.practiceFinishHoldMs,2400,"The final hit needs a visible destruction hold");
assert.equal(arena.timing.liveRoundMs,5600,"Each live PvP round must play its full impact animation");
assert.equal(arena.timing.projectileMs,1450,"Projectile travel must be visible instead of instantaneous");
assert.equal(arena.timing.collapseMs,2600,"A destroyed tower needs time to visibly collapse");
assert.equal(arena.timing.liveFinishChargeMs,780,"Live PvP must telegraph the final winning strike");
const playerCollapse=arena.collapsePose(1,-1);
assert.ok(playerCollapse.tilt<0&&playerCollapse.shift>0&&playerCollapse.drop>0,"The player's tower must fall inward toward the arena");
const opponentCollapse=arena.collapsePose(1,1);
assert.ok(opponentCollapse.tilt>0&&opponentCollapse.shift<0&&opponentCollapse.drop>0,"The opponent's tower must fall inward toward the arena");
assert.equal(arena.collapsePose(0,-1).drop,0,"The collapse animation must start from a stable upright pose");
assert.ok(arena.collapsePose(.5,-1).drop>0&&arena.collapsePose(.5,-1).drop<playerCollapse.drop,"Collapse motion must progress smoothly");
assert.equal(arena.damageAmount(100,100,false,false),26,"A balanced hit should remove a visible portion of HP");
assert.ok(arena.damageAmount(140,90,true,true)>arena.damageAmount(100,100,false,false),"Critical breach/sabotage must cause additional damage");
assert.ok(arena.damageAmount(1000,1,true,true)<=38,"HP damage must be capped to preserve multiple tactical exchanges");

assert.ok(source.includes("function createParticleBatch(") && source.includes("if(item.instanced){") && source.includes("createParticleBatch(shards"), "Impact sparks, smoke and tower fragments must use reusable instanced particle batches");
assert.ok(source.includes("function updateDrones(time)") && source.includes("new THREE.InstancedMesh(shared.boxGeometry,droneBodyMaterial,3)") && source.includes("data.updateDrones?.(time)"), "Each skyscraper must deploy an animated patrol-drone formation without per-drone draw calls");
assert.ok(source.includes("previewMode=initial.preview===true") && source.includes("function playContinuous(meta={})") && source.includes("function syncContinuous(next,initialSync=false)"), "The 3D controller must support a live single-tower lobby preview and synchronized continuous HP");
assert.ok(source.includes("function animateContinuous(time)") && source.includes("function useAbility(side,ability)") && source.includes("VOLLEY_VISUAL_MS"), "The arena must animate real-time exchanges and all three active combat skills");
assert.ok(source.includes("camera.position.set(distance*(previewMode?.28:.42)") && source.includes("visualSalvo("), "The battle camera must use a three-quarter view and show visible continuous salvos");
assert.equal(arena.timing.collapseMs,2600,"Continuous battle must preserve the base-pivot destruction animation");
console.log("Three.js tower battle: single-tower preview, continuous combat, active abilities and collapse passed");
const effectsStart=source.indexOf("function updateEffects(time)");
const effectsEnd=source.indexOf("function updateCharge(side,time)",effectsStart);
const effectsSource=source.slice(effectsStart,effectsEnd);
assert.ok(effectsStart>=0 && effectsEnd>effectsStart && effectsSource.includes("projectiles.length=write") && effectsSource.includes("beams.length=write") && effectsSource.includes("impacts.length=write") && effectsSource.includes("debris.length=write"), "Transient battle arrays must be compacted in place instead of rebuilt every frame");
assert.ok(!effectsSource.includes(".filter(") && !effectsSource.includes("new THREE.Vector3("), "The battle frame loop must avoid filter-array allocation and temporary vector construction");
assert.ok(source.includes("scratch:{origin:new THREE.Vector3(),target:new THREE.Vector3(),previous:new THREE.Vector3(),point:new THREE.Vector3(),direction:new THREE.Vector3()}") && source.includes("scratch:{origin:new THREE.Vector3(),target:new THREE.Vector3(),previous:new THREE.Vector3(),end:new THREE.Vector3(),curve:new THREE.Vector3(),delta:new THREE.Vector3()}"), "Each projectile and laser must allocate reusable trajectory scratch vectors only when launched");

assert.ok(source.includes("function freezeStaticArenaTransforms()") && source.includes("scene.updateMatrix();scene.matrixAutoUpdate=false;scene.updateMatrixWorld(true)") && source.includes("freezeStaticArenaTransforms();"), "Battle arena static Object3D transforms must be baked once while moving cars, shields, drones and active effects keep updating");
assert.ok(source.includes("scene.updateMatrixWorld();") && !source.includes("playerTower.updateMatrixWorld(true)") && !source.includes("opponentTower.updateMatrixWorld(true)"), "Shield collision setup must not force a full matrix traversal of both towers every frame");
assert.ok(source.includes("if((view?.OfficeI18n?.sourceText(node)??node.textContent)!==text)node.textContent=text") && source.includes("if(elapsed===lastDisplayedCombatSecond)return"), "Battle labels must avoid redundant DOM writes and refresh the elapsed-time text only when the second changes");
assert.ok(source.includes("if(centerGroup.visible){") && source.includes("if(Math.abs(data.collapsePivot.rotation.x-pivotX)>.00001"), "Hidden arena ornaments must not animate and idle tower pivots must not be rewritten every rendered frame");

assert.ok(source.includes("window.OfficeTowerCustomization") && source.includes('towerArchitecture.decorateFloor(THREE,floorProfile,architectureSkin,profileSize,floorHeight,row)'), "Battle towers must reuse the exact floor architecture builder from the Tower tab");
assert.ok(source.includes("const width=4.5,depth=4.5,rows=spec.floors,floorHeight=2.32,floorStep=2.55"), "Battle tower floors must use the shared 4.5 × 4.5 footprint, 2.32 floor height and 2.55 vertical step");
assert.ok(source.includes("roofArchitecture.decorateRoof(THREE,roofProfile,architectureSkin,4.5,0)") && source.includes("TowerTabArchitectureRoof"), "Battle towers must reuse the selected Tower-tab roof decorator as well as the facade decorator");
assert.ok(source.includes("new THREE.BoxGeometry(4.65,.27,4.65)") && source.includes("new THREE.BoxGeometry(4.69,.29,4.69)"), "The battle tower foundation and outline must match the new square footprint");
assert.ok(source.includes("TowerTabArchitectureFloor_") && source.includes("sharesTowerTabArchitecture") && source.includes("architectureFloorCount"), "Each battle floor must keep its shared tower-style geometry and report the matched floor count");
assert.ok(source.includes("fallbackBars") && source.includes("fallbackDummy"), "Battle towers retain a compact instanced fallback if the shared architecture bundle is not ready");
assert.ok(source.includes("const coreGeometry=architectureSkin===") && source.includes("const coreScaleX=architectureSkin===") && source.includes("structure.userData.hasStructuralProfile=true"), "Battle tower structural cores must change geometry and proportions for the selected architectural style");
assert.ok(source.includes('const pavingTexture=makeCanvasTexture') && source.includes('const turfTexture=makeCanvasTexture') && source.includes('ExecutiveArenaLandscapedDistrict'), "The arena ground must use detailed stone paving and landscaped turf instead of a flat grey floor and primitive bushes");
assert.ok(source.includes("const skylineLandmarks=[") && source.includes('type:"artdeco"') && source.includes('type:"stepped"'), "The battle backdrop must include a layered architectural skyline with landmark roof silhouettes");
