// Office main balance is numeric and may contain a fractional dollar. The
// hall reducer accepts only whole spendable dollars. Production SQL applies
// its exact integer delta to the original numeric balance, never replaces
// that balance with the floored value.
export function spendableOfficeBalance(raw){
 if(typeof raw!=='number'&&typeof raw!=='string')throw Error('wallet');
 if(typeof raw==='string'){
  if(raw.length>64||!/^\d+(?:\.\d+)?$/.test(raw))throw Error('wallet');
  const [whole,fraction='']=raw.split('.'),n=BigInt(whole),max=9000000000000000n;
  if(n>max||n===max&&/[1-9]/.test(fraction))throw Error('wallet');
  return Number(n);
 }
 if(!Number.isFinite(raw)||raw<0||raw>9e15)throw Error('wallet');
 return Math.floor(raw);
}
