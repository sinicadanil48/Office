// No caller-supplied identity: uid is obtained solely from verified Telegram initData.
export function rolloutAccess(config,uid){
 const owner=typeof uid==="string"&&uid===config?.owner_id;
 const publicEnabled=config?.enabled===true&&config.public_enabled===true&&config.atlas_enabled===true&&config.portfolio_v2_enabled===true;
 const enabled=config?.enabled===true&&(owner||publicEnabled);
 return {enabled,atlasEnabled:enabled&&config?.atlas_enabled===true,portfolioEnabled:enabled&&config?.portfolio_v2_enabled===true,publicEnabled};
}
