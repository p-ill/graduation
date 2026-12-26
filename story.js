/* 졸업식 — 본편 진행 (index.html 의 </body> 바로 위에서 불러옵니다) */
(() => {
const PLACES = {
  library: { name:'도서관', item:'note',
    intro:'도서관. 반쯤 내려온 블라인드 사이로 눈빛이 들어온다.\n누군가 방금까지 앉아 있던 것처럼, 창가 의자 하나가 빠져 있다.',
    ask:'여기서 둘이 몰래 나눈 이야기는 무엇이었나요?',
    spots:[['창가 자리','지능','책 사이에 접힌 쪽지가 끼워져 있다. 익숙한 글씨다.',true],
           ['대출대','이성','대출 기록의 마지막 날짜가 한 달 전에서 멈춰 있다.'],
           ['높은 서가','근력','먼지 쌓인 졸업앨범. 몇 장이 뜯겨 있다.']] },
  cafeteria: { name:'급식실', item:'milk',
    intro:'급식실. 의자가 전부 식탁 위에 올라가 있다.\n배식구 쪽에서 희미하게 김이 오른다.',
    ask:'A가 늘 뺏어 먹던 것은 무엇이었나요?',
    spots:[['늘 앉던 식탁','행운','의자 밑에 딸기우유가 하나 놓여 있다. 차갑다.',true],
           ['배식구','민첩','식판 두 개가 가지런히 놓여 있다. 딱 두 개.'],
           ['게시판','지능','이번 달 식단표. 내일 날짜부터는 전부 비어 있다.']] },
  studio: { name:'방송실', item:'tape',
    intro:'방송실. ON AIR 등이 혼자 켜져 있다.\n스피커에서 낮은 잡음이 흐른다.',
    ask:'방송으로 꼭 틀어 보고 싶었던 노래는 무엇이었나요?',
    spots:[['녹음 장비','지능','라벨에 두 사람의 이름이 적힌 테이프가 걸려 있다.',true],
           ['마이크','이성','켜지 않은 마이크에서 누군가의 숨소리가 들린다.'],
           ['서랍','근력','뻑뻑한 서랍 안에 지난 축제의 큐시트가 있다.']] },
  field: { name:'운동장', item:'clover',
    intro:'운동장. 눈 위에 발자국은 두 사람 것뿐이다.\n골대 그물이 바람도 없이 흔들린다.',
    ask:'체육대회 날, 여기서 무슨 일이 있었나요?',
    spots:[['눈 쌓인 화단','행운','눈 아래에 네잎클로버가 파랗게 남아 있다.',true],
           ['스탠드','민첩','계단 끝에 누가 두고 간 체육복 상의가 있다.'],
           ['골대','근력','그물에 걸린 공은 손대자마자 차갑게 굳는다.']] },
  sink: { name:'뒤편 개수대', item:'tie',
    intro:'건물 뒤편 개수대. 수도꼭지 하나에서 물이 똑똑 떨어진다.\n이 겨울에, 얼지도 않고.',
    ask:'여기서 다퉜던 적이 있나요? 무엇 때문이었나요?',
    spots:[['수도꼭지','민첩','배수구 옆에 걸린 머리끈을 건져 냈다.',true],
           ['낡은 벽','지능','벽의 낙서. 두 사람의 키를 잰 금이 남아 있다.'],
           ['물웅덩이','이성','물에 비친 그림자가 하나뿐인 것 같았다.']] }
};
const ITEMS = { note:'접힌 쪽지', milk:'딸기우유', tape:'녹음 테이프', clover:'네잎클로버', tie:'머리끈' };
/* 방문 순서에 따른 몬스터: 이름, 체력, 공격력 */
const FOES = [
  { name:'먼지 덩어리', hp:30, atk:8,  b:'저게 뭐지? 눈이 달린 것 같은데.', a:'저건 저쪽에서 넘어온 것이다.' },
  { name:'빈 교복',     hp:45, atk:13, b:'여긴 내가 알던 학교가 아닌 것 같다.', a:'B의 냄새를 맡고 온 것 같다.' },
  { name:'긴 그림자',   hp:60, atk:18, b:'아프다. 꿈이라면 이렇게 아플 리 없다.', a:'B의 피는 아직 따뜻하다.' },
  { name:'얼굴 없는 담임', hp:75, atk:24, b:'손끝이 점점 차가워진다.', a:'이곳에 오래 두면 B는 돌아갈 수 없다.' },
  { name:'저쪽의 문지기', hp:90, atk:30, b:'눈앞이 흐려진다. 한 번만 더 맞으면 위험하다.', a:'네가 붙잡을수록 B가 위험해진다.' }
];
const MOVES = { hit:['때리기','근력'], guard:['감싸기','민첩'], weak:['약점 찾기','지능'], calm:['숨 고르기','이성'] };

let S = null, started = false, shownItems = null, endingDrawn = false;
const josa = (w,a,b) => w + ((w.charCodeAt(w.length-1)-0xAC00)%28 ? a : b);
const path = () => `rooms/${code}/story`;
const say = (text, to='') => ({ type:'nar', to, text });
const roll = stat => { const v = room.profiles?.[role]?.stats?.[stat] ?? 0, n = 1 + Math.random()*100|0; return { ok:n <= 40+v, n, t:40+v, v }; };
const dice = (stat, r) => `［${stat} 판정 ${r.n} / ${r.t} — ${r.ok?'성공':'실패'}］`;
const myName = () => room.profiles?.[role]?.name || role;

/* 상태 변경은 항상 트랜잭션 한 번. 성공한 쪽만 나레이션을 올립니다. */
async function act(fn){
  let out = [];
  const ok = await db.tx(path(), s => {
    out = [];
    if(!s) return s;
    s = JSON.parse(JSON.stringify(s));
    for(const k of ['visited','explored','items','acted','memories','last']) s[k] ||= {};
    return fn(s, out) === false ? undefined : s;
  });
  if(ok) for(const line of out) await db.push(`rooms/${code}/chat`, line);
}

/* ── 행동 ── */
const goPlace = key => act((s,out) => {
  if(s.phase!=='choose' || s.visited[key]) return false;
  const p = PLACES[key];
  Object.assign(s, { phase:'explore', place:key, turns:0, found:false });
  s.visited[key] = Object.keys(s.visited).length + 1;
  out.push(say(p.intro), say(p.ask));
});

const explore = i => { const [spot, stat, text, key] = PLACES[S.place].spots[i], r = roll(stat);
  return act((s,out) => {
    const id = s.place+i;
    if(!['explore','omen'].includes(s.phase) || s.explored[id]) return false;
    s.explored[id] = true;
    out.push(say(`${myName()} — ${spot}\n${dice(stat,r)}`));
    if(key){                                  /* 소품은 실패해도 얻습니다 */
      s.found = true; s.items[PLACES[s.place].item] = true;
      if(!r.ok) out.push(say('손끝이 베였다. 그래도 놓지 않았다.'));
      out.push(say(text));
    } else if(r.ok) out.push(say(text));
    else out.push(say('들여다보았지만 잘 보이지 않는다. 등 뒤가 서늘하다.'));
  });
};

const onTalk = text => act((s,out) => {
  if(s.phase==='explore' || s.phase==='omen'){
    const m = s.memories[s.place] ||= {};
    m[role] ||= text.slice(0,80);
    s.turns = (s.turns||0) + 1;
    if(s.phase==='explore' && s.turns>=4 && s.found){
      s.phase='omen'; s.turns=0; out.push(say('어디선가, 바닥을 끄는 소리가 들린다.'));
    } else if(s.phase==='omen' && s.turns>=2){
      const n = s.visited[s.place]-1, f = FOES[n];
      Object.assign(s, { phase:'battle', foe:{ n, hp:f.hp }, acted:{}, mark:false, guard:false });
      out.push(say(`${josa(f.name,'이','가')} 나타났다.\n두 사람이 한 번씩 행동하면 상대가 움직인다.`));
    }
  } else if(s.phase==='final' && role==='A') s.spoke = true;
  else return false;
});

const fight = move => { const [label, stat] = MOVES[move], r = roll(stat), crit = Math.random()*100 < (room.profiles?.[role]?.stats?.['행운']??0)/2;
  return act((s,out) => {
    if(s.phase!=='battle' || s.acted[role]) return false;
    const f = FOES[s.foe.n];
    s.acted[role] = true;
    out.push(say(`${myName()} — ${label}\n${dice(stat,r)}`));
    if(move==='hit' && r.ok){
      let d = 14 + Math.round(r.v/4);
      if(s.mark){ d*=2; s.mark=false; }
      if(crit){ d = Math.round(d*1.5); out.push(say('운 좋게 급소에 들어갔다.')); }
      /* 마지막 전투는 B가 간당간당해지기 전까지 끝나지 않습니다 */
      s.foe.hp = Math.max(s.foe.n===4 && s.hp>15 ? 1 : 0, s.foe.hp-d);
      out.push(say(`${josa(f.name,'이','가')} 크게 흔들린다.`));
    } else if(move==='guard' && r.ok){ s.guard = true; out.push(say('한 사람이 다른 한 사람의 앞을 막아선다.')); }
    else if(move==='weak' && r.ok){ s.mark = true; out.push(say('어디를 노려야 할지 보인다. 다음 공격이 깊게 들어간다.')); }
    else if(move==='calm' && r.ok){ s.hp = Math.min(100, s.hp+10); out.push(say('천천히 숨을 내쉰다. B의 몸에 온기가 돌아온다.')); }
    else out.push(say('손이 헛나갔다.'));

    if(s.foe.hp<=0){
      s.phase='after';
      out.push(say(`${josa(f.name,'이','가')} 눈처럼 흩어졌다.`), say(f.b,'B'), say(f.a,'A'));
      if(s.foe.n===2) out.push(say('B를 부축하려던 A의 손이, 방금 B를 그대로 지나간 것 같다.'));
      return;
    }
    if(s.acted.A && s.acted.B){
      const d = Math.round(f.atk * (s.guard?0.5:1));
      s.hp = Math.max(1, s.hp-d);              /* B는 쓰러지지 않습니다 */
      s.acted = {}; s.guard = false;
      out.push(say(`${josa(f.name,'이','가')} B에게 달려든다. B의 체력 -${d}`));
      if(s.hp<=15) out.push(say('B의 무릎이 꺾인다. 지금 끝내야 한다.'));
    }
  });
};

const moveOn = () => act((s,out) => {
  if(s.phase!=='after') return false;
  if(Object.keys(s.visited).length<5){
    s.phase='choose'; s.hp = Math.min(100, s.hp + [30,25,15,10,0][s.foe.n]);
    out.push(say('두 사람은 다시 복도로 나왔다. 어디로 갈까.'));
  } else {
    Object.assign(s, { phase:'final', place:null });
    out.push(say('강당. 아무도 없는 의자들 위로 눈빛이 내려앉는다.\n더 이상 아무것도 쫓아오지 않는다.'), say('말해야 할 때가 됐다.','A'));
  }
});

const letGo = () => confirm('B를 보내 줄까요? 되돌릴 수 없습니다.') && act((s,out) => {
  if(s.phase!=='final') return false;
  s.phase='gift';
  out.push(say('A가 B의 손을 놓는다.'), say('가기 전에, A에게 무엇을 건네고 싶나요?','B'));
});
const give = key => act((s,out) => {
  if(s.phase!=='gift') return false;
  s.phase='last'; s.gift=key;
  out.push(say(`B가 ${josa(ITEMS[key],'을','를')} 건넨다.`), say('마지막 한마디를 적어 주세요. 둘 다 적으면 함께 보입니다.'));
});
function lastWord(){
  const t = prompt('마지막 한마디'); if(!t?.trim()) return;
  act((s,out) => {
    if(s.phase!=='last' || s.last[role]) return false;
    s.last[role] = t.trim().slice(0,100);
    if(s.last.A && s.last.B){
      s.phase='photo';
      for(const r of ['A','B']) out.push({ type:'say', from:r, text:s.last[r] });
      out.push(say('“사진, 지금 찍자.”'));
    }
  });
}
const shoot = () => act(s => { if(s.phase!=='photo') return false; s.phase='end'; });

/* ── 화면 ── */
const css = el('style'); css.textContent = `
#acts{display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px 0;background:var(--ink);align-items:center}
#acts:empty{display:none}#acts button{padding:5px 12px}
main{position:relative}
#toast{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);background:var(--ink);border:1px solid var(--paper);padding:18px 28px;text-align:center;box-shadow:4px 4px 0 #000;z-index:5}
#toast canvas,#ending canvas{width:80px;height:80px;image-rendering:pixelated}
#flash{position:fixed;inset:0;background:#fff;z-index:20;animation:flash 3s forwards;pointer-events:none}
@keyframes flash{0%,15%{opacity:1}100%{opacity:0}}
#ending{position:fixed;inset:0;background:#000;z-index:10;overflow:auto;text-align:center;padding:12vh 20px}
#ending>*{max-width:460px;margin:0 auto 26px;opacity:0;animation:rise 2s forwards;white-space:pre-line}
@keyframes rise{to{opacity:1}}`;
document.head.append(css);
const bar = el('div'); bar.id='acts'; $('#say').before(bar);

function itemIcon(k){
  const c=el('canvas'); c.width=c.height=16; const x=c.getContext('2d'), R=(col,a,b,w,h)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};
  if(k==='note'){R('#e9e9e6',3,3,10,10);R('#8a90a0',10,3,3,3);for(const y of [7,9,11])R('#39435a',5,y,6,1);}
  if(k==='milk'){R('#e9e9e6',4,5,8,10);R('#c5ccdc',5,3,6,2);R('#c98b95',4,8,8,4);R('#e9e9e6',7,9,2,2);R('#8a90a0',9,1,1,3);}
  if(k==='tape'){R('#8a90a0',1,4,14,9);R('#e9e9e6',3,5,10,3);R('#0b0e14',4,9,3,3);R('#0b0e14',9,9,3,3);}
  if(k==='clover'){for(const [a,b] of [[4,2],[8,2],[4,6],[8,6]]){R('#7f9c85',a,b,4,4);R('#a9c2ad',a+1,b+1,1,1);}R('#22304d',7,5,2,2);R('#7f9c85',8,10,1,3);R('#7f9c85',9,13,1,2);}
  if(k==='tie'){R('#8fa3cc',4,4,8,2);R('#8fa3cc',4,11,8,2);R('#8fa3cc',3,5,2,7);R('#8fa3cc',11,5,2,7);R('#e9e9e6',7,12,3,2);}
  return c;
}
function toast(k){
  const t=el('div'); t.id='toast'; t.append(itemIcon(k), el('div',null,josa(ITEMS[k],'을','를')+' 얻었다'));
  $('main').append(t); setTimeout(()=>t.remove(),2600);
}
function backdrop(key){
  if(!key) return paintHall();
  const x=$('#hallbg').getContext('2d'), R=(col,a,b,w,h)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};
  R('#162039',0,0,320,120); R('#1a2136',0,120,320,60);
  if(key==='library') for(let a=10;a<300;a+=62){R('#0b0e14',a,20,48,100);for(let y=26;y<115;y+=22){for(let i=a+4;i<a+44;i+=5)R(i%3?'#39435a':'#5d6b8a',i,y+(i%4),3,16-(i%4));R('#2a334a',a,y+16,48,2);}}
  if(key==='cafeteria') for(let y=96;y<176;y+=30) for(let a=14;a<300;a+=104){R('#39435a',a,y,84,6);R('#0b0e14',a+6,y+6,3,16);R('#0b0e14',a+75,y+6,3,16);R('#0b0e14',a+16,y-10,14,10);R('#0b0e14',a+52,y-10,14,10);}
  if(key==='studio'){R('#0b0e14',50,30,220,60);R('#22304d',56,36,208,48);R('#c98b95',140,12,40,10);R('#2a334a',30,110,260,30);for(let a=40;a<280;a+=14){R('#8a90a0',a,116,4,4);R('#0b0e14',a+1,122,2,12);}R('#0b0e14',158,84,5,28);R('#5d6b8a',154,76,13,12);}
  if(key==='field'){R('#39435a',0,110,320,70);R('#5d6b8a',0,110,320,2);R('#5d6b8a',96,62,128,3);R('#5d6b8a',96,62,3,52);R('#5d6b8a',221,62,3,52);for(let a=104;a<220;a+=10)R('#5d6b8a',a,66,1,44);for(let y=72;y<110;y+=9)R('#5d6b8a',100,y,120,1);}
  if(key==='sink'){R('#2a334a',0,30,320,90);for(let y=36;y<120;y+=12)for(let a=(y%24?0:16);a<320;a+=32)R('#1d2a47',a,y,30,10);R('#39435a',40,108,240,6);R('#39435a',46,114,228,20);for(let a=66;a<270;a+=48){R('#4b5672',a,88,4,20);R('#4b5672',a,88,12,4);}R('#8fa3cc',76,96,2,3);}
}

