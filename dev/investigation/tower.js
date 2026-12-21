// The office and the city share world units. The datum here is the sidewalk.
(function(root){
 "use strict";
 const roof=4*2.55+2.32+.11, summit=roof+2.76+.085;
 const ink=0x17293c, navy=0x243b56, glass=0x316782, stone=0xdac9aa, edge=0xffe7bb,
       brass=0xeab563, gold=0xffda86, frost=0x8bcddd, white=0xf6f5ec;
 function createSite(T,{x,sidewalkZ}){
  const p=root.OfficeInvestigationModels.parts(T),B=p.box,P=p.panel,L=p.tile;
  const parcel={x,z:sidewalkZ-4.5,width:14,depth:9};
  // Granite apron. End the paving at the inside edge of the city sidewalk.
  B(0,-.095,0,14,.17,9,0xb4a798);
  for(const s of [-1,1]){
   L(s*5.1,-.004,1.23,3.56,5.99,0x535e67);
   for(let j=0;j<4;j++)L(s*(3.52+j*1.06),.002,2.93,.037,2.37,white);
   for(let j=0;j<3;j++)B(s*(4.05+j*1.06),.043,1.92,.7,.086,.12,stone);
   // The low planting beds leave the drive and the portico open.
   for(const z of [-3.65,-1.92,-.19]){
    B(s*5.19,.127,z,3.16,.27,1.6,0x9e907f);
    B(s*5.19,.33,z,2.97,.23,1.43,0x497452);
    for(const k of [-1,1]){
     const a=s*5.19+k*.76;
     p.rod(a,.79,z,.094,.8,0x745444,6);
     p.cone(a,1.34,z,.41,.65,.87,0x32745b);
     p.cone(a,1.97,z,.12,.56,.91,k>0?0x69a258:0x529553);
    }
   }
   for(const a of [1.42,2.06,2.7]){
    p.rod(s*a,.26,4.19,.073,.54,ink);
    p.rod(s*a,.465,4.19,.079,.085,gold);
   }
   L(s*1.14,.002,3.54,.064,1.91,brass);
   B(s*2.58,.18,3.11,1.08,.37,.78,stone);
   B(s*2.58,.507,3.11,.972,.32,.68,0x48855a);
   B(s*3.08,1.16,3.42,.088,2.34,.088,ink);
   B(s*3.08,2.36,3.42,.23,.42,.23,0xffeda5);
   B(s*3.08,2.61,3.42,.32,.09,.32,ink);
  }
  function cruiser(x,z,van){
   const h=van?.13:0;
   L(x+.043,.007,z+.052,.952,1.996,0x303d49);
   L(x,.009,z,.876,1.86,0x202b39);
   B(x,.236,z,.77,.177,1.83,ink);
   B(x,.367,z,.82,.251,1.79,white);
   B(x,.398,z,.83,.087,1.66,0x1554bc);
   B(x,.571+h/2,z-.118,.689,.28+h,1.01,0x203950);
   B(x,.737+h,z-.118,.745,.064,1.03,white);
   B(x,.8+h,z-.102,.562,.085,.137,ink);
   p.beam([x,.71+h,z+.364],[x,.486,z+.592],.653,.044,0x54849b);
   B(x,.317,z+.903,.49,.123,.033,ink);
   B(x,.221,z+.922,.26,.076,.017,brass);
   for(const s of [-1,1]){
    B(x+s*.146,.854+h,z-.102,.245,.081,.128,s===1?0xff3941:0x389aff);
    B(x+s*.36,.607+h/2,z-.07,.038,.25+h,.05,white);
    B(x+s*.311,.372,z+.907,.17,.08,.035,0xffdf95);
    B(x+s*.32,.386,z-.904,.144,.097,.032,0xd83e43);
    for(const wheel of [-.56,.56]){
     B(x+s*.391,.166,z+wheel,.11,.289,.31,ink);
     B(x+s*.452,.166,z+wheel,.02,.137,.161,0x9ca7ae);
    }
   }
  }
  cruiser(-4.05,3.01,false);cruiser(-5.11,3.03,true);cruiser(5.11,3.01,false);
  // Colonnaded lobby; the projecting vestibule opens directly onto the pavement.
  B(0,1.19,-.83,6.36,2.39,6.13,navy);
  B(0,1.16,2.985,2.24,2.34,2.99,ink);
  for(const s of [-1,1]){
   B(s*2.1,1.21,2.255,1.91,1.96,.063,glass);
   for(const a of [1.28,2.06,2.951])B(s*a,1.19,2.35,.192,2.397,.34,stone);
   B(s*.498,1.004,4.482,.94,2.02,.026,0x468396);
   P(s*.498,1.236,4.499,.875,1.398,0x82bcc2);
   B(s*.126,.927,4.53,.043,.586,.055,gold);
   B(s*1.051,1.161,4.49,.132,2.337,.076,brass);
   P(s*.502,1.683,4.501,.856,.18,0xa4d6d9);
   P(s*.502,.215,4.501,.856,.138,0x30627a);
   B(s*1.164,1.09,3.623,.106,2.182,1.66,glass);
   B(s*1.211,1.117,4.323,.16,2.24,.18,stone);
  }
  L(0,-.001,3.38,2.8,2.221,0x80776d);
  B(0,2.255,3.54,3.113,.206,2.34,navy);
  B(0,2.172,4.715,3.142,.075,.04,gold);
  for(const s of [-1,1])B(s*.978,2.382,3.673,.052,.069,1.97,brass);
  B(0,2.324,4.738,1.244,.459,.043,ink);
  B(0,2.412,-.744,6.741,.27,6.608,stone);
  B(0,2.572,-.744,6.78,.079,6.659,brass);
  // Recessed curtain walls wrap the core. Plane insets share a single vertex buffer.
  B(0,7.524,-.8,5.96,9.864,5.56,ink);
  for(let face=0;face<4;face++){
   const yaw=face*Math.PI/2,c=Math.round(Math.cos(yaw)),s=Math.round(Math.sin(yaw));
   const depth=face%2?2.98:2.78,pitch=face%2?.879:.938;
   function band(u,y,d,w,h,t,color){
    B(c*u+s*(depth+d),y,-.8-s*u+c*(depth+d),w,h,t,color,yaw);
   }
   for(let i=0;i<6;i++){
    const u=(i-2.5)*pitch;
    for(let floor=0;floor<4;floor++){
     const base=2.63+floor*2.47;
     for(let k=0;k<2;k++){
      const y=base+.58+1.116*k,w=pitch-.066;
      const tint=(i+face*3+floor*5+k*2)%9;
      P(c*u+s*(depth+.014),y,-.8-s*u+c*(depth+.014),w,1.007,
       [glass,0x488598,0x32617c,0x51899b,0xf0b967,glass,0x42768d,0x6e9fae,glass][tint],yaw);
      P(c*u+s*(depth+.024),y+.389,-.8-s*u+c*(depth+.024),w,.147,tint===4?gold:0x79adba,yaw);
     }
    }
   }
   for(let i=1;i<=3;i++)band(0,2.552+2.47*i,.042,pitch*6.33,.186,.141,navy);
   for(const sign of [-1,1]){
    band(sign*pitch*3.021,7.5,.09,.312,9.86,.423,stone);
    band(sign*pitch*1.981,7.49,.071,.125,9.865,.244,stone);
    band(sign*pitch*2.887,7.51,.31,.036,9.83,.031,edge);
   }
  }
  B(0,7.5,2.18,1.807,9.872,.441,navy);
  for(const s of [-1,1]){
   B(s*.933,7.516,2.359,.128,9.88,.321,brass);
   B(s*.721,6.022,2.421,.038,6.741,.055,frost);
   B(s*.446,6.022,2.421,.057,6.741,.055,glass);
  }
  for(let j=0;j<6;j++){
   const y=3.18+j*1.092;
   P(0,y,2.41,.673,.93,j%2===0?0x355873:0x26445c);
   P(0,y+.378,2.422,.673,.073,0x639baa);
   P(0,y,2.428,.057,.93,ink);
  }
  // Three-dimensional sign and a fictional compass shield.
  const glyphs=[["00100","11111","10101","11111","00100"],["1111","1000","1000","1000","1111"],["1111","1000","1111","1001","1111"]];
  function sign(y,z,d){
   let offset=-7.5;
   for(const glyph of glyphs){
    glyph.forEach((row,j)=>{
     for(const m of row.matchAll(/1+/g)){
      const w=m[0].length;
      B((offset+m.index+w/2)*d,y+(2-j)*d,z,w*d,d,.039,gold);
     }
    });
    offset+=glyph[0].length+1;
   }
  }
  sign(10.149,2.437,.101);sign(2.321,4.778,.069);
  p.plate([[-.669,.62],[.669,.62],[.568,-.17],[0,-.703],[-.568,-.17]],0,11.406,2.431,brass);
  p.plate([[-.56,.527],[.56,.527],[.471,-.116],[0,-.544],[-.471,-.116]],0,11.406,2.444,ink);
  p.plate([[-.41,-.16],[0,.42],[.41,-.16],[0,.009]],0,11.406,2.455,frost);
  B(0,roof-.244,-.8,6.356,.242,6.405,edge);
  B(0,roof,-.8,6.55,.184,6.534,navy);
  B(0,roof+.124,-.8,6.626,.071,6.642,brass);
  B(0,roof+.179,-.8,6.34,.066,6.31,0x637781);
  B(0,roof+.438,-.81,3.48,.453,2.801,navy);
  B(0,roof+.706,-.81,3.612,.11,2.914,stone);
  for(let i=-2;i<=2;i++)B(i*.579,roof+.438,.604,.483,.247,.059,glass);
  for(const s of [-1,1]){
   B(s*2.273,roof+.492,-.775,.645,.579,2.345,ink);
   for(let i=-2;i<=2;i++)B(s*2.273,roof+.794,-.775+i*.428,.661,.056,.248,0x92a2a4);
  }
  p.cone(0,roof+.999,-.81,.358,.72,.48,navy);
  p.cone(0,roof+1.997,-.81,.041,.152,1.53,stone);
  p.rod(0,roof+2.76,-.81,.096,.17,0xff7454);
  const art=p.mesh("Bureau • Civic tower");
  art.position.set(x,0,parcel.z);art.userData.cityPropertyId="investigation";
  art.receiveShadow=true;
  return {id:"investigation",art,parcel,pickMeshes:[art],
   floorPoint:target=>art.localToWorld(target.set(0,1.17,4.502)),
   isFirstFloor:hit=>{
    const q=art.worldToLocal(hit.point.clone());
    return q.y>.015&&q.y<2.612&&Math.abs(q.x)<3.4&&(q.z<2.65||Math.abs(q.x)<1.58);
   },
   framing:{...parcel,height:summit,yaw:.34,pitch:.39,span:16.9}};
 }
 root.InvestigationTower={createSite,roof,summit};
})(globalThis);
