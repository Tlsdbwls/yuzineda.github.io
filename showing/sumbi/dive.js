// 잠항 시퀀스: 스크롤 위치 하나(s: 0~6)가 바다 · 조종석 · HUD 수치를 모두 움직인다.
// s 0 시야 / 1 하강 / 2 탐사 / 3 주의 / 4 경고 / 5 상승. 시나리오 수치는 원본 HUD 5종과 같다.
(()=>{
  const sec=document.querySelector('.dive-seq');if(!sec)return;
  const $=q=>sec.querySelector(q),$$=q=>[...sec.querySelectorAll(q)];
  const track=$('.ds-track'),stage=$('.ds-stage'),ocean=$('.ds-ocean'),video=$('.ds-ocean video'),tint=$('.ds-depthtint');
  const cockpit=$('.ds-cockpit'),shade=$('.ds-cockpit-shade'),dim=$('.ds-dim'),hud=$('.ds-hud'),alertEl=$('.ds-alert');
  const caps=$$('.ds-cap'),rail=$$('.ds-rail li'),hint=$('.ds-hint'),hold=$('.ds-hold');
  const states=caps.map(c=>c.dataset.state),N=states.length;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
  // 키프레임: [위치, 값] 사이를 부드럽게 잇는다
  const kf=(keys,s)=>{
    if(s<=keys[0][0])return keys[0][1];
    for(let i=0;i<keys.length-1;i++){const[a,va]=keys[i],[b,vb]=keys[i+1];if(s<=b){const t=smooth((s-a)/(b-a));return Array.isArray(va)?va.map((v,k)=>lerp(v,vb[k],t)):lerp(va,vb,t)}}
    return keys[keys.length-1][1];
  };
  const band=(s,a,b,c,d)=>clamp((s-a)/(b-a))*(1-clamp((s-c)/(d-c)));   // a~b 나타나고 c~d 사라짐

  /* ── 수치 ── */
  const MINT=[124,242,210],SKY=[159,232,255],CORAL=[255,132,102];
  const K={
    depth:[[.6,40],[1.15,64],[1.5,64],[2.0,150],[2.72,150],[3.05,128],[4.78,128],[5.3,84]],
    time:[[.6,150],[1.1,144],[1.5,144],[2.0,111],[2.72,111],[3.05,102],[3.6,102],[3.94,18]],
    surf:[[4.8,360],[5.3,240]],
    heading:[[2.72,45],[3.05,52],[3.6,52],[4.05,-50]],
    pitch:[[1.5,-4],[2.0,2],[2.72,2],[3.05,1],[3.6,1],[4.0,0],[4.8,0],[5.2,5]],
    ahead:[[2.72,31],[3.15,12]],
    o2:[[1.5,96],[2,82],[2.72,82],[3.05,79]],bat:[[1.5,93],[2,69],[2.72,69],[3.05,66]],co2:[[1.5,.1],[2,.3],[2.72,.3],[3.05,.4]],
    tone:[[3.75,MINT],[4.0,CORAL],[4.78,CORAL],[5.0,SKY]],
    /* ── 바다 [배율, x, y, 회전, 밝기, 채도] (1600×900 기준) ── 하강하면 위로, 상승하면 아래로, 회피하면 옆으로 */
    world:[[0,[1.1,0,18,0,.68,.9]],[.8,[1.12,0,24,0,.95,1]],[1.3,[1.13,0,8,0,1.14,1]],[2.0,[1.14,0,-26,0,.9,1]],[2.65,[1.16,-6,-22,0,.86,.95]],
      [3.15,[1.2,-34,6,0,.88,.95]],[3.45,[1.21,-34,8,0,.88,.95]],[3.8,[1.24,62,4,1.4,.8,.85]],[4.1,[1.18,24,-10,0,.6,.5]],[4.75,[1.16,16,-16,0,.58,.5]],[5.2,[1.14,0,14,0,1,1]],[6,[1.12,0,28,0,1.28,1.04]]]
  };

  /* ── HUD 요소 ── */
  const n={};hud.querySelectorAll('[data-n]').forEach(e=>(n[e.dataset.n]??=[]).push(e));
  const setN=(k,v)=>n[k]?.forEach(e=>{if(e.textContent!==v)e.textContent=v});
  const set=(e,v)=>{if(e.textContent!==v)e.textContent=v};
  const op=(e,v)=>{v=v.toFixed(3);if(e.__o!==v){e.__o=v;e.style.opacity=v;e.style.visibility=v==='0.000'?'hidden':'visible'}};
  // 값이 같으면 다시 쓰지 않음: SVG 속성·스타일을 건드리면 그 영역을 다시 그리므로
  const at=(e,k,v)=>{const c='__a'+k;if(e[c]!==v){e[c]=v;e.setAttribute(k,v)}};
  const st=(e,k,v)=>{const c='__s'+k;if(e[c]!==v){e[c]=v;e.style[k]=v}};
  const E={};['h-scrims','h-halo','halo-line','halo-glow','halo-dot','halo-ping','h-status','h-pill-caution','h-pill-warning','h-depth','depth-run','depth-target','depth-mark','depth-block','depth-arrow','depth-sub','depth-sub2','h-center','warn-card','center-label','center-num','center-warn','center-sub','warn-copy','h-chevrons','h-inst','heading-note','pitch-note','sonar-card','sonar','sonar-label','sonar-note','h-tag','h-mini','mini-descent-bar','mini-ascent-bar','hold-bar'].forEach(c=>E[c]=hud.querySelector('.'+c));
  const minis=$$('[data-mini]'),statusText=E['h-status'].querySelector('text');
  const reefPts=[[950,642],[964,590],[974,480],[984,350],[990,285],[1000,235],[1013,196],[1030,162],[1058,152],[1086,155],[1108,196],[1146,216],[1175,198],[1191,232],[1210,282],[1242,293],[1276,312],[1300,306],[1318,350],[1336,388]];
  const spline=p=>p.reduce((d,b,i)=>{if(!i)return`M${b}`;const a=p[i-1],z=p[Math.max(0,i-2)],c=p[Math.min(p.length-1,i+1)];return d+`C${(a[0]+(b[0]-z[0])/6).toFixed(1)} ${(a[1]+(b[1]-z[1])/6).toFixed(1)} ${(b[0]-(c[0]-a[0])/6).toFixed(1)} ${(b[1]-(c[1]-a[1])/6).toFixed(1)} ${b}`},'');
  const reef=$('.ds-reef'),reefPaths=[...reef.querySelectorAll('path')];reefPaths.forEach(p=>p.setAttribute('d',spline(reefPts)));
  // Halo: 원본과 같은 호(83,296 → 1513,296)를 t 지점에서 잘라 그림
  const halo=t=>{const P0=[83,296],P1=[798,38],P2=[1513,296],m=(a,b)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];const a=m(P0,P1),b=m(a,m(P1,P2));return{d:`M83 296Q${a[0].toFixed(2)} ${a[1].toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`,x:b[0],y:b[1]}};
  const dy=d=>391+d*.8447;                                           // 수심 → 눈금 위치
  const hm=m=>Math.floor(m/60)+':'+String(Math.floor(m%60)).padStart(2,'0');
  // 글자 교체: 상태 경계에서 잠깐 투명해진 사이에 문구가 바뀐다
  const MIDS=[1.82,2.86,3.86,4.9];
  const dip=(s,mids,w=.13)=>mids.reduce((o,m)=>Math.min(o,clamp(Math.abs(s-m)/w)),1);
  const TXT={
    heading:['NE','NE · 방위 유지 가능','NE','NW','NW · 방위 유지'],
    pitch:['하강 피치','피치 +2° · 롤 0°','피치 +1° · 롤 0°','수평','상승 피치'],
    sonarLabel:['하방 소나','전방 소나','전방 소나','전방 소나','상방 소나'],
    sonarNote:['해저까지','이상 없음','정면 우측 암초','이상 없음','수면까지 이상 없음']
  };

  const render=(s,now)=>{
    const k=1+MIDS.reduce((c,m)=>c+(s>=m?1:0),0);                     // HUD 문구 상태 1~5
    const T=dip(s,MIDS);
    const depth=kf(K.depth,s),time=kf(K.time,s),tone=kf(K.tone,s).map(Math.round);
    hud.style.setProperty('--tone',`rgb(${tone})`);
    const onStart=.55,boot=(d,l=.3)=>smooth(clamp((s-onStart-d)/l));  // HUD 켜짐: Halo → 시간 → 수심 → 계기 순서
    const warn=smooth(band(s,3.88,4.04,4.72,4.86)),caut=smooth(band(s,2.86,3.04,3.6,3.78)),numHide=smooth(band(s,3.76,3.88,4.88,5.0)),asc=smooth(clamp((s-4.85)/.2));

    /* Halo: 남은 시간 → 상승하면 다시 차오름 */
    const frac=s<4.88?time/150*boot(0,.4):lerp(.12,(128-depth)/128,smooth(clamp((s-4.88)/.34)));
    const h=halo(clamp(frac,.004,1));
    at(E['halo-line'],'d',h.d);at(E['halo-glow'],'d',h.d);
    at(E['halo-dot'],'transform',`translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`);
    op(E['halo-ping'],warn>0?warn*(.35+.35*Math.sin(now*.005)):0);
    op(E['h-halo'],boot(0,.12));op(E['h-scrims'],boot(.1)*(1-.4*warn));

    /* 상단 상태 줄 · 알림 */
    const e=150-time,el=String(Math.floor(e/60)).padStart(2,'0')+':'+String(Math.floor(e%60)).padStart(2,'0');
    set(statusText,k===5?'상승 중 · 링이 다시 차오릅니다':`DIVE 03 · 경과 ${el} · ${k===1?'하강 중':k===2?'심도 유지':'수동 조종'}`);
    op(E['h-status'],boot(.15)*(s<2.5?T:1-band(s,2.72,2.84,4.92,5.04)));   // 알림이 떠 있는 동안에는 상태 줄을 비움
    op(E['h-pill-caution'],caut);op(E['h-pill-warning'],warn);

    /* 심도 */
    const my=dy(depth),blockY=(my-517.7)*.6;
    setN('depth',String(Math.round(depth)));
    at(E['depth-mark'],'cy',my.toFixed(1));
    at(E['depth-run'],'d',asc>.01?`M262 ${my.toFixed(1)}V${dy(128).toFixed(1)}`:`M262 391V${my.toFixed(1)}`);
    op(E['depth-run'],Math.max(1-clamp((s-1.75)/.2),asc)*.9);
    op(E['depth-target'],boot(.3)*(1-clamp((s-1.8)/.15)));
    at(E['depth-block'],'transform',`translate(0 ${blockY.toFixed(1)})`);
    set(E['depth-arrow'],k===1?'↓':k===5?'↑':'');
    set(E['depth-sub'],k===1?`목표 150 m까지 ${Math.max(0,150-Math.round(depth))} m`:k===2?'목표 심도 도착 · 심도 유지 ON':k===3?'수동 조종 · 심도 유지 OFF':k===4?'수면까지 약 6분':`상승 0.35 m/s · ${128-Math.round(depth)} m 올라옴`);
    set(E['depth-sub2'],k===1?'하강 0.6 m/s · 도착 시 심도 유지':'');
    op(E['depth-sub'],T);op(E['depth-sub2'],T);op(E['h-depth'],boot(.2));

    /* 가운데: 남은 시간 → 경고 카드 → 수면까지 */
    const sf=kf(K.surf,s);
    set(E['center-label'],s<4.9?'남은 잠항 시간':'수면까지');
    set(E['center-num'],s<4.9?hm(time):Math.floor(sf/60)+':'+String(Math.floor(sf%60)).padStart(2,'0'));
    set(E['center-warn'],hm(time));
    set(E['center-sub'],s<4.9?`산소 ${Math.round(kf(K.o2,s))}% · 배터리 ${Math.round(kf(K.bat,s))}% · CO₂ ${kf(K.co2,s).toFixed(1)}%`:'남은 잠항 0:16 · 취소하려면 상승 버튼을 다시 2초');
    op(E['center-label'],s>4.7?dip(s,[4.9]):1);
    op(E['center-num'],1-numHide);op(E['center-warn'],warn);
    op(E['center-sub'],1-numHide);op(E['warn-card'],warn);op(E['warn-copy'],warn);
    at(E['center-label'],'y',(482-18*warn).toFixed(1));
    at(E['warn-copy'],'transform',`translate(0 ${((1-warn)*14).toFixed(1)})`);
    op(E['h-chevrons'],warn);op(E['h-center'],boot(.1));

    /* 보조 계기 */
    const hd=Math.round((kf(K.heading,s)+360)%360),pt=Math.round(kf(K.pitch,s));
    setN('heading',String(hd).padStart(3,'0')+'°');setN('pitch',(pt>0?'+':pt<0?'−':'')+Math.abs(pt)+'°');
    const ahead=Math.round(kf(K.ahead,s)),sonar=k===1?158-Math.round(depth):k===4?40:k===5?Math.round(depth):ahead;   // 하강 64m → 해저까지 94m
    setN('sonar',sonar+' m');
    set(E['heading-note'],TXT.heading[k-1]);set(E['pitch-note'],TXT.pitch[k-1]);set(E['sonar-label'],TXT.sonarLabel[k-1]);set(E['sonar-note'],TXT.sonarNote[k-1]);
    op(E['heading-note'],T);op(E['pitch-note'],T);op(E['sonar'],k===2&&s>2.6||k===3&&s<3.2?1:T);
    op(E['sonar-card'],caut);st(E['sonar'],'fill',caut>.5?'var(--amber)':'');
    op(E['h-inst'],boot(.35)*(1-.55*warn));

    /* 조종기 화면 */
    const win={descent:[.8,1,1.74,1.84],explore:[1.84,1.94,2.8,2.88],caution:[2.88,2.98,3.8,3.87],warning:[3.87,3.97,4.84,4.9],ascent:[4.9,5.02,9,10]};
    minis.forEach(g=>op(g,smooth(band(s,...win[g.dataset.mini]))));
    at(E['mini-descent-bar'],'width',(154*clamp(depth/150)).toFixed(1));
    set(minis[0].lastElementChild,`목표까지 ${Math.max(0,150-Math.round(depth))} m`);
    at(E['mini-ascent-bar'],'width',(154*clamp((128-depth)/128)).toFixed(1));
    set(minis[4].lastElementChild,`수면까지 약 ${Math.ceil(sf/60)}분`);setN('miniDepth',String(Math.round(depth)));
    const ht=clamp((s-4.2)/.45);at(E['hold-bar'],'width',(150*ht).toFixed(1));
    if(hold&&hold.__h!==ht.toFixed(3)){hold.__h=ht.toFixed(3);hold.style.setProperty('--hold',hold.__h);set(hold.querySelector('b'),ht>=1?'상승 시작':(ht*2).toFixed(1)+'초')}

    /* 바다 · 조종석 · HUD를 한 움직임으로: 바다가 움직이면 조종석과 HUD가 조금 늦게 따라 쏠림 */
    const w=kf(K.world,s),q=now*.001,sw=reduce?0:1;
    const ox=w[1]+sw*Math.sin(q*.53)*4,oy=w[2]+sw*Math.sin(q*.71+1)*3.5,rot=w[3]+sw*Math.sin(q*.37)*.14;
    render.lx=lerp(render.lx??ox,ox,.06);render.ly=lerp(render.ly??oy,oy,.06);
    const cx=sw*clamp((ox-render.lx)*-.22,-7,7),cy=sw*clamp((oy-render.ly)*-.22,-7,7);
    ocean.style.transform=`translate(${(ox/16).toFixed(3)}%,${(oy/9).toFixed(3)}%) rotate(${rot.toFixed(3)}deg) scale(${w[0].toFixed(4)})`;
    // 밝기: 영상에는 고정 brightness(1.28)를 걸어 두고, 위의 어두운 덮개 opacity로 w[4] 만큼 낮춤 (채도 변화는 생략)
    op(dim,1-clamp(w[4]/1.28));
    const ct=`translate(${(cx/16).toFixed(3)}%,${(cy/9).toFixed(3)}%)`;
    st(cockpit,'transform',ct);st(shade,'transform',ct);
    op(shade,1-lerp(.8,1,clamp((w[4]-.58)/.5)));                     // 조종석 밝기 .8~1 → 검은 사본의 opacity
    hud.style.transform=`translate(${(cx*1.5/16).toFixed(3)}%,${(cy*1.5/9).toFixed(3)}%)`;
    op(tint,.16*band(s,1.5,2.1,4.9,5.2));

    /* 암초 윤곽은 바다에 붙어 있고, 거리 표는 그 지점을 따라다님 (보일 때만 계산) */
    const draw=smooth(clamp((s-2.74)/.36)),rf=smooth(band(s,2.74,2.8,3.66,3.9));
    if(rf>0)reefPaths.forEach(p=>st(p,'strokeDashoffset',(1-draw).toFixed(3)));op(reef,rf);
    const tagOp=caut*clamp((draw-.2)/.4);
    if(tagOp>0){const a=rot*Math.PI/180,px=(984-800)*w[0],py=(350-380)*w[0];
      at(E['h-tag'],'transform',`translate(${(800+ox-cx*1.5+px*Math.cos(a)-py*Math.sin(a)).toFixed(1)} ${(380+oy-cy*1.5+px*Math.sin(a)+py*Math.cos(a)).toFixed(1)})`)}
    op(E['h-tag'],tagOp);
    setN('tagDist',String(ahead));setN('pillDist',String(ahead));setN('miniDist',String(ahead));

    alertEl.classList.toggle('is-caution',s<3.84);
    st(alertEl,'opacity',(s<3.84?caut*.8:warn*(reduce?.85:.72+.22*Math.sin(now*.0045))).toFixed(3));

    /* 설명 · 진행 표시 */
    const i=clamp(Math.floor(s+.12),0,N-1);
    const t=s+.12-i,cap=(t<.8||i===N-1)?i:-1;
    if(cap!==render.cap){caps.forEach((c,j)=>c.classList.toggle('is-on',j===cap));render.cap=cap}
    if(i!==render.i){rail.forEach((r,j)=>{r.classList.toggle('is-on',j===i);r.classList.toggle('is-done',j<i)});stage.dataset.state=states[i];render.i=i;render.onState?.(states[i])}
    if(hint)hint.classList.toggle('is-gone',s>.15);
  };

  /* ── 스크롤을 부드럽게 따라감 ── */
  const target=()=>{const total=track.offsetHeight-innerHeight;return Math.min((total>0?clamp(-track.getBoundingClientRect().top/total):0)*N,N-1e-4)};
  // 가로로 긴 화면에서는 위쪽이 잘리므로 Halo · 상태 줄 · 알림만 상단바 아래로 내려 줌
  const tops=[E['h-halo'],E['h-status'],E['h-pill-caution'],E['h-pill-warning']],bar=document.querySelector('.topbar'),fit=$('.ds-fit');
  const fitTop=()=>{const k=fit.offsetWidth/1600||1,hidden=(fit.offsetHeight-stage.offsetHeight)/k,d=innerWidth>760?clamp(hidden+((bar?.offsetHeight||0)+22)/k-167,0,42):0;tops.forEach(g=>g.setAttribute('transform',`translate(0 ${d.toFixed(1)})`))};
  fitTop();addEventListener('resize',fitTop);addEventListener('load',fitTop);
  let s=target(),run=false,last=0;
  const tick=now=>{
    if(!run)return;
    const dt=Math.min(.05,(now-last)/1000||.016);last=now;
    const g=target();s=reduce||Math.abs(g-s)>1.5?g:s+(g-s)*(1-Math.exp(-dt*9));
    render(s,now);render.seam?.();requestAnimationFrame(tick);
  };
  render(s,0);
  addEventListener('resize',()=>{if(!run)render(s=target(),0)});

  /* ── 바다 영상: 장면마다 다른 곳을 지나가는 영상 4개를 크로스페이드 ──
     시야·주의·경고 = 암초 앞(reef) / 하강 = descent / 탐사 = explore / 상승 = ascent.
     가까워지면 필요한 순서대로 통째로 받아 두고(구간 요청 미지원 서버에서도 매끄럽게 반복), 보이는 영상만 재생 */
  // 이동하는 영상을 그냥 loop 하면 끝→처음이 툭 끊기므로, 같은 영상 두 겹(a·b)을 두고 끝나기 1초 전에 다음 바퀴를 겹쳐 띄움
  const clips={};
  $$('.ds-clip').forEach(a=>{a.loop=false;const b=a.cloneNode();b.removeAttribute('poster');a.after(b);clips[a.dataset.clip]={a,b,front:a}});
  const CLIP={cockpit:'reef',descent:'descent',explore:'explore',caution:'reef',warning:'reef',ascent:'ascent'};
  const SEAM=1.0;
  let cur=null;
  const all=()=>Object.values(clips).flatMap(c=>[c.a,c.b]);
  const playCur=()=>{const c=clips[cur];if(run&&c&&c.front.src)c.front.play().catch(()=>{})};
  const show=(v,on)=>v.classList.toggle('is-on',on);
  const setClip=st=>{
    const name=CLIP[st]||'reef';if(name===cur)return;
    const prev=clips[cur];cur=name;const c=clips[name];
    if(c.front.src&&c.front.paused&&name!=='reef')c.front.currentTime=0;   // 이동하는 장면은 처음부터
    show(c.front,true);playCur();
    if(prev)[prev.a,prev.b].forEach(v=>{show(v,false);setTimeout(()=>{if(!v.classList.contains('is-on'))v.pause()},1000)});
  };
  // 매 프레임: 보이는 영상이 끝에 가까우면 뒤쪽 겹을 처음부터 재생하며 크로스페이드
  const seam=()=>{
    const c=clips[cur];if(!c||!run)return;const f=c.front,d=f.duration;
    if(!d||f.currentTime<d-SEAM)return;
    const n=f===c.a?c.b:c.a;if(!n.src)n.src=f.src;
    n.currentTime=0;n.play().catch(()=>{});show(n,true);show(f,false);c.front=n;
    setTimeout(()=>{if(c.front!==f)f.pause()},(SEAM+.2)*1000);
  };
  let loading=false;
  const loadVideos=async()=>{
    if(loading||reduce)return;loading=true;
    for(const name of['reef','descent','explore','ascent']){const c=clips[name];let url;
      try{const r=await fetch(c.a.dataset.src);if(!r.ok)throw 0;url=URL.createObjectURL(await r.blob())}catch{url=c.a.dataset.src}
      c.a.src=url;c.b.src=url;
      if(name===cur)playCur();
    }
  };
  setClip(stage.dataset.state);render.onState=setClip;render.seam=seam;
  new IntersectionObserver(([e])=>{if(e.isIntersecting)loadVideos()},{rootMargin:'150% 0px'}).observe(track);
  new IntersectionObserver(([e])=>{
    const on=e.isIntersecting;
    if(on&&!run){run=true;last=performance.now();size();requestAnimationFrame(tick);requestAnimationFrame(drawSnow);playCur()}
    else if(!on&&run){run=false;all().forEach(v=>v.pause());render(s=target(),0)}
  }).observe(stage);

  /* ── 물속 부유물: 바다 레이어와 같은 방향으로 흐름 ── */
  const cv=$('.ds-snow'),ctx=cv.getContext('2d');let W=0,H=0,fx=0,fy=0;
  const flow={cockpit:[0,-.0005],descent:[0,-.0042],explore:[.0002,-.0004],caution:[.0032,-.0003],warning:[0,-.0002],ascent:[0,.0036]};
  const P=Array.from({length:150},()=>({x:Math.random(),y:Math.random(),z:Math.random()}));
  // 부유물은 흐린 점이라 1배 해상도로 충분(2배면 그릴 픽셀이 4배)
  const size=()=>{const d=1;W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0)};
  const drawSnow=now=>{
    if(!run||reduce)return;
    const[tx,ty]=flow[stage.dataset.state]||[0,0];fx+=(tx-fx)*.04;fy+=(ty-fy)*.04;
    ctx.clearRect(0,0,W,H);ctx.fillStyle='#d7f1fa';
    for(const p of P){
      const k=.35+p.z;
      p.x=(p.x+fx*k+Math.sin(now*.0006+p.y*9)*.00025+1)%1;p.y=(p.y+fy*k+1)%1;
      ctx.globalAlpha=.08+p.z*.3;ctx.beginPath();ctx.arc(p.x*W,p.y*H,.5+p.z*1.7,0,6.283);ctx.fill();
    }
    requestAnimationFrame(drawSnow);
  };
  addEventListener('resize',size);
})();