function actions(){
  bar.replaceChildren();
  const btn=(t,f,off)=>{const b=el('button',null,t);b.type='button';b.disabled=!!off;b.onclick=f;bar.append(b);};
  const note=t=>bar.append(el('span','sub',t));
  const s=S, has=(o,k)=>s[o]?.[k];
  if(s.phase==='choose') for(const k in PLACES) btn(PLACES[k].name,()=>goPlace(k),has('visited',k));
  if(s.phase==='explore'||s.phase==='omen') PLACES[s.place].spots.forEach((sp,i)=>btn(`${sp[0]} · ${sp[1]}`,()=>explore(i),has('explored',s.place+i)));
  if(s.phase==='battle'){
    for(const k in MOVES) btn(`${MOVES[k][0]} · ${MOVES[k][1]}`,()=>fight(k),has('acted',role));
    note(has('acted',role)?'상대를 기다리는 중':`${FOES[s.foe.n].name} ${s.foe.hp}/${FOES[s.foe.n].hp}`);
  }
  if(s.phase==='after') btn(Object.keys(s.visited).length<5?'다음 장소로':'강당으로',moveOn);
  if(s.phase==='final' && role==='A') btn('보내주기',letGo,!s.spoke);
  if(s.phase==='gift') role==='B' ? Object.keys(s.items||{}).forEach(k=>btn(ITEMS[k],()=>give(k))) : note('B가 무언가를 고르고 있다');
  if(s.phase==='last') has('last',role) ? note('상대를 기다리는 중') : btn('마지막 한마디 적기',lastWord);
  if(s.phase==='photo') btn('사진 찍기',shoot);
}

