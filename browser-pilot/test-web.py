import json, pathlib, threading, functools, http.server, time
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8891),functools.partial(Quiet,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
base='http://127.0.0.1:8891';uid='11111111-2222-4333-8444-555555555555';pid='5000000000000000';token='synthetic.jwt.fixture';identity={'id':pid,'username':'Director Test','linkedTelegram':False};players={};calls=[];errors=[]
stub='''window.supabase={createClient(url,key,opt){const k='mock-supabase-session';const user={id:'11111111-2222-4333-8444-555555555555',is_anonymous:true};const ses=()=>JSON.parse(localStorage.getItem(k)||'null');const session={user,access_token:'synthetic.jwt.fixture'};const auth={getSession:async()=>({data:{session:ses()},error:null}),signInAnonymously:async()=>{localStorage.setItem(k,JSON.stringify(session));return {data:{session},error:null}},onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>{localStorage.removeItem(k);return{error:null}},signInWithPassword:async()=>{localStorage.setItem(k,JSON.stringify(session));return{data:{session},error:null}}};return{auth,channel:()=>({on(){return this},subscribe(){return this}}),removeChannel:async()=>{}}}};'''
allocated=False
from datetime import datetime,timezone
def stamp():return datetime.now(timezone.utc).isoformat()
def handle(route):
 global allocated
 u=route.request.url
 if u.startswith(base) and '/office-browser-config.js' in u:return route.fulfill(body="window.OfficeBrowserConfig=Object.freeze({enabled:true,url:'https://office-browser-fixture.invalid',key:'sb_publishable_fixture'});",content_type='application/javascript')
 if u.startswith(base):return route.continue_()
 if 'cdn.jsdelivr.net/npm/three@' in u:
  path=root/'node_modules/three/build'/('three.module.js' if 'module.js' in u else 'three.min.js');return route.fulfill(path=str(path),content_type='application/javascript')
 if 'cdn.jsdelivr.net/npm/@supabase/supabase-js' in u:return route.fulfill(body=stub,content_type='application/javascript')
 if 'office-browser-fixture.invalid/functions/v1/' not in u:return route.abort()
 if route.request.method=='OPTIONS':return route.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST, OPTIONS'})
 try:q=route.request.post_data_json
 except: return route.abort()
 f=u.split('/')[-1];a=q.get('action');calls.append((f,a,q));h={'Access-Control-Allow-Origin':'*','content-type':'application/json'}
 def out(data,status=200):return route.fulfill(status=status,headers=h,body=json.dumps(data))
 if q.get('browserAccessToken')!=token:return out({'error':'Mock identity denied'},401)
 if f=='office-browser-auth':
  if a=='allocate':allocated=True
  return out({'identity':identity if allocated else None,'anonymous':True})
 if f=='office-cloud':
  if a=='load':return out({'player':players.get(pid),'investigation':{'saveEpoch':0,'revision':0,'state':{}},'atlas':{'enabled':False,'access':False,'offer':False}})
  if a=='save':
   x=dict(q['player']);x['id']=pid;x['username']=identity['username'];x['updated_at']=stamp();players[pid]=x;return out({'player':x,'saveEpoch':0})
  if a=='leaderboard':return out({'prestigeRows':[], 'leagueRows':[], 'players':[]})
  if a=='standings':
   t=stamp();return out({'ranking':q['ranking'],'total':2,'ownRank':2,'players':[{'id':'12345678','username':'Telegram Test','rank':1,'score':420,'prestige':420,'income':120,'mode':'peace','updated_at':t},{'id':pid,'username':'Director Test','rank':2,'score':0,'prestige':0,'income':0,'mode':'peace','updated_at':t}]})
  if a=='support-notice-pending':return out({'notice':None})
  return out({'status':'disabled'})
 if f=='office-hospitality':return out({'enabled':False,'atlasEnabled':False,'portfolioEnabled':False,'ok':False})
 if f=='office-empire':return out({'enabled':False,'ok':False})
 if f=='office-clans':return out({'ok':True,'clan':None,'members':[],'clans':[]})
 if f=='tower-battle':return out({'eloVersion':2,'players':[],'profile':{'rating':0}})
 return out({'error':'Mock route disabled'},403)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,locale='uk-UA',is_mobile=True,has_touch=True);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));ctx.route('**/*',handle)
 page.goto(base+'/browser.html');page.locator('#play').wait_for();page.screenshot(path=str(root/'browser-pilot/landing-test.png'));page.locator('#play').click();page.wait_for_url('**/browser-game.html?lang=uk',timeout=20000);page.wait_for_function('window.__officePlayerReady===true',timeout=45000);print('Game startup ready',len(calls),errors,flush=True)
 assert any(f=='office-cloud' and a=='load' for f,a,q in calls);assert any(f=='office-cloud' and a=='save' for f,a,q in calls);assert pid in players
 if page.locator('#officeGrowthSkip').is_visible():page.locator('#officeGrowthSkip').click()
 page.wait_for_function("!document.body.classList.contains('office-intro-playing')",timeout=15000)
 page.screenshot(path=str(root/'browser-pilot/game-test.png'))
 page.evaluate('document.querySelector("#officeRankOpen").click()')
 page.wait_for_function('document.querySelector("#leaderboard").textContent.includes("Telegram Test") && document.querySelector("#leaderboard").textContent.includes("Director Test")',timeout=20000)
 assert any(f=='office-cloud' and a=='standings' for f,a,q in calls)
 page.screenshot(path=str(root/'browser-pilot/ranking-test.png'))
 print('Shared standings UI',page.locator('#leaderboard').inner_text(),flush=True)
 # Test a cold restart restores identical server account without new allocation.
 page.reload(wait_until='load');page.wait_for_function('window.__officePlayerReady===true',timeout=45000);assert page.evaluate('window.OfficeBrowserSession.hint().id')==pid;assert sum(1 for f,a,q in calls if f=='office-browser-auth' and a=='allocate')==1
 assert not errors,errors
 print('PASS: browser guest entry, real WebGL app, authenticated load/save, cold reload reuses same ID, no real external traffic',flush=True)
 b.close()
