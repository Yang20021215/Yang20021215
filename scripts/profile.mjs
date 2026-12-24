import { mkdir, writeFile, readFile } from 'node:fs/promises';

// Use the repository-scoped Actions token, never a personal access token.
const username = 'Yang20021215';
async function publicStats() {
  if (process.env.GITHUB_REPOSITORY !== username + '/' + username || !process.env.GITHUB_TOKEN)
    throw new Error('Run on the profile repo with GITHUB_TOKEN, or pass a fixture file.');
  const query = `query($name: String!) {
    user(login: $name) {
      repositories(privacy: PUBLIC, ownerAffiliations: [OWNER]) { totalCount }
      starredRepositories { totalCount }
      contributionsCollection {
        contributionCalendar { weeks { contributionDays { date weekday contributionCount } } }
      }
    }
  }`;
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST', signal: AbortSignal.timeout(30000),
    headers: { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({query, variables: {name: username}})
  });
  if (!response.ok) throw new Error('GitHub API: ' + response.status);
  const {data, errors} = await response.json();
  if (errors || !data?.user) throw new Error(errors?.[0]?.message || 'No user data');
  const { repositories, starredRepositories, contributionsCollection } = data.user;
  return {
    repos: repositories.totalCount, stars: starredRepositories.totalCount,
    days: contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays)
  };
}

