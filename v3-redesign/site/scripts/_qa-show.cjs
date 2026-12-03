// helper: node scripts/_qa-show.cjs <vp> [page] [type] [limit]
const r=require("../proof/qa/report.json");
const [vp,pg,ty,lim]=process.argv.slice(2);
for(const x of r){ if(x.vp!==vp) continue; if(pg&&pg!=="*"&&x.page!==pg) continue;
  const list=x.issues.filter(i=>!ty||ty==="*"||i.t===ty).slice(0,+lim||40);
  if(list.length) console.log("== "+x.vp+" "+x.page+" ("+x.issues.length+")");
  list.forEach(i=>console.log("  ["+i.t+"] "+i.k+" :: "+i.m+" @"+i.y+(i.state?" ["+i.state+"]":"")));
}