function ending(){
  if(endingDrawn) return; endingDrawn=true;
  const flash=el('div'); flash.id='flash'; document.body.append(flash); setTimeout(()=>flash.remove(),3000);
  const box=el('div'); box.id='ending'; document.body.append(box);
  const lines=['찰칵.','A가 웃고 있었는지, 울고 있었는지는\nB만 안다.'];
  for(const [k,m] of Object.entries(S.memories||{})) for(const r of ['A','B']) if(m[r]) lines.push(`${PLACES[k].name}, ${room.profiles[r].name}\n“${m[r]}”`);
  lines.push('졸업식날, 오전 8시.\nB는 눈을 떴다.','교복 바지 주머니에 무언가 있다.');
  lines.forEach(t=>box.append(el('p',null,t)));
  const last=el('div'); last.append(itemIcon(S.gift), el('p',null,ITEMS[S.gift]), el('h2',null,'졸업 축하해.')); box.append(last);
  [...box.children].forEach((n,i)=>{ n.style.animationDelay=(2+i*1.8)+'s'; n.onanimationstart=()=>n.scrollIntoView({block:'nearest',behavior:'smooth'}); });
}

function update(v){
  if(!v) return;
  S=v;
  const items=Object.keys(v.items||{});
  if(shownItems) items.filter(k=>!shownItems.includes(k)).forEach(toast);
  shownItems=items;
  const place=v.place && PLACES[v.place];
  $('header span').textContent=place?place.name:(v.phase==='choose'||v.phase==='after')?'복도':'강당';
  backdrop(v.place);
  actions(); drawPane();
  if(v.phase==='end') ending();
}

