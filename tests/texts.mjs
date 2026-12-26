// Finds every text the game shows and checks that French and Egyptian Arabic have it.
import fs from 'fs'; const D=new URL('../game/js/',import.meta.url), rd=f=>fs.readFileSync(new URL(f,D),'utf8'), out=new Map(), un=s=>{try{return (0,eval)(s)}catch{return s}}, add=(k,f)=>{if(!out.has(k))out.set(k,f)};
for (const f of ['main.js','chart.js','story.js']) { const s=rd(f);
  for (let i=0;(i=s.indexOf('L`',i))>=0;i+=2) { if(/[\w$]/.test(s[i-1]))continue; let j=i+2,k='',n=0; while(s[j]!=='`'){ if(s[j]==='$'&&s[j+1]==='{'){let d=1;j+=2;while(d){ if(s[j]==='`'){j++;while(s[j]!=='`')j++;} if(s[j]==='{')d++; if(s[j]==='}')d--; j++;} k+='{'+n+++'}';} else if(s[j]==='\\'){k+=String.fromCharCode(parseInt(s.slice(j+2,j+6),16));j+=6;} else k+=s[j++]; } add(k,f+' L'); }
  for (const m of s.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g)) { const t=un(m[0]); if(/^[A-Z{,\u2190][^;<>=]*[a-z]|^\d(st|nd|rd|th)$/.test(t)&&!/^(Arrow|Key|Shift[LR]|Numpad|Digit|Bracket|Backs|Backq|Semicolon|Quote|Comma|Period|Slash|Escape)/.test(t)) add(t,f); } }
const {CALLS,CHEERS}=await import('../game/js/lines.js'); for(const c of CALLS)add(c,'calls'); for(const k in CHEERS)for(const c of CHEERS[k])add(c,'cheer '+k);
const {ANIMALS}=await import('../game/js/race.js'); for(const a of Object.values(ANIMALS)){add(a.name,'animal');add(a.kind,'kind');for(const k of['strength','why'])a[k]&&add(a[k],k);}
for (const m of rd('race.js').matchAll(/(?:loseLife\(|why: |trap: |log: |branch: |roots: |stump: |\? |: )('(?:[^'\\]|\\.)*'|"[^"]*")/g)) { const t=un(m[1]); if(/^[A-Z].* /.test(t)) add(t,'race'); }
const {LEVELS,MODES}=await import('../game/js/levels.js'); for(const l of LEVELS){add(l.name,'level');add(l.news,'news');} for(const m of Object.values(MODES))add(m.name,'mode');
const {TRACKS}=await import('../game/js/track.js'); for(const t of Object.values(TRACKS))add(t.name,'track');
const {MOVES,TRIALS}=await import('../game/js/powers.js'); for(const m of Object.values(MOVES))for(const k of['name','short','how','brief','what'])add(m[k],'move.'+k); for(const t of Object.values(TRIALS))for(const k of['name','goal','brief'])add(t[k],'trial.'+k);
const cs=rd('course.js'); for(const m of cs.matchAll(/name: ('[^']*'|"[^"]*")/g))add(un(m[1]),'course'); for(const m of cs.matchAll(/goal: '([^']*)'/g))add(m[1],'goal'); for(const m of cs.matchAll(/job\('\w+', ('[^']*'|"[^"]*"), '([^']*)', '([^']*)'/g)){add(un(m[1]),'job');add(m[2],'job');add(m[3],'job');}
for(const m of rd('world.js').matchAll(/name: '([^']*)', fog/g))add(m[1],'theme');
const h=rd('../index.html'), b=h.slice(h.indexOf('<body>')).replace(/<script[\s\S]*?<\/script>/g,'').replace(/<(\w+)[^>]*data-keep[^>]*>[^<]*<\/\1>/g,''); for(const t of b.split(/<[^>]*>/)){const x=t.replace(/&minus;/g,'\u2212').replace(/&[^;]+;/g,'').trim(); if(/[a-z]/i.test(x))add(x,'html');} for(const m of b.matchAll(/(?:aria-label|title|placeholder)="([^"]*)"/g))add(m[1],'attr');
for (const k of [...out.keys()]) if (/=>|Sans$|^(Look|File)$/.test(k)) out.delete(k); // code and names of parts of the page, not texts
const keys = [...out.keys()]; let bad = 0;
// `node tests/texts.mjs list` prints every text of the game with the file it comes from
if (process.argv[2] === 'list') for (const [k, f] of out) console.log(f + '|' + k);
else for (const code of ['fr', 'ar']) {
  const book = (await import(`../game/js/lang/${code}.js`)).default, missing = keys.filter(k => !(k in book)), index = JSON.parse(rd(`../voice/${code}.json`)), holes = k => [...new Set(k.match(/\{\w+\}/g))].sort().join();
  const odd = keys.filter(k => typeof book[k] === 'string' && holes(book[k]) !== holes(k)), mute = [...CALLS, ...Object.values(CHEERS).flat()].filter(k => !index[k]);
  for (const [n, l] of [['has every text', missing], ['keeps every {name}', odd], ['has a recording of every fixed line', mute]]) { if (l.length) bad++; console.log(l.length ? 'FAIL' : 'pass', code, n, l.length ? JSON.stringify(l) : keys.length); }
}
process.exit(bad ? 1 : 0);
