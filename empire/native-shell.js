/* Import the same nodes and CSS rules into a separate tree. Original IDs,
 * responsive rules, animations and pseudo elements remain usable here.
 * No document-level queries or purchase listeners can reach these clones. */
window.OfficeEmpireNativeShell=(()=>{
 const copy=n=>n?.cloneNode(true),find=(root,id)=>root?.querySelector('#'+id);
 function mount(dialog){
  const shadow=document.createElement('div');
  dialog.append(shadow);
  const tree=shadow.attachShadow({mode:'open'});
  for(const sheet of document.styleSheets){
   if(sheet.disabled||sheet.href?.includes('/empire/'))continue;
   try{
    const style=document.createElement('style');
    style.textContent=Array.from(sheet.cssRules,r=>r.cssText).join('\n');
    style.media=sheet.media.mediaText;tree.append(style);
   }catch{/* External fonts are inherited from the document. */}
  }
  const html=document.documentElement.cloneNode(false),body=document.body.cloneNode(false);
  body.classList.remove('tower-overview-active','office-empire-city-focus','office-guest-readonly');
  body.classList.add('office-main-floor-active');
  html.append(body);tree.append(html);
  const style=document.createElement('style');
  style.textContent='html,body,#app,#page-floor{display:contents!important} .empire-global-page [data-native-root]:not([data-native-root=nav]):not([data-native-root=top]){display:none!important} .empire-global-page .bottom-nav{z-index:501!important} #shop .sprite-preview{object-fit:contain} #shop .item strong{white-space:nowrap}';
  tree.append(style);
  const app=document.getElementById('app').cloneNode(false),page=document.getElementById('page-floor').cloneNode(false);
  page.classList.add('active');app.append(page);body.append(app);
  return {tree,body,app,page}
 }
 function capture(){
  const get=id=>copy(document.getElementById(id)),shop=document.getElementById('shop');
  const top=get('topHud'),bottom=copy(document.querySelector('.bottom-nav')),foot=get('floorActions'),elevator=get('buildingFloorSwitcher');
  for(const id of ['viewBanner','devButton','towerOverviewOpen'])find(top,id)?.remove();
  foot.style.display='flex';elevator.style.display='grid';elevator.classList.remove('expanded');
  bottom.querySelector('.nav-more-menu')?.remove();
  const store=shop.cloneNode(false),install=get('buildPreviewBar');
  store.classList.add('open');install.classList.add('show');
  const card=copy(shop.querySelector('.item[data-type=desk]')||shop.querySelector('.item'));
  card.replaceChildren(...card.querySelectorAll('b,small,strong'));
  card.className='item';card.removeAttribute('style');
  return {top,foot,bottom,store,cats:get('shopCategories'),cards:shop.querySelector('.shop-items-scroll').cloneNode(false),
   card,install,elevator,quick:get('officeTools'),tools:get('officeQuickActions'),rating:get('officeRankOpen'),zoom:get('officeZoom'),
   updates:get('officeUpdatesOpen'),board:get('boardOpen'),more:get('navMoreMenu')};
 }
 function shown(n){if(n)n.hidden=false}
 return {capture,copy,find,shown,mount}
})();
