/* Starter economy guardrails and office PC breakdown intervals. */
(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;if(root)root.OfficeStarterPolicy=api;})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const MAX_EARNED=5000, GARAGE_DELAY=180000, GARAGE_JITTER=60000, OFFICE_DELAY=90000, OFFICE_JITTER=30000;
 function garage(c){return !!c&&!c.viewing&&c.floorId===0&&c.towerFloors===0&&c.tier===0;}
 function delay(c,r=Math.random()){r=Math.min(1,Math.max(0,Number(r)||0));return garage(c)?GARAGE_DELAY+GARAGE_JITTER*r:c&&!c.viewing&&Number.isInteger(c.floorId)&&c.floorId>=1&&c.floorId<=5?OFFICE_DELAY+OFFICE_JITTER*r:45000+45000*r;}
 function repairPrice(c,desk){const n=150*Math.max(1,Math.min(4,Number(desk?.level)||1));if(!garage(c))return n;return desk?.starterFreeRepairUsed===true?Math.ceil(n/6):0;}
 function clickBonus(c,normal){if(!garage(c)||Number(c.desks)>=3||!Number.isFinite(Number(c.earned))||Number(c.earned)>=MAX_EARNED)return 0;return Math.max(0,Math.min(2.5,MAX_EARNED-Number(c.earned),Math.max(0,4-Number(normal||0))));}
 function starterStep(desks,taps){return desks>=2?3:desks<1?0:taps<3?1:2;}
 return Object.freeze({garage,delay,repairPrice,clickBonus,starterStep,MAX_EARNED,GARAGE_DELAY,GARAGE_JITTER});
});
