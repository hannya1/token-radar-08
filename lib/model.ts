// Launch Aperture model: current token presence is the supervised outcome.
export const AS_OF='2026-11-14';
export const A_WEIGHT=.6;
export const B_WEIGHT=.4;
export const SIZE_CURVE=[6.964567,.522266];
export const BOOTSTRAP_B=200;
export const BOOTSTRAP_SEED=20261211;
export type Protocol={slug:string;name:string;category:string|null;chains:string[];tvl_usd:number|null;change_7d:number|null;listed_at:string|null;mcap_usd:number|null;gecko_id:string|null;symbol:string|null};
const L2=['Arbitrum','Optimism','Base','zkSync Era','Linea','Scroll'];
const IDS=['Ethereum','BSC','Arbitrum','Solana','Base','Polygon','Avalanche','Optimism'];
const KW='finance protocol dao labs swap bridge stake staking yield vault pool chain network capital markets exchange lend borrow perp options index fund money pay card game ai btc eth usd stable liquid restake eigen layer rollup dex amm oracle'.split(' ');
export const token=(p:Protocol)=>Number(p.symbol!==null);
export const clip=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export const sigmoid=(x:number)=>1/(1+Math.exp(-clip(x,-30,30)));
export const chainGroup=(p:Protocol)=>p.chains.includes('Ethereum')?'eth':p.chains.includes('Solana')?'sol':p.chains.includes('BSC')?'bsc':p.chains.some(c=>L2.includes(c))?'l2':'other';
export const peerCell=(p:Protocol)=>`${p.category??'null'}|${chainGroup(p)}`;
export type Peer={global_rate:number;k:number;cells:Record<string,{n:number;pos:number}>};
export function buildPeer(rows:Protocol[]):Peer {const cells:Peer['cells']={};for(const p of rows){const c=peerCell(p);cells[c]??={n:0,pos:0};cells[c].n++;cells[c].pos+=token(p)}return {global_rate:rows.reduce((s,p)=>s+token(p),0)/rows.length,k:10,cells}}
export function peerValue(p:Protocol,t:Peer,loo=false){const c=t.cells[peerCell(p)],n=(c?.n??0)-(loo?1:0),pos=(c?.pos??0)-(loo?token(p):0),r=(pos+10*t.global_rate)/(n+10);return clip(Math.log(r/(1-r)),-2,2)}
const age=(p:Protocol)=>p.listed_at===null?1:Math.max(0,(Date.parse(AS_OF)-Date.parse(p.listed_at))/(365.25*86400000));
const base=(p:Protocol)=>[Math.log10(Math.max(1,p.tvl_usd??1)),Math.log1p(age(p)),Math.log1p(p.chains.length),clip(p.change_7d??0,-.5,.5),Number(p.listed_at===null)];
const chain=(p:Protocol)=>[...base(p),...IDS.map(c=>Number(p.chains.includes(c))),Number(p.chains.includes('Ethereum')),Number(p.chains.some(c=>L2.includes(c)))];
const name=(p:Protocol)=>{const n=p.name.toLowerCase();return [n.length,n.split(/\s+/).length,Number(/[0-9]/.test(n)),Number(/v2|v3/.test(p.slug.toLowerCase())),...KW.map(k=>Number(n.includes(k)))];};
const spline=(p:Protocol)=>{const [lt,ag,,ch]=base(p);return [lt*lt,Math.max(0,lt-8),ag*ag,ch*ch,Math.abs(ch),lt*ag]};
export const namesA=['log10 TVL','log1p age','log1p chain count','7d change clipped ±0.5','missing date','peer logit'];
export const namesB=[...namesA.slice(0,5),...IDS.map(c=>`chain ${c}`),'is Ethereum','is L2','peer logit','name length','name word count','name has digit','slug v2/v3',...KW.map(k=>`name:${k}`),'lt²','max(0,lt−8)','age²','change²','abs(change)','lt×age'];
export type Model={features:string[];means:number[];scales:number[];weights:number[];category_intercepts:Record<string,number>;penalties:{intercept:number;feature:number;category:number};peer:Peer};
const raw=(p:Protocol,b:boolean,t:Peer,loo:boolean)=>b?[...chain(p),peerValue(p,t,loo),...name(p),...spline(p)]:[...base(p),peerValue(p,t,loo)];
function solve(a:number[][],b:number[]){const n=b.length,m=a.map((r,i)=>[...r,b[i]]);for(let j=0;j<n;j++){let q=j;for(let i=j+1;i<n;i++)if(Math.abs(m[i][j])>Math.abs(m[q][j]))q=i;[m[j],m[q]]=[m[q],m[j]];for(let i=j+1;i<n;i++){const f=m[i][j]/m[j][j];for(let k=j;k<=n;k++)m[i][k]-=f*m[j][k]}}const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let v=m[i][n];for(let j=i+1;j<n;j++)v-=m[i][j]*x[j];x[i]=v/m[i][i]}return x}
export function fit(rows:Protocol[],b=false,featurePenalty=2,categoryPenalty=2):Model {if(!rows.length)throw Error('empty fit');const peer=buildPeer(rows),r=rows.map(p=>raw(p,b,peer,true)),d=r[0].length,means=Array.from({length:d},(_,j)=>r.reduce((s,x)=>s+x[j],0)/r.length),scales=means.map((v,j)=>Math.sqrt(r.reduce((s,x)=>s+(x[j]-v)**2,0)/r.length)||1),cats=[...new Set(rows.map(p=>p.category??'null'))].sort(),ci=rows.map(p=>cats.indexOf(p.category??'null')),X=r.map(x=>[1,...x.map((v,j)=>(v-means[j])/scales[j])]),w=Array(d+1).fill(0),cw=Array(cats.length).fill(0),rate=rows.reduce((s,p)=>s+token(p),0)/rows.length;w[0]=Math.log(rate/(1-rate));const pen=[1e-8,...Array(d).fill(featurePenalty)];for(let it=0;it<60;it++){const g=w.map((v,j)=>pen[j]*v),cg=cw.map(v=>categoryPenalty*v),h=w.map((_,j)=>w.map((_,k)=>j===k?pen[j]:0)),cross=w.map(()=>Array(cats.length).fill(0)),diag=Array(cats.length).fill(categoryPenalty);rows.forEach((p,i)=>{const pr=sigmoid(X[i].reduce((s,v,j)=>s+v*w[j],0)+cw[ci[i]]),e=pr-token(p),v=pr*(1-pr),c=ci[i];cg[c]+=e;diag[c]+=v;for(let j=0;j<=d;j++){g[j]+=e*X[i][j];cross[j][c]+=v*X[i][j];for(let k=0;k<=j;k++)h[j][k]+=v*X[i][j]*X[i][k]}});for(let j=0;j<=d;j++)for(let k=0;k<j;k++)h[k][j]=h[j][k];for(let c=0;c<cats.length;c++)for(let j=0;j<=d;j++){g[j]-=cross[j][c]*cg[c]/diag[c];for(let k=0;k<=d;k++)h[j][k]-=cross[j][c]*cross[k][c]/diag[c]}const dw=solve(h,g),dc=cg.map((v,c)=>(v-cross.reduce((s,row,j)=>s+row[c]*dw[j],0))/diag[c]);w.forEach((_,j)=>w[j]-=dw[j]);cw.forEach((_,j)=>cw[j]-=dc[j]);if(Math.max(...dw.map(Math.abs),...dc.map(Math.abs))<1e-8)break;if(it===59)throw Error('IRLS failed convergence')}return {features:b?namesB:namesA,means,scales,weights:w,category_intercepts:Object.fromEntries(cats.map((c,i)=>[c,cw[i]])),penalties:{intercept:1e-8,feature:featurePenalty,category:categoryPenalty},peer}}
export function predict(m:Model,p:Protocol){const x=m.features.length===5?base(p):m.features.length===15?chain(p):raw(p,m.features.length===65,m.peer,false);return sigmoid(m.weights[0]+x.reduce((s,v,j)=>s+m.weights[j+1]*(v-m.means[j])/m.scales[j],0)+(m.category_intercepts[p.category??'null']??0))}
export const fitBoth=(r:Protocol[])=>[fit(r,false),fit(r,true)];
export const odds=(ms:Model[],p:Protocol)=>A_WEIGHT*predict(ms[0],p)+B_WEIGHT*predict(ms[1],p);
export const mulberry32=(seed:number)=>{let s=seed>>>0;return()=>{s=(s+0x6d2b79f5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};
export function shuffled<T>(a:T[],seed:number){const b=[...a],r=mulberry32(seed);for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
export const percentile=(a:number[],p:number)=>{const s=[...a].sort((x,y)=>x-y),i=(s.length-1)*p/100;return s[Math.floor(i)]+(s[Math.ceil(i)]-s[Math.floor(i)])*(i%1)};
export function ols(x:number[],y:number[],weights=x.map(()=>1)){const total=weights.reduce((a,b)=>a+b,0),mx=x.reduce((a,v,i)=>a+weights[i]*v,0)/total,my=y.reduce((a,v,i)=>a+weights[i]*v,0)/total,s=x.reduce((a,v,i)=>a+weights[i]*(v-mx)*(y[i]-my),0)/x.reduce((a,v,i)=>a+weights[i]*(v-mx)**2,0);return [my-s*mx,s]}
export const sizeFit=(r:Protocol[])=>ols(r.map(p=>Math.log(p.tvl_usd!)),r.map(p=>Math.log(p.mcap_usd!)));
export const curveUsd=(t:number,f:number[])=>Math.exp(f[0]+f[1]*Math.log(t));
export const standardDeviation=(a:number[])=>{const m=a.reduce((s,v)=>s+v,0)/a.length;return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/(a.length-1))};
export const FARM={deposit_usd:100,weeks:12,annual_tbill_rate:.05,drop_share:.075,farmers:2000};
export const TBILL_GAIN=100*(1.05**(12/52)-1);
export type FarmStep={action:string;costUsd:number;minutes:number;txCount:number};
export function farmSteps(name:string,chain:string,category:string|null):FarmStep[]{
  const gas=chain==='Ethereum'?28:['Arbitrum','Optimism','Base','zkSync Era','Linea','Scroll'].includes(chain)?4:chain==='Solana'?1:3;
  const minutes=gas===28?135:gas===1?100:110;
  const routes:Record<string,string[]>={
    Dexs:['Swap a small amount','Provide liquidity within budget','Review pool depth and rebalance cautiously','Remove liquidity and settle the position'],
    Lending:['Supply a small amount','Borrow only if supported; keep health factor high','Review collateral and repay if risk rises','Repay debt and withdraw the supply'],
    Yield:['Deposit into a supported yield route','Stake receipts only if supported','Review strategy and compound rewards','Unstake and redeem the position'],
    Derivatives:['Review margin and hedge requirements','Open a small supported position','Review exposure and liquidation risk','Close positions and withdraw'],
    Restaking:['Review operator and slashing risks','Restake a small supported amount','Review rewards and withdrawal delay','Unstake and redeem when permitted'],
    'Risk Curators':['Review curator and vault risks','Deposit within budget','Check allocations, performance and fees','Withdraw under the stated terms'],
    'Onchain Capital Allocator':['Review curator and vault risks','Deposit within budget','Check allocations, performance and fees','Withdraw under the stated terms'],
    CDP:['Open a small collateral position','Mint only if useful and supported','Monitor collateral ratio and liquidation risk','Repay and close the position'],
    RWA:['Review eligibility and redemption terms','Subscribe within the stated $100 budget','Check accrued yield and transfer restrictions','Redeem when permitted'],
    default:['Inspect supported routes and risks','Use a small supported deposit','Review activity and withdrawal terms','Withdraw if permitted'],
  };
  const key=category==='Yield Aggregator'?'Yield':category==='Liquid Restaking'?'Restaking':category??'default';
  const route=routes[key]??routes.default;
  const weeks=[0,0,1,1,2,2,6,6,12,12];
  return Array.from({length:10},(_,i)=>({action:`W${weeks[i]} · ${route[i%4]} on ${name} (${chain}); keep total deposit within the $100 USDC budget`,costUsd:gas/10,minutes:minutes/10,txCount:i===0||i===9?2:1}));
}
export function farmPlan(name:string,chain:string,category:string|null,implied:number){const gasUsd=chain==='Ethereum'?28:['Arbitrum','Optimism','Base','zkSync Era','Linea','Scroll'].includes(chain)?4:chain==='Solana'?1:3,minutes=gasUsd===28?135:gasUsd===1?100:110,steps=farmSteps(name,chain,category),dropUsd=Math.round(implied)*.075/2000,netUsd=dropUsd-gasUsd,netPerHourUsd=netUsd/(minutes/60);return {depositUsd:100,gasUsd,minutes,weeks:12,steps,txCount:steps.reduce((s,x)=>s+x.txCount,0),dropUsd,netUsd,netPerHourUsd,verdict:netPerHourUsd>=100?'FARM':netUsd>=0?'MARGINAL':'SKIP',tbillGainUsd:TBILL_GAIN,netMinusTbillUsd:netUsd-TBILL_GAIN}}
export const stepText=(s:{action:string;costUsd:number;minutes:number;txCount:number})=>`${s.action} Cost: $${s.costUsd.toFixed(2)}. Time: ${s.minutes} min. Txs: ${s.txCount}.`;
