export const THEMES=['technology','care','landscape','growth','connection','discovery'];
export function classify(text){const s=text.toLowerCase();const terms={technology:['computer','software','code','digital','technology','artificial intelligence','algorithm','internet'],care:['help','kindness','care','support','compassion','health','healing'],landscape:['mountain','nature','forest','ocean','climate','landscape','ridge','environment'],growth:['attention','growth','mindful','habit','learn','change','reflect'],connection:['friend','relationship','community','family','people','belong','love'],discovery:['science','curious','discover','question','research','explore']};let best='growth',score=0;for(const [key,words]of Object.entries(terms)){const n=words.reduce((a,w)=>a+(s.match(new RegExp('\\b'+w+'\\w*','g'))||[]).length,0);if(n>score){score=n;best=key}}return best}
const TITLE_ABBR=/(?:^|[\s"“‘(])(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|Mt|Gen|Gov|Sen|Rep|Rev|Capt|Col|Lt|Sgt|Hon)\.$/;
const SOFT_ABBR=/(?:^|[\s(])(?:vs|etc|e\.g|i\.e|approx|No|Vol|Inc|Ltd|Co|Corp|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.$/;
function joinsNext(prev,next){const p=prev.trimEnd(),n=next.trimStart();if(!n)return false;if(/\d\.$/.test(p)&&/^\d/.test(next))return true;if(/[A-Za-z]\.$/.test(p)&&/^[A-Za-z]/.test(next))return true;if(/(?:^|[\s"“‘(])[A-Z]\.$/.test(p))return true;if(TITLE_ABBR.test(p))return true;if((SOFT_ABBR.test(p)||/(?:[A-Z]\.){2,}$/.test(p))&&/^[a-z0-9]/.test(n))return true;return false}
// Paragraphs glued together by an extractor ("order.Many") get their break back.
export function cleanPublisherText(text){
  return String(text||'').replace(/^\s*Logo text(?:[ \t]+|\r?\n+)(?=\S)/i,'');
}
export function repairJoins(text){return String(text||'').replace(/([a-zà-ÿ)\]]{2}[.!?][”’"']?)(?=[A-Z“‘"][a-z])/g,'$1\n\n')}
const BLOCKS='p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,figcaption,dd,dt';
// Text of an HTML tree, one paragraph per block element.
export function blockText(root){if(!root)return '';const nodes=Array.from(root.querySelectorAll(BLOCKS)).filter(n=>!n.parentElement?.closest?.(BLOCKS));const parts=nodes.map(n=>String(n.textContent||'').replace(/\s+/g,' ').trim()).filter(Boolean);return parts.length?parts.join('\n\n'):String(root.textContent||'').trim()}
export function sentences(text){const raw=text.match(/[^.!?]+(?:[.!?]+[”’"']*|$)/g)||[text];const out=[];for(const piece of raw){if(out.length&&joinsNext(out[out.length-1],piece))out[out.length-1]+=piece;else out.push(piece)}return out.map(s=>s.trim()).filter(Boolean)}
export function duration(text,rate=1){return Math.max(1,Math.round(text.trim().split(/\s+/).length/(155*rate)))}
// Library shelves. Each takes the article list and returns plain groups, so the rules are testable.
const key=s=>String(s||'').trim().toLowerCase();
const newest=(a,b)=>(b.added||0)-(a.added||0);
// Publications with at least `min` unfinished articles (the playing one aside), most recently saved first.
export function publicationGroups(articles,currentId,{min=3,max=3,per=10}={}){const groups=new Map();for(const a of articles){if(a.finished||a.id===currentId||!key(a.source))continue;const k=key(a.source);if(!groups.has(k))groups.set(k,{name:a.source.trim(),items:[],latest:0});const g=groups.get(k);g.items.push(a);g.latest=Math.max(g.latest,a.added||0)}return [...groups.values()].filter(g=>g.items.length>=min).sort((a,b)=>b.latest-a.latest).slice(0,max).map(g=>({name:g.name,count:g.items.length,items:[...g.items].sort(newest).slice(0,per)}))}
// Writers you've saved at least `min` articles by; shown only when there are at least `least` of them.
export function writerGroups(articles,{min=2,least=2,max=12}={}){const groups=new Map();for(const a of articles){const k=key(a.author);if(!k)continue;if(!groups.has(k))groups.set(k,{name:a.author.trim(),count:0,latest:null});const g=groups.get(k);g.count++;if(!g.latest||(a.added||0)>(g.latest.added||0))g.latest=a}const list=[...groups.values()].filter(g=>g.count>=min).sort((a,b)=>b.count-a.count||(b.latest.added||0)-(a.latest.added||0)).slice(0,max);return list.length>=least?list:[]}
// Unstarted articles that fit a short gap, shortest first; shown only when there are at least `min`.
export function quickListens(articles,currentId,minutesOf,{limit=5,min=3,per=10}={}){const list=articles.filter(a=>!a.finished&&a.id!==currentId&&!((a.position||0)>0)&&minutesOf(a)<=limit).sort((a,b)=>minutesOf(a)-minutesOf(b)||newest(a,b));return list.length>=min?list.slice(0,per):[]}
// Shelves further down drop cards an earlier shelf already shows; a shelf left with fewer than `min` cards is skipped.
export function withoutRepeats(groups,shownIds,{min=3}={}){const shown=new Set(shownIds);const out=[];for(const g of groups){const items=g.items.filter(a=>!shown.has(a.id));if(items.length<min)continue;items.forEach(a=>shown.add(a.id));out.push({...g,items})}return out}
export function clamp(n,min,max){return Math.min(max,Math.max(min,n))}
export function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export function validArticle(data){return typeof data?.title==='string'&&typeof data?.text==='string'&&data.text.trim().length>0}
export function speechChunk(article,start,{target=700,max=1600}={}){const ss=sentences(article.text);const from=Math.max(0,Math.min(Number(start)||0,ss.length-1));let end=from,text='';while(end<ss.length&&(text.length<target||end===from)){const next=ss[end];if(text.length&&text.length+next.length>max)break;text+=(text?' ':'')+next;end++}if(text.length>8000)throw new Error('This passage is too long to narrate. Split it into shorter sentences.');return {text,start:from,end,total:ss.length,previous:ss.slice(Math.max(0,from-2),from).join(' ').slice(-500),next:ss.slice(end,end+2).join(' ').slice(0,500)}}
