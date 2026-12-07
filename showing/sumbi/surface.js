// 수면 부상 → 휴대폰 확인. 스크롤 위치 s(0~6) 하나로 장면이 이어진다.
// 0 물속 상승 / 1 수면 위 잠수정(Halo가 꺼짐) / 2 휴대폰 · 알림 · 열기 / 3~5 오늘 · 타임라인 · 기록
(()=>{
  const sec=document.querySelector('.phone-seq');if(!sec)return;
  const $=q=>sec.querySelector(q),$$=q=>[...sec.querySelectorAll(q)];
  const track=$('.ps-track'),stage=$('.ps-stage'),bg=$('.ps-bg'),flash=$('.ps-flash'),phone=$('.ps-phone'),screen=$('.ps-screen');
  const lock=$('.ps-lock'),notif=$('.lk-notif'),tap=$('.lk-tap'),hint=$('.lk-hint'),cv=$('.ps-sky'),ctx=cv.getContext('2d');
  const cvb=$('.ps-skyb'),ctxb=cvb&&cvb.getContext('2d');let snapped=false;   // 흐린 배경용 정지 사본
  const st=(e,k,v)=>{const c='__s'+k;if(e[c]!==v){e[c]=v;e.style[k]=v}};
  const apps=$$('.ps-app'),caps=$$('.ds-cap'),rail=$$('.ds-rail li');
  const states=caps.map(c=>c.dataset.state),N=states.length;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t);
  const sub=new Image();sub.decoding='async';sub.src='assets/submersible.png';sub.decode?.().catch(()=>{});   // 처음 그릴 때 디코딩으로 멈추지 않게 미리 풀어 둠

  /* ── 수면 위 장면: 해 질 무렵 하늘, 원근이 있는 물결, 떠 있는 잠수정 ── */
  let W=0,H=0;
  const size=()=>{const d=Math.min(1.5,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=Math.round(W*d);cv.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);
    if(cvb){cvb.width=Math.round(W*.5);cvb.height=Math.round(H*.5)}snapped=false;if(typeof FR!=='undefined')FR.drawn=-1};   // 어차피 흐리게 보이므로 절반 해상도
  const hash=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
  const drawSky=(s,now)=>{
    if(!W)size();
    const T=reduce?0:now*.001,narrow=W<760;
    const hy=H*(narrow?.42:.46)+Math.sin(T*.55)*H*.004;          // 수평선 (카메라도 물 위에서 흔들림)
    const push=1+.1*ease(clamp((s-1)/1.3));                       // 천천히 잠수정 쪽으로 다가감
    const fx=W*(narrow?.5:.6),fy=hy+(H-hy)*.3;
    ctx.save();ctx.translate(fx,fy);ctx.scale(push,push);ctx.translate(-fx,-fy);
    // 하늘
    let g=ctx.createLinearGradient(0,-H*.1,0,hy);
    g.addColorStop(0,'#081a2b');g.addColorStop(.5,'#2c4c64');g.addColorStop(.86,'#b48f7c');g.addColorStop(1,'#f1c9a0');
    ctx.fillStyle=g;ctx.fillRect(-W*.1,-H*.1,W*1.2,hy+H*.1);
    const sx=W*(narrow?.24:.3),sy=hy-H*.03;
    g=ctx.createRadialGradient(sx,sy,0,sx,sy,H*.55);g.addColorStop(0,'#ffe2bd99');g.addColorStop(.25,'#ffcf9f33');g.addColorStop(1,'#ffcf9f00');
    ctx.fillStyle=g;ctx.fillRect(-W*.1,-H*.1,W*1.2,hy+H*.1);
    ctx.save();ctx.beginPath();ctx.rect(-W,-H,W*3,hy+H);ctx.clip();ctx.fillStyle='#fff4e2';ctx.beginPath();ctx.arc(sx,sy+H*.012,H*.02,0,6.283);ctx.fill();ctx.restore();
    // 바다
    g=ctx.createLinearGradient(0,hy,0,H*1.1);g.addColorStop(0,'#5f7a83');g.addColorStop(.18,'#244656');g.addColorStop(1,'#04161f');
    ctx.fillStyle=g;ctx.fillRect(-W*.1,hy,W*1.2,H*1.1-hy);
    // 물결선 + 해가 비치는 반짝임 기둥
    const rows=64;
    for(let r=1;r<=rows;r++){
      const t=r/rows,y=hy+(H*1.08-hy)*Math.pow(t,1.85),amp=(.6+t*9)*H/900,k=.012/(1+t*4);
      ctx.beginPath();
      for(let x=-W*.1;x<=W*1.1;x+=22){const yy=y+Math.sin(x*k+T*(.9+t*.8)+r*1.7)*amp;x<=-W*.1?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}
      ctx.lineWidth=.5+t*1.4;ctx.strokeStyle=`rgba(196,222,232,${(.025+.05*(1-t)).toFixed(3)})`;ctx.stroke();
      const spread=W*.025+t*W*.2;
      for(let n=0;n<5+t*10;n++){
        const ph=hash(r*31+n*7+Math.floor(T*2.2+n*.37)),x=sx+(hash(r*13+n)-.5)*2*spread*(.4+.6*ph);
        const a=(1-Math.abs(x-sx)/spread)*(.25+.6*ph)*(1-t*.55);if(a<=0)continue;
        ctx.fillStyle=`rgba(255,226,190,${a.toFixed(3)})`;ctx.fillRect(x,y+Math.sin(x*k+T+r)*amp-1,6+t*26*ph,1+t*2.2);
      }
    }
    // 잠수정: 물 위는 선명하게, 물 아래는 바닷물에 잠겨 흐리게
    if(sub.complete&&sub.naturalWidth){
      const sw=W*(narrow?.78:.44),sh=sw*sub.naturalHeight/sub.naturalWidth;
      const wy=hy+(H-hy)*(narrow?.3:.34),cx=fx,bob=Math.sin(T*1.05)*H*.006,rot=-.025+Math.sin(T*.8)*.012;
      const ix=-sw/2,iy=-sh*.672;                                 // 이미지의 y 67% 지점이 물높이
      const wave=(ctx2,side)=>{ctx2.beginPath();ctx2.moveTo(-sw,side*sh*2);for(let x=-sw;x<=sw;x+=sw/24)ctx2.lineTo(x,Math.sin(x*.03+T*1.6)*H*.003);ctx2.lineTo(sw,side*sh*2);ctx2.closePath()};
      ctx.save();ctx.translate(cx,wy+bob);
      // 물에 잠긴 부분: 아래로 갈수록 바닷물에 묻혀 사라짐
      ctx.save();wave(ctx,1);ctx.clip();ctx.rotate(rot);ctx.globalAlpha=.3;ctx.drawImage(sub,ix,iy,sw,sh);ctx.restore();
      ctx.save();wave(ctx,1);ctx.clip();g=ctx.createLinearGradient(0,0,0,sh*.33);g.addColorStop(0,'rgba(36,70,86,.15)');g.addColorStop(1,'rgba(14,44,58,1)');ctx.fillStyle=g;ctx.globalCompositeOperation='source-atop';ctx.fillRect(-sw*.6,-2,sw*1.2,sh*.4);ctx.restore();
      ctx.save();wave(ctx,-1);ctx.clip();ctx.rotate(rot);ctx.drawImage(sub,ix,iy,sw,sh);
      // 돔 안의 빛의 링: 수면에 오르면 천천히 꺼짐 (잠항 종료)
      const halo=1-ease(clamp((s-1.2)/.5));
      if(halo>0){ctx.globalCompositeOperation='screen';const hx=ix+sw*.69,hy2=iy+sh*.47,hr=sw*.2;g=ctx.createRadialGradient(hx,hy2,0,hx,hy2,hr);g.addColorStop(0,`rgba(124,242,210,${(.5*halo).toFixed(3)})`);g.addColorStop(1,'rgba(124,242,210,0)');ctx.fillStyle=g;ctx.fillRect(hx-hr,hy2-hr,hr*2,hr*2)}
      ctx.restore();
      // 물높이의 거품
      ctx.strokeStyle='rgba(235,246,250,.5)';ctx.lineWidth=1.4;
      for(let n=0;n<3;n++){ctx.beginPath();for(let x=-sw*.36;x<=sw*.44;x+=sw/40){const yy=Math.sin(x*.05+T*2+n*2)*H*.0025+n*H*.004;x<=-sw*.36?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}ctx.globalAlpha=.6-n*.18;ctx.stroke()}
      ctx.restore();
    }
    ctx.restore();
  };

  /* ── 수면 부상 영상: 프레임 이미지(assets/surface/f000.webp~)를 스크롤 0~FR_END 구간에 맞춰 넘김 ──
     <video>를 스크롤로 직접 감으면 탐색(seek)이 느려 버벅이므로 이미지로 쪼개 둠. 프레임이 없으면 예전 캔버스 장면으로 그림 */
  const FR_END=1.8,FR={n:+sec.dataset.frames||0,img:[],drawn:-1,started:false};
  const frameSrc=i=>`assets/surface/f${String(i).padStart(3,'0')}.webp`;
  const loadFrames=()=>{
    if(FR.started||!FR.n)return;FR.started=true;
    const order=[],seen=new Set();for(const step of[8,4,2,1])for(let i=0;i<FR.n;i+=step)if(!seen.has(i)){seen.add(i);order.push(i)}   // 성기게 먼저, 촘촘하게 나중
    let k=0;const next=()=>{if(k>=order.length)return;const i=order[k++],im=new Image();im.decoding='async';
      im.onload=()=>{FR.img[i]=im;FR.drawn=-1;next()};im.onerror=next;im.src=frameSrc(i)};
    for(let c=0;c<6;c++)next();
  };
  const nearest=i=>{for(let d=0;d<FR.n;d++){if(FR.img[i-d])return i-d;if(FR.img[i+d])return i+d}return -1};
  const drawFrame=s=>{
    // 영상 속 물속 구간은 처음 1.2초뿐이라, 스크롤 0~0.9(상승 캡션)에 천천히 펼치고 0.9~1.8에 나머지(수면 위 잠수정)를 씀
    const u=s<.9?clamp(s/.9)*.12:.12+clamp((s-.9)/(FR_END-.9))*.88;
    const i=nearest(Math.round(u*(FR.n-1)));if(i<0||i===FR.drawn)return;
    if(!W)size();const im=FR.img[i],k=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;
    ctx.drawImage(im,(W-w)/2,(H-h)/2,w,h);FR.drawn=i;
  };

  /* ── 장면 전환 ── */
  const render=(s,now)=>{
    const narrow=innerWidth<=760,vid=!!FR.img[0];
    if(vid){st(bg,'opacity','0');st(flash,'opacity','0')}
    else{
      // (프레임이 없을 때) 물속에서 빛을 향해 상승 → 수면에서 번쩍
      const rise=clamp(s/.85);
      const bgOn=1-clamp((s-.86)/.1);
      st(bg,'opacity',bgOn.toFixed(3));
      if(bgOn>0){
        st(bg,'transform',`translate3d(0,${(rise*4).toFixed(2)}%,0) scale(${(1.14-.1*rise).toFixed(4)})`);
        const d=(1-(.75+.65*rise)/1.4).toFixed(3);if(bg.__dim!==d){bg.__dim=d;bg.style.setProperty('--dim',d)}   // 고정 brightness(1.4) 위에 검은 덮개로 .75~1.4 밝기
      }
      st(flash,'opacity',(Math.max(0,1-Math.abs(s-.88)/.2)*.95).toFixed(3));
    }
    // 1) 수면 위: 잠수정이 떠 있고, 휴대폰을 볼 때는 배경이 흐려짐(초점이 손으로 옮겨옴)
    //    흐림은 매 프레임 blur 값을 바꾸지 않고, 한 번 찍어 둔 흐린 사본을 opacity로 겹침
    const above=vid?1:clamp((s-.84)/.1),dof=ease(clamp((s-1.85)/.55));
    const paint=()=>vid?drawFrame(s):drawSky(s,now);
    st(cv,'opacity',(above*(dof>=1?0:1)).toFixed(3));
    if(above>0&&dof<1)paint();
    if(cvb){
      if(dof>0&&!snapped){if(dof>=1)paint();ctxb.drawImage(cv,0,0,cvb.width,cvb.height);snapped=true}
      else if(dof<=0)snapped=false;
      st(cvb,'opacity',(above*dof).toFixed(3));
    }
    // 2) 손에 든 휴대폰이 아래에서 올라옴 → 알림이 오며 짧게 진동 → 눌러서 앱 열기
    const up=ease(clamp((s-1.9)/.6)),zoom=ease(clamp((s-2.55)/.45));
    const T=reduce?0:now*.001,shake=up*(1-.6*zoom);
    const buzz=reduce?0:Math.sin(Math.PI*clamp((s-2.28)/.16))*Math.sin(T*55)*.9;
    const hx=Math.sin(T*1.3)*.5*shake,hyy=Math.sin(T*1.7+1)*.6*shake,hr=Math.sin(T*1.1)*.35*shake+buzz;
    phone.style.transform=`translate(-50%,-50%) translate(${hx.toFixed(2)}%,${((1-up)*130+hyy).toFixed(2)}%) rotate(${((1-up)*7+hr).toFixed(2)}deg) scale(${(.92+.08*up+(narrow?.03:.06)*zoom).toFixed(4)})`;
    const nIn=ease(clamp((s-2.28)/.18)),tp=clamp((s-2.7)/.14),open=ease(clamp((s-2.8)/.22));
    notif.style.transform=`translateY(${((1-nIn)*-40).toFixed(1)}%) scale(${(1-.03*Math.sin(Math.PI*tp)).toFixed(4)})`;notif.style.opacity=nIn.toFixed(3);
    hint.style.opacity=(nIn*(1-tp)).toFixed(3);
    tap.style.opacity=(Math.sin(Math.PI*tp)*.9).toFixed(3);tap.style.transform=`scale(${(.2+tp*1.8).toFixed(3)})`;
    lock.style.opacity=(1-open).toFixed(3);lock.style.transform=`scale(${(1+.08*open).toFixed(4)})`;lock.style.visibility=open>=1?'hidden':'visible';
    // 3) 오늘 → 타임라인 → 나의 기록: 각 화면을 내려 보다가 옆으로 넘김
    const q=clamp(s-3,0,2.9999),j=Math.floor(q),pos=j+ease(clamp((q-j-.75)/.25));
    const sw=screen.clientWidth,sh=screen.clientHeight;
    apps.forEach((a,k)=>{
      const over=Math.max(0,sw*1800/780-sh),scroll=clamp((s-3-k)/.7)*over*.55,sc=k===0?.94+.06*open:1;
      a.style.transform=`translate3d(${((k-pos)*100).toFixed(2)}%,${(-scroll).toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
    });
    // 설명 · 진행 표시
    const i=Math.min(N-1,Math.floor(s)),t=s-i,cap=(t<.74||i===N-1)?i:-1;
    if(cap!==render.cap){caps.forEach((c,k)=>c.classList.toggle('is-on',k===cap));render.cap=cap}
    if(i!==render.i){rail.forEach((r,k)=>{r.classList.toggle('is-on',k===i);r.classList.toggle('is-done',k<i)});stage.dataset.state=states[i];render.i=i}
  };

  /* ── 스크롤을 부드럽게 따라가고, 화면에 있을 때만 그림 ── */
  const target=()=>{const total=track.offsetHeight-innerHeight;return Math.min((total>0?clamp(-track.getBoundingClientRect().top/total):0)*N,N-1e-4)};
  let s=target(),run=false,last=0;
  const tick=now=>{
    if(!run)return;
    const dt=Math.min(.05,(now-last)/1000||.016);last=now;
    const g=target();s=reduce||Math.abs(g-s)>1.5?g:s+(g-s)*(1-Math.exp(-dt*9));
    render(s,now);requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e])=>{
    if(e.isIntersecting&&!run){run=true;size();last=performance.now();requestAnimationFrame(tick)}
    else if(!e.isIntersecting&&run){run=false;render(s=target(),performance.now())}
  }).observe(stage);
  new IntersectionObserver(([e])=>{if(e.isIntersecting)loadFrames()},{rootMargin:'200% 0px'}).observe(track);
  addEventListener('resize',()=>{size();if(!run)render(s=target(),0)});
  sub.addEventListener('load',()=>{if(!run)render(s,0)});
  render(s,0);
})();
