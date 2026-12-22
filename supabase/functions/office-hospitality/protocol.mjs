// The server-side switch is the sole source of truth for the price version.
// A cached client cannot buy at the older price after the version changes.
export function economyProtocol(config,requested){
 if(config?.enabled!==true)return null;
 const latest=config.portfolio_v2_enabled===true;
 if(latest)return requested==="portfolio-v2"?"portfolio":null;
 return requested==null||requested===""?"legacy":null;
}
