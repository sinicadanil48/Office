(() => {
 "use strict";
 const version="hospitality-release-v1", id="hospitalityReleaseNotice";
 const assets=new URL("hospitality-pilot/hall-previews/",document.currentScript.src);
 const copy={
  ru:{kicker:"ОБНОВЛЕНИЕ · НЕДВИЖИМОСТЬ",title:"В городе открылись кафе и отель",cafe:"Кафе",hotel:"Отель",business:"БИЗНЕС",menu:"Меню",team:"Команда",tables:"Столики",rooms:"Номера",staff:"Персонал",service:"Сервис",wallet:"Общий игровой баланс",income:"Доходы от заведений, пока игра открыта",cta:"Открыть недвижимость",later:"Позже",close:"Закрыть",news:"Новости обновления · Кафе и отель"},
  uk:{kicker:"ОНОВЛЕННЯ · НЕРУХОМІСТЬ",title:"У місті відкрилися кафе й готель",cafe:"Кафе",hotel:"Готель",business:"БІЗНЕС",menu:"Меню",team:"Команда",tables:"Столики",rooms:"Номери",staff:"Персонал",service:"Сервіс",wallet:"Спільний ігровий баланс",income:"Доходи від закладів, поки гру відкрито",cta:"Відкрити нерухомість",later:"Пізніше",close:"Закрити",news:"Новини оновлення · Кафе й готель"}
 };
 const features={cafe:[["menu","menu"],["team","people"],["tables","build"]],hotel:[["rooms","bed"],["staff","people"],["service","spark"]]};
 const release={
  version,id,persist:true,retryMs:60000,titleId:"hospitalityReleaseTitle",linkText:lang=>copy[lang].news,
  validate:c=>Number.isSafeInteger(c.cafePrice)&&c.cafePrice>0&&Number.isSafeInteger(c.hotelPrice)&&c.hotelPrice>0,
  build({dialog,el,close,lang,context}){
   const t=copy[lang],sheet=el(dialog,"article","","hospitality-release-sheet");
   const icon=(parent,name)=>el(parent,"span","","hospitality-release-icon icon-"+name).setAttribute("aria-hidden","true");
   const x=el(sheet,"button","×","hospitality-release-x");x.type="button";x.setAttribute("aria-label",t.close);x.onclick=close;
   const hero=el(sheet,"header","","hospitality-release-hero");
   el(hero,"p",t.kicker,"hospitality-release-kicker");el(hero,"h2",t.title).id=release.titleId;
   const cards=el(sheet,"section","","hospitality-release-cards");
   for(const [index,kind] of ["cafe","hotel"].entries()){
    const card=el(cards,"article","","hospitality-release-card "+kind);
    const top=el(card,"div","","hospitality-release-label");
    el(top,"span","0"+(index+1)+" / "+t.business);el(top,"span",t[kind].toUpperCase());
    const art=el(card,"div","","hospitality-release-art"),img=el(art,"img");
    img.alt="";img.width=600;img.height=522;img.src=new URL(kind+"-release.webp",assets).href;img.decoding="async";
    const detail=el(card,"div","","hospitality-release-detail"),head=el(detail,"div","","hospitality-release-heading");
    el(head,"h3",t[kind]);el(head,"strong","$"+new Intl.NumberFormat(lang).format(context[kind+"Price"]),"hospitality-release-price");
    const list=el(detail,"ul","","hospitality-release-features");
    for(const [key,name] of features[kind]){const li=el(list,"li");icon(li,name);el(li,"span",t[key]);}
   }
   const shared=el(sheet,"section","","hospitality-release-wallet");icon(shared,"wallet");
   const walletCopy=el(shared,"div");el(walletCopy,"h3",t.wallet);el(walletCopy,"p",t.income);
   const footer=el(sheet,"footer","","hospitality-release-actions");
   const cta=el(footer,"button",t.cta+"  ›","hospitality-release-cta");cta.type="button";cta.onclick=()=>{close();context.openProperties?.();};
   const later=el(footer,"button",t.later,"hospitality-release-later");later.type="button";later.onclick=close;
   return x;
  }
 };
 window.OfficeHospitalityReleaseNotice={install:options=>window.OfficeAtlasReleaseNotice.install({...options,release})};
})();
