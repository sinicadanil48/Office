const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const clip=(a,b)=>{const x=html.indexOf(a),y=html.indexOf(b,x);A.ok(x>=0&&y>x);return html.slice(x,y)};
const rankSource=clip('function renderTop()','$("leaderboardModes")?.addEventListener');
const harmless='<em>QA TEXT & "quoted"</em>',long='QA_'+('長名前🙂אבגمرحبا_'.repeat(28));
function fixture(){
 const d=new Map(),$=id=>{if(!d.has(id))d.set(id,{classList:{contains:()=>false,add(){},remove(){}},querySelectorAll:()=>[]});return d.get(id)};
 const standings={total:4,ownRank:1,players:[{id:'p1',rank:1,username:long,score:1234,income:120},{id:'p2',rank:2,username:harmless,score:-12,income:-30},{id:'p3',rank:'bad',username:'شركة الاختبار אבג',score:'Infinity',income:'Infinity',updated_at:'2099-01-01T00:00:00Z'},{id:'p4',rank:4,username:'QA '+('x'.repeat(160)),score:0,income:null}]};
 const c={$,leaderboardMode:'prestige',officeStandings:new Map([['prestige',standings],['league',standings],['cycles',standings]]),remotePlayers:[],towerBattleLiveLeaderboard:[{player_id:'p2',power:{attack:harmless,defense:'Infinity'}},{player_id:'p3',power:{attack:-20,defense:0}}],playerId:'p1',player:long,cloudReady:true,document:{hidden:false},state:{endgame:null},tg:{initData:'fixture'},towerBattleCurrentPower:()=>({attack:128,defense:109}),money:n=>'$'+n};
 vm.runInNewContext(rankSource+clip('function towerBattleShowRanking()','function towerBattleOpenSheet('),c);
 return {c,$,standings};
}
test('ranking display accepts valid finite values and safe nonnegative integers, unknown does not become zero',()=>{
 const {c}=fixture();for(const x of [undefined,null,'',' ',false,'Infinity',Infinity,NaN,{},harmless]){A.equal(c.officeRankDisplayNumber(x),null);A.equal(c.officeRankDisplayLabel(x),'—');}
 for(const x of [-12,0.5,'-1',Number.MAX_SAFE_INTEGER+1])A.equal(c.officeRankDisplayLabel(x),'—');
 A.equal(c.officeRankDisplayLabel(0),'0');A.equal(c.officeRankDisplayLabel('1234'),'1234');A.equal(c.officeRankDisplayInt(5,1,4),null);A.equal(c.officeRankDisplayNumber(-30),-30);A.equal(c.officeRankDisplayNumber('12.5'),12.5);
});
test('actual primary and secondary rendering keep server order and valid scores; names literal, no false numbers or markup in power',()=>{
 const {c,$}=fixture();c.leaderboardMode='prestige';c.renderTop();let body=$('leaderboard').innerHTML;
 A.match(body,/1234 ★/);A.match(body,/0 ★/);A.match(body,/\$-30\/сек/);A.match(body,/—\/сек/);A.match(body,/class="rank">—/);A.doesNotMatch(body,/#NaN|Infinity|\$∞|-12 ★/);A.match(body,/title="&lt;em&gt;QA TEXT &amp; &quot;quoted&quot;&lt;\/em&gt;"/);
 for(let i=1;i<4;i++)A.ok(body.indexOf('data-board-user="p'+i+'"')<body.indexOf('data-board-user="p'+(i+1)+'"'));
 A.equal($('leaderboardSelfName').title,long);A.match(html,/#page-top \.leaderboard-player-details>b\{[^}]*overflow:hidden[^}]*overflow-wrap:anywhere/);
 c.leaderboardMode='league';c.renderTop();body=$('leaderboard').innerHTML;A.match(body,/АТК 128 · ЗАЩ 109/);A.match(body,/АТК — · ЗАЩ —/);A.match(body,/АТК — · ЗАЩ 0/);A.match(body,/1234 ELO/);A.match(body,/0 ELO/);A.doesNotMatch(body,/<em>QA TEXT|Infinity|#NaN|-12 ELO/);
 const p3=body.slice(body.indexOf('data-board-user="p3"'),body.indexOf('data-board-user="p4"'));A.doesNotMatch(p3,/онлайн-снимок/);
 c.towerBattleShowRanking();body=$('tbLeagueList').innerHTML;A.match(body,/1234 ELO/);A.match(body,/0 ELO/);A.match(body,/— ELO/);A.match(body,/title="&lt;em&gt;QA TEXT/);A.doesNotMatch(body,/#NaN|Infinity|-12 ELO|<em>QA TEXT/);
});
test('actual incident actions render persisted titles and descriptions literally without changing legitimate button, cost or reward',()=>{
 const map=new Map(),$=id=>{if(!map.has(id))map.set(id,{classList:{add(){},remove(){}}});return map.get(id)};
 const active={title:harmless,desc:harmless,targetFloorId:1,deadline:Date.now()+10000,actions:[{id:'accept',title:harmless,desc:harmless,reward:450},{id:'decline',title:'Decline',desc:harmless,cost:10}]};
 const c={$,state:{balance:100,viewing:null},activeFloorId:1,officeIncidentState:()=>({active}),officeIncidentDiscount:()=>1,money:n=>'$'+n};vm.runInNewContext(clip('function escapeHtml(s)','$("leaderboardModes")?.addEventListener')+clip('function officeIncidentRender()','function officeIncidentSysadminRepairComplete('),c);c.officeIncidentRender();const body=$('officeIncidentActions').innerHTML;
 A.equal($('officeIncidentTitle').textContent,harmless);A.equal($('officeIncidentDesc').textContent,harmless);A.match(body,/data-office-incident="accept"/);A.match(body,/data-office-incident="decline"/);A.match(body,/&lt;em&gt;QA TEXT &amp; &quot;quoted&quot;&lt;\/em&gt;/);A.match(body,/награда \$450/);A.match(body,/стоимость \$10/);A.doesNotMatch(body,/<em>QA TEXT/);A.equal(c.state.balance,100);
 A.match(clip('function businessBranchRender()','function businessRenderSummary('),/escapeHtml\(b\.media\.title\?\?""\)/);
});
