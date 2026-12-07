// 상단 내비: 맨 위에서는 투명, 스크롤하면 유리 배경 / 현재 구간 표시
const topbar=document.querySelector('.topbar');
const navLinks=[...document.querySelectorAll('.topbar nav a')];
const navTargets=navLinks.map(a=>document.querySelector(a.getAttribute('href')));
const syncNav=()=>{topbar.classList.toggle('is-top',scrollY<24);const y=scrollY+innerHeight*.35;let cur=-1;navTargets.forEach((el,i)=>{if(el&&el.getBoundingClientRect().top+scrollY<=y)cur=i});navLinks.forEach((a,i)=>a.classList.toggle('is-current',i===cur))};
addEventListener('scroll',syncNav,{passive:true});syncNav();
// 스크롤 잔여 게이지: 맨 위 100% → 맨 아래 0%, 색은 민트 → 앰버 → 코랄
const gauge=document.querySelector('.gauge');
if(gauge){
  const num=gauge.querySelector('.gauge-num');
  const stops=[[1,[124,242,210]],[.6,[124,242,210]],[.3,[255,192,98]],[.1,[255,132,102]],[0,[255,132,102]]];
  const colorAt=r=>{for(let i=0;i<stops.length-1;i++){const[a,ca]=stops[i],[b,cb]=stops[i+1];if(r<=a&&r>=b){const t=a===b?0:(a-r)/(a-b);return ca.map((v,k)=>Math.round(v+(cb[k]-v)*t))}}return stops[stops.length-1][1]};
  let queued=false;
  const update=()=>{queued=false;const max=document.documentElement.scrollHeight-innerHeight;const r=max>0?1-Math.min(1,Math.max(0,scrollY/max)):1;const pct=Math.round(r*100);gauge.style.setProperty('--p',r.toFixed(4));gauge.style.setProperty('--c',`rgb(${colorAt(r).join(',')})`);num.textContent=pct+'%';gauge.setAttribute('aria-valuenow',pct);gauge.classList.toggle('low',r<.12)};
  addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update)}},{passive:true});
  addEventListener('resize',update);addEventListener('load',update);update();
}
const dialog=document.querySelector('#image-viewer');
document.querySelectorAll('[data-image]').forEach(button=>button.addEventListener('click',()=>{const img=dialog.querySelector('img');img.src=button.dataset.image;img.classList.toggle("portrait",button.dataset.image.includes("mobile_"));img.alt=button.dataset.caption;dialog.querySelector('p').textContent=button.dataset.caption;dialog.showModal();document.body.style.overflow='hidden'}));
dialog.querySelector('.close-viewer').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});dialog.addEventListener('close',()=>document.body.style.overflow='');
document.querySelector("#icon-samples").innerHTML="<span><svg aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m3 10 9-7 9 7v10H15v-7H9v7H3z\"/></g></svg>오늘</span><span><svg aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 5h12M9 12h12M9 19h12M3 4v2M3 11v2M3 18v2\"/></g></svg>타임라인</span><span><svg aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"1.5\"/><path d=\"M8 3v18M11 8h6M11 12h6M11 16h4\"/></g></svg>기록</span><span><svg aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 7h5l2-3h4l2 3h5v13H3z\"/><circle cx=\"12\" cy=\"13\" r=\"3.5\"/></g></svg>관찰</span><span><svg aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 15V3m-4 4 4-4 4 4M5 12v8h14v-8\"/></g></svg>공유</span><span><svg aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12h16m-5-5 5 5-5 5\"/></g></svg>이동</span>";
