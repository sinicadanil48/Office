"use strict";
// Build a detached, disabled-by-default office-cloud variant. Never deploy from this script.
const fs=require("node:fs"),path=require("node:path"),ts=require("typescript");
const repo=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(repo,file),"utf8").replace(/\r\n/g,"\n");
const browserLibraries=["office-contacts.js","GridSystem.js","economy-config.js","office-investigation.js","dev/investigation/plan.js"];
const commonFiles=["release-session.cjs","release-store.cjs"];

function runtime(){
 const browser=browserLibraries.map(name=>"// "+name+"\n"+read(name)).join("\n;\n");
 const common=commonFiles.map((name,i)=>`const pkg${i}=(()=>{\nconst module={exports:{}};\n${read("dev/investigation/"+name)}\nreturn module.exports;\n})();`).join("\n");
 return `// Generated from the canonical branch sources. Pilot only.\n
import {createPilotDispatch} from "./release-dispatch.mjs";
const scoped=(()=>{
 const window=Object.create(null),globalThis=window;
 // Browser modules attach to a lexical sandbox, never to the host global.
 ${browser}
 return window;
})();
${common}
export function createBranchPilot(rpc){
 const rules=pkg0.createReleaseRules(scoped.BranchPlan,scoped.OfficeInvestigation);
 const store=pkg1.createBranchStore(rpc);
 return createPilotDispatch(pkg1.createPersistentBranch(rules,store));
}
`;
}
const caseLabel='      case "investigation": {';
const identityBoundary='    const playerId = String(telegramUser.id);';
const dispatchBoundary='    switch (String(body.action || "")) {';
const pilotCase=`      case "investigation-v2": {
        // This case is after the unchanged host identity check. No identity in body is forwarded.
        if (env.get("OFFICE_BRANCH_PILOT") !== "true") {
          return json({ ok: false, reason: "not-enabled", view: null }, 403);
        }
        const dispatch = createBranchPilot(admin.rpc.bind(admin));
        const { status, result } = await dispatch({
          enabled: true, verifiedPlayerId: playerId, operation: body.operation, command: body.command
        });
        return json(result, status);
      }

`;
const pilotImport='import { createBranchPilot } from "./office-branch-runtime.mjs";\n';
function locateDispatcher(host){
 const identity=host.indexOf(identityBoundary),dispatcher=host.indexOf(dispatchBoundary),pilot=host.indexOf(caseLabel);
 if(identity<0||dispatcher<=identity||pilot<=dispatcher||
    host.indexOf(caseLabel,pilot+caseLabel.length)>=0||host.includes('case "investigation-v2"'))
  throw Error("Office cloud dispatcher changed; review staging placement");
 const ast=ts.createSourceFile("index.ts",host,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 if(ast.parseDiagnostics.length)throw Error("Office cloud source does not parse");
 let found=null;
 function visit(node){
  if(ts.isSwitchStatement(node)&&node.getStart(ast)===dispatcher+4)found=node;
  node.forEachChild(visit);
 }
 visit(ast);
 if(!found||found.end<pilot)throw Error("Host dispatcher boundary changed");
 return {start:dispatcher,end:found.end};
}
function makeHost(host=read("supabase/functions/office-cloud/index.ts")){
 const {start,end}=locateDispatcher(host);
 const dispatch=dispatchBoundary+"\n"+pilotCase+
  '      default: throw new HttpError("Unknown staging action", 400);\n    }';
 // Keep the original initialization, auth and error boundary. This staging
 // artifact deliberately cannot serve the other production actions.
 return pilotImport+host.slice(0,start)+dispatch+host.slice(end);
}
function build(folder){
 if(!folder)throw Error("Supply an empty output directory for the staging bundle");
 const dest=path.resolve(folder),prod=path.join(repo,"supabase");
 if(dest===repo||dest===prod||dest.startsWith(prod+path.sep))throw Error("Use a detached staging output directory");
 fs.mkdirSync(dest,{recursive:true});
 const real=fs.realpathSync(dest),production=fs.realpathSync(prod);
 if(real===production||real.startsWith(production+path.sep))throw Error("Use a detached staging output directory");
 if(fs.readdirSync(dest).length)throw Error("Use an empty staging output directory");
 const files={
  "index.ts":makeHost(),
  "office-branch-runtime.mjs":runtime(),
  "release-dispatch.mjs":read("dev/investigation/release-dispatch.mjs")
 };
 for(const [name,source] of Object.entries(files))fs.writeFileSync(path.join(dest,name),source,{flag:"wx"});
 return {folder:dest,files:Object.keys(files)};
}
if(require.main===module)console.log(JSON.stringify(build(process.argv[2])));
module.exports={build,runtime,makeHost,locateDispatcher,pilotCase,pilotImport};