/* ── 기존 화면에 연결 ── */
const basePane = drawPane;
drawPane = () => {
  basePane();
  const pane=$('#pane');
  if(tab==='inv' && S){
    const slots=pane.querySelectorAll('.slot');
    Object.keys(S.items||{}).forEach((k,i)=>{ const slot=slots[i+1]; slot.title=ITEMS[k]; slot.append(itemIcon(k)); });
  }
  if(tab==='state' && S){
    const hp=S.hp??100;
    const bar=el('div','hp'), f=el('b'); f.style.width=hp+'%'; bar.append(f);
    pane.replaceChildren(el('div',null,`B의 체력 ${hp} / 100`), bar,
      el('p','sub',hp>60?'아직은 괜찮다.':hp>25?'숨이 가쁘다.':'위험하다.'));
  }
};

async function begin(){
  if(started) return; started=true;
  const form=$('#say'), send=form.onsubmit;
  form.onsubmit=e=>{ const t=$('#text').value.trim(); send(e); if(t) onTalk(t); };
  const first = await db.tx(path(), v => v ? undefined : { phase:'choose', hp:100 });
  db.on(path(), update);
  if(first) await db.push(`rooms/${code}/chat`, say('출발하기 전, A가 필름 카메라를 꺼냈다가 다시 넣는다.\n“사진은 마지막에 찍자.”\n\n어디부터 둘러볼까.'));
}
const baseStart = startGame;
startGame = async () => { await baseStart(); begin(); };
if(opened) begin();
})();
