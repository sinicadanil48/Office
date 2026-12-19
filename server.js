const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const ROOT_DIR = __dirname;

app.disable("x-powered-by");
app.get("/ads-config.js", (_req,res)=>{
  const blockId=process.env.VITE_ADSGRAM_REWARD_BLOCK_ID || "66572";
  const dev=process.env.NODE_ENV==="development";
  res.type("js").send("window.OfficeAdConfig="+JSON.stringify({blockId,dev})+";");
});

app.use((req, res, next) => {
  const reqPath = req.path || "/";
  if (
    reqPath.startsWith("/.git") ||
    reqPath.startsWith("/.github") ||
    reqPath.startsWith("/supabase") ||
    reqPath.startsWith("/tests") ||
    reqPath === "/server.js" ||
    reqPath === "/package.json" ||
    reqPath === "/package-lock.json"
  ) {
    return res.status(404).end();
  }
  next();
});

app.use(
  express.static(ROOT_DIR, {
    index: "index.html",
    dotfiles: "ignore"
  })
);

app.get("/", (_req, res) => {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.use((req, res) => {
  if (path.extname(req.path)) {
    return res.status(404).end();
  }
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Office server listening on http://${HOST}:${PORT}`);
});