const rect = (x,y,w,h,fill,extra='') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const text = (x,y,label,size,fill='#f5efff',weight=600) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}">${label}</text>`;
const svg = (w,h,title,body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" font-family="DejaVu Sans,Arial,sans-serif">
<title>${title}</title>
${body}
</svg>\n`;

// Draw a small pixel landscape on the right edge of each card.
function landscape(sunset) {
  const id = sunset ? 'dusk' : 'night';
  const sky = sunset ? ['#372453','#b74f99','#ffad77'] : ['#181742','#4f42ae','#df81cb'];
  const ridge = sunset ? ['#a65086','#58336b','#251f48'] : ['#5c48ad','#352a81','#181637'];
  let scene = `<defs>
    <linearGradient id="${id}" x2="0" y2="1">
      <stop stop-color="${sky[0]}"/><stop offset=".5" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/>
    </linearGradient>
    <linearGradient id="shade-${id}">
      <stop stop-color="#18172f"/><stop offset=".65" stop-color="#18172f" stop-opacity="0"/>
    </linearGradient>
  </defs>`;
  scene += rect(0,0,60,37,'url(#'+id+')');
  for(let i=0;i<26;i++) scene+=rect(i*17%57,i*i*7%19,1,1,i%2?'#ffde9a':'#ddd4fc');
  // Sun or crescent, in whole pixels.
  for (let y=-5;y<=5;y++) for(let x=-5;x<=5;x++) {
    if(x*x+y*y<=27 && (sunset || (x-3)**2+(y+2)**2>22))
      scene+=rect(41+x,13+y,1,1,sunset?'#ffe098':'#fff2bd');
  }
  for (const [x,y,w] of [[21,16,14],[25,15,6],[47,9,11],[50,8,4],[34,20,15]]) {
    scene+=rect(x,y,w,1,sunset?'#ffb887':'#b488f8');
  }
  const peaks=[[4,12,8,11,14,9,6,11,13,8,5,7,10],[3,5,2,8,5,7,9,5,4,3,6,10,12],[2,3,4,4,3,3,5,3,2,2,3,4,7]];
  peaks.forEach((line,layer)=>{
    let shape='M0 37';
    for (let x=0;x<60;x++) {
      const i=Math.floor(x/5);
      const h=Math.round(line[i]+(line[i+1]-line[i])*(x%5)/5);
      shape+='V'+(37-h)+'h1';
    }
    scene+='<path d="'+shape+'V37Z" fill="'+ridge[layer]+'"/>';
  });
  for (const [x,h] of [[27,12],[32,8],[50,10],[56,19],[59,13]]) {
    scene+=rect(x,37-h,1,h,ridge[2]);
    for(let i=1;i<h-2;i++) {
      const r=Math.floor(i*.26-(i%4===0 ? .9 : 0));
      scene+=rect(x-r,37-h+i,2*r+1,1,ridge[2]);
    }
  }
  return scene+rect(0,0,60,37,'url(#shade-'+id+')');
}

const digitRows = [
  [14,17,17,17,17,17,14],[4,12,4,4,4,4,14],[14,17,1,6,8,16,31],
  [30,1,1,14,1,1,30],[2,6,10,18,31,2,2],[31,16,16,30,1,1,30],
  [14,16,16,30,17,17,14],[31,1,2,4,8,8,8],[14,17,17,14,17,17,14],[14,17,17,15,1,1,14]
];
function number(n,x,color) {
  const digits=String(n).split('');
  const scale=Math.min(5,114/(digits.length*6));
  let path='';
  digits.forEach((d,i)=>digitRows[d].forEach((row,y)=>{
    for(let b=0;b<5;b++) if(row & (16>>b)) path+='M'+(6*i+b)+' '+y+'h1v1h-1z';
  }));
  return `<path d="${path}" transform="translate(${x} ${95-7*scale}) scale(${scale})" fill="${color}"/>`;
}

function card(title, a, b, sunset, narrow) {
  const edge=sunset?'#663858':'#433867';
  const accent=sunset?'#ffbb94':'#c8acff';
  const mask='frame'+Number(sunset);
  const shape='M8 0H440V4H444V8H448V144H444V148H440V152H8V148H4V144H0V8H4V4H8Z';
  return `<g transform="translate(${sunset ? (narrow ? "0 164" : "464 0") : "0 0"})">
    <clipPath id="${mask}"><path d="${shape}"/></clipPath>
    <g clip-path="url(#${mask})">
      ${rect(0,0,448,152,'#18172f')}
      <g transform="translate(208 2) scale(4)" shape-rendering="crispEdges">${landscape(sunset)}</g>
      <path d="${shape}" fill="none" stroke="${edge}" stroke-width="4"/>
    </g>
    ${text(24,34,title,17,accent,700)}
    ${number(a[0],24,'#fff8f4')}${number(b[0],166,'#fff8f4')}
    ${text(24,128,a[1],16,'#d4cfe9')}${text(166,128,b[1],16,'#d4cfe9')}
  </g>`;
}
function cards({days,repos,stars},narrow=false) {
  const count=days.reduce((sum,d)=>sum+d.contributionCount,0);
  const active=days.filter(d=>d.contributionCount>0).length;
  return svg(narrow?448:912,narrow?316:152,`Past year · Contributions: ${count}, active days: ${active}. Public repositories: ${repos}, starred: ${stars}.`,
    card('PAST YEAR',[count,'Contributions'],[active,'Active days'],false)+
    card('GITHUB',[repos,'Public repos'],[stars,'Starred'],true,narrow));
}

// Move across the calendar in chronological order. Each column has only
// one vertical run, so the snake never reverses into its own tail.
function snake(days) {
  const weeks=[];
  for(const day of days) {
    if(!weeks.length || day.weekday===0) weeks.push([]);
    weeks.at(-1).push(day);
  }
  const step=16, left=(912-step*weeks.length)/2, top=45;
  const X=x=>left+x*step, Y=y=>top+y*step;
  const path=[], food=[];
  let row=weeks[0].some(d=>d.contributionCount>0)?0:3;
  function move(x,y) { path.push([X(x),Y(y)]); }
  for(let x=-2;x<0;x++) move(x,row);
  let grid='', months='';
  const monthNames='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  weeks.forEach((week,x)=>{
    const active=week.filter(d=>d.contributionCount>0).map(d=>d.weekday);
    const first=week.find(d=>d.date.endsWith('-01'));
    if(first && x<weeks.length-1) months+=text(X(x),32,monthNames[Number(first.date.slice(5,7))-1],14,'#c8badf',500);
    for (const day of week) grid+=rect(X(x)+1,Y(day.weekday)+1,13,13,'#30294e','rx="2"');
    const start=row;
    const wave=[3,2,1,1,1,2,3,4,5,5,5,4];
    let end=wave[x%wave.length];
    // Leave each column outside the span of the next set of active days.
    // This lets a single sweep eat every dot even on a very dense calendar.
    const next=(weeks[x+1] || []).filter(d=>d.contributionCount>0).map(d=>d.weekday);
    if (active.length) end=row<=active[0]?active.at(-1):active[0];
    if (next.length && end>next[0] && end<next.at(-1)) {
      end=end>=start?next.at(-1):next[0];
    }
    const visit=(y)=>{
      move(x,y);
      if(active.includes(y)) food.push({x,y,t:path.length-1});
    };
    visit(start);
    while(row!==end) {row+=Math.sign(end-row);visit(row);}
  });
  if (food.length!==days.filter(d=>d.contributionCount).length) throw new Error('Incomplete path');
  const maxTail=8+Math.min(8,food.length);
  for(let i=0;i<maxTail+3;i++) move(weeks.length+i,row);
  const ticks=path.length+3;
  const duration=Math.max(10,ticks*0.106);
  const pct=t=>(100*t/ticks).toFixed(3)+'%';
  // Give every part the same starting phase, so the snake is visible on load.
  const phase=-14*duration/ticks;
  const angles=path.map(([x,y],i)=>{
    const [nx,ny]=path[i+1] || [x+1,y];
    return pct(i)+'{transform:rotate('+(nx>x ? 0 : ny>y ? 90 : -90)+'deg)}';
  });
  let styles=`@keyframes turn {${angles.join('')}100%{transform:rotate(0deg)}}
.face{transform-origin:8px 8px;animation:turn ${duration}s steps(1,end) ${phase}s infinite}

@keyframes walk {
${path.map(([x,y],i)=>pct(i)+'{transform:translate('+x+'px,'+y+'px)}').join('\n')}
100%{transform:translate(${path.at(-1)[0]}px,${Y(row)}px)}}
.mover{animation:walk ${duration}s linear infinite both}
@media(prefers-reduced-motion:reduce){.mover,.eat,.grow{animation:none!important}.mover,.pop{display:none}.still{display:inline!important}}
`;
  let dots='', sparks='';
  for (const {x,y,t} of food) {
    const index=weeks[x].find(d=>d.weekday===y).contributionCount;
    const color=index<2?'#9673ee':index<4?'#d497ff':index<8?'#ff9dc0':'#ffcf78';
    styles+=`@keyframes eat${t}{0%,${pct(t)}{opacity:1}${pct(t+1)},${pct(ticks-6)}{opacity:0}100%{opacity:1}}
`;
    styles+=`@keyframes pop${t}{0%,${pct(t)}{opacity:0;transform:scale(.3)}${pct(t+1)}{opacity:1;transform:scale(.65)}${pct(t+6)},100%{opacity:0;transform:scale(1.3)}}\n`;
    sparks+=`<g transform="translate(${X(x)+8} ${Y(y)+8})"><path class="pop" fill="#ffd68a" style="animation:pop${t} ${duration}s linear ${phase}s infinite" d="M-2-21h4v7h-4zM-2 14h4v7h-4zM-21-2h7v4h-7zM14-2h7v4h-7zM-15-15h4v4h-4zM11-15h4v4h-4zM-15 11h4v4h-4zM11 11h4v4h-4z"/></g>`;
    dots+=`<g class="eat" style="animation:eat${t} ${duration}s linear ${phase}s infinite">${rect(X(x)+1,Y(y)+1,13,13,color,'rx="2"')}
      <path transform="translate(${X(x)+3} ${Y(y)+3})" fill="#fff6dd" d="M4 0h1v3h1v1h3v1H6v1H5v3H4V6H3V5H0V4h3V3h1z"/></g>`;
  }
  const head=`<path fill="#ff8faa" d="M15 8h7v-2h2v2h-2v2h2v2h-2v-2h-7z"/>
    <path fill="#ddbcff" d="M0 0h14v2h2v12h-2v2H0v-2h-2V2h2z"/>
    <path fill="#231532" d="M9 2h4v4H9zm0 8h4v4H9z"/>
    <path fill="white" d="M10 2h2v2h-2zm0 8h2v2h-2z"/> `;
  const colors=['#c7a1ff','#b78cff','#a87bf9','#9566ef','#8359db','#7749c8','#683fba','#5a38a3'];
  let body='';
  for(let i=maxTail;i>=0;i--){
    const size=i>0?Math.max(8,14-2*Math.floor(i/5)):16;
    const offset=(16-size)/2;
    let segment=i===0?`<g class="face">${head}</g>`:rect(offset,offset,size,size,colors[Math.min(i-1,7)],'rx="2"');
    if(i>8){
      const eaten=food[i-9].t;
      styles+=`@keyframes grow${i}{0%,${pct(eaten)}{opacity:0}${pct(eaten+1)},100%{opacity:1}}
`;
      segment=`<g class="grow" style="animation:grow${i} ${duration}s linear ${phase}s infinite">${segment}</g>`;
    }
    body+=`<g class="mover" style="animation-delay:${(i-14)*duration/ticks}s">${segment}</g>`;
  }
  const still=`<g class="still" style="display:none" transform="translate(${X(8)} ${Y(3)})">${head}${colors.map((c,i)=>rect(-16*(i+1),2,12,12,c,'rx="2"')).join('')}</g>`;
  return svg(912,174,`Contribution snake · ${days[0].date} – ${days.at(-1).date} · Active days: ${food.length}`,
    `<style>${styles}</style>
    <defs><clipPath id="board"><rect x="${left-4}" y="40" width="${step*weeks.length+8}" height="122"/></clipPath></defs>
    ${rect(0,0,912,174,'#16152b','rx="8"')}${months}${grid}${dots}
    <g clip-path="url(#board)">${body}${still}</g>${sparks}`);
}

const stats = process.argv[2] ? JSON.parse(await readFile(process.argv[2],'utf8')) : await publicStats();
const {repos,stars,days}=stats;
const valid = n=>Number.isSafeInteger(n) && n>=0;
if(!valid(repos) || !valid(stars) || !days.length || days.length>372 ||
   days.some((d,i)=>!valid(d.contributionCount) || !/^\d{4}-\d{2}-\d{2}$/.test(d.date) ||
      new Date(d.date).getUTCDay()!==d.weekday || (i && Date.parse(d.date)-Date.parse(days[i-1].date)!==86400000)))
  throw new Error('Invalid contribution data');
const out=process.env.ART_DIR || 'output';
await mkdir(out,{recursive:true});
await writeFile(out+'/stats.svg',cards(stats));
await writeFile(out+'/stats-mobile.svg',cards(stats,true));
await writeFile(out+'/snake.svg',snake(days));
console.log('Rendered',days.length,'calendar days and',days.filter(d=>d.contributionCount).length,'active days.');
