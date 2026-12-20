// Optional local smoke test with @electric-sql/pglite 0.6.3.
// Always use an ephemeral database. No service credentials or remote writes.
import {PGlite} from "@electric-sql/pglite";
import {pgcrypto} from "@electric-sql/pglite/contrib/pgcrypto";
import {readFile,readdir} from "node:fs/promises";

const db=new PGlite({extensions:{pgcrypto}});
try{
 await db.exec("create role anon; create role authenticated; create role service_role;");
 for(const directory of ["supabase/migrations","tests"]){
  const root=new URL("../"+directory+"/",import.meta.url);
  for(const name of (await readdir(root)).sort()){
   if(!name.endsWith(".sql"))continue;
   if(name==="20261221030000_board_payment_webhook.sql"){
    console.log("Skipping Supabase Vault provisioning in local Postgres");
    continue;
   }
   const sql=await readFile(new URL(name,root),"utf8");
   console.log(directory,name);
   await db.exec(sql);
   if(name.endsWith("_clan_foundation.sql"))await db.exec(sql);
  }
 }
}finally{
 await db.close();
}
