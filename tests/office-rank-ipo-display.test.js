const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const source=html.slice(html.indexOf("function renderTop(){"),html.indexOf(' $("leaderboardModes")?.addEventListener')>0?html.indexOf(' $("leaderboardModes")?.addEventListener'):html.indexOf('$("leaderboardModes")?.addEventListener'));
test("prestige rows omit IPO badges and keep rank, prestige, online state and inspect; dedicated cycles and ELO views stay separate",()=>{
 const elements={};const $=id=>elements[id]||(elements[id]={innerHTML:"",textContent:"",classList:{contains:()=>false},querySelectorAll:()=>[]});
 const standings={players:[{id:"first",username:"Example",rank:1,score:2202,mode:"peace",income:3059,updated_at:new Date().toISOString()},{id:"self",username:"Self",rank:4,score:9,mode:"compete",income:100,updated_at:new Date(0).toISOString()}],ownRank:4,total:2};
 const context={$,leaderboardMode:"prestige",officeStandings:new Map([["prestige",standings],["cycles",standings],["league",standings]]),player:"Self",playerId:"self",towerBattleLiveLeaderboard:[],towerBattleCurrentPower:()=>null,money:n=>"$"+n,cloudReady:true,document:{hidden:false}};
 vm.createContext(context);vm.runInContext(source,context);context.renderTop();
 const p=elements.leaderboard.innerHTML;assert.doesNotMatch(p,/cycleBadge|\bIPO\b/);assert.match(p,/2202 ★/);assert.match(p,/data-podium="1"/);assert.match(p,/data-inspect="first"/);assert.match(p,/class="rank-online on"/);assert.match(p,/#4/);
 context.leaderboardMode="cycles";context.renderTop();assert.match(elements.leaderboard.innerHTML,/2202 IPO/);assert.equal(elements.leaderboardCaption.textContent,"ТОП · 50 ПО IPO");
 context.leaderboardMode="league";context.renderTop();assert.match(elements.leaderboard.innerHTML,/2202 ELO/);
});
