// Верхний ряд. Книги стоят внахлёст, поэтому сквозь соседей ничего не проходит: соседи расступаются, книга выходит вверх,
// а порядок слоёв меняется, только когда она уже ни с кем не пересекается. Ставим обратно в том же порядке
function toss(S){let B=$$('button',S).map(e=>({e,x:0,y:0,a:0,s:1,vx:0,vy:0,va:0,vs:0})),on=0,h=null,F=null,keep=false,t0=0,wt=[];if(!B.length)return;
 const by=e=>B.find(b=>b.e===e),U=()=>(B[0].e.offsetHeight||206)/(parseFloat(B[0].e.style.getPropertyValue('--h'))||206),FALL=[0,1,.42,.16,.05];
 // на сколько отойти соседу, чтобы между ним и книгой был просвет
 const gap=(i,j)=>{const f=B[i].e,n=B[j].e,o=j>i?f.offsetLeft+f.offsetWidth-n.offsetLeft:n.offsetLeft+n.offsetWidth-f.offsetLeft;return Math.max(0,o)+20*U()};
 const aim=()=>{const i=F?B.indexOf(F):-1;B.forEach((b,j)=>{b.gx=b.gy=b.ga=0;b.gs=1;if(i<0)return;if(j===i){b.gy=h===b?0:-24*U();b.ga=-(parseFloat(b.e.style.getPropertyValue('--r'))||0)*.8;b.gs=1.05}else{const d=Math.abs(j-i);b.gx=Math.sign(j-i)*gap(i,i+Math.sign(j-i))*(FALL[d]||0)}})};
 const open=()=>{if(!F)return false;const i=B.indexOf(F);return[i-1,i+1].every(j=>!B[j]||Math.abs(B[j].x-B[j].gx)<9*U())};
 const wake=()=>{if(!on){on=1;t0=performance.now();requestAnimationFrame(step)}},focus=b=>{if(F===b)return;F=b;aim();wake()};
 const paint=()=>B.forEach(b=>{b.e.style.translate=`${b.x.toFixed(2)}px ${b.y.toFixed(2)}px`;b.e.style.rotate=b.a.toFixed(2)+'deg';b.e.style.scale=b.s.toFixed(4)});
 const swap=()=>{const i=B.indexOf(h),n=h.x>0?B[i+1]:B[i-1];if(!n||!h.up||Math.abs(h.x)<Math.abs(n.e.offsetLeft-h.e.offsetLeft)*.55)return;const L=B.map(b=>b.e.offsetLeft);if(h.x>0)S.insertBefore(n.e,h.e);else h.e.after(n.e);const j=B.indexOf(n);B.forEach((b,q)=>{const d=L[q]-b.e.offsetLeft;b.x+=d;if(b===h)h.o+=d});[B[i],B[j]]=[B[j],B[i]];aim();navigator.vibrate?.(5)};
 const lift=(b,v)=>{b.up=v;b.e.classList.toggle('hold',v)};
 const step=t=>{const dt=Math.min(.032,(t-t0)/1000);t0=t;let live=!!h;for(let q=0;q<2;q++){const d=dt/2;for(const b of B){if(b===h){const tx=b.tx+b.o,nx=b.x+(tx-b.x)*Math.min(1,d*26),ny=b.y+(b.ty-b.y)*Math.min(1,d*26);if(d){b.vx=b.vx*.7+(nx-b.x)/d*.3;b.vy=b.vy*.7+(ny-b.y)/d*.3}b.x=nx;b.y=ny;b.va+=(Math.max(-14,Math.min(14,b.vx*.018))+b.ga-b.a)*90*d-b.va*11*d}
   else{b.vx+=(-150*(b.x-b.gx)-18*b.vx)*d;b.vy+=(-150*(b.y-b.gy)-18*b.vy)*d;b.va+=(-130*(b.a-b.ga)-12*b.va+(b===F?0:b.vx*.12))*d;b.x+=b.vx*d;b.y+=b.vy*d}b.vs+=(-150*(b.s-b.gs)-20*b.vs)*d;b.s+=b.vs*d;b.a+=b.va*d}}
  const ok=open();
  if(h){if(!h.up&&ok)lift(h,true);swap()}
  // книгу отпустили: слой возвращаем, когда она над своим местом и соседи ещё раздвинуты
  else for(const b of B)if(b.up&&b===F&&ok&&Math.hypot(b.x-b.gx,b.y-b.gy)<10){lift(b,false);if(!keep){F=b.hov?b:null;aim()}}
  if(ok&&F&&Math.abs(F.y-F.gy)<4)wt.splice(0).forEach(r=>r());
  for(const b of B)if(Math.abs(b.x-b.gx)+Math.abs(b.y-b.gy)+Math.abs(b.a-b.ga)+Math.abs(b.s-b.gs)*40+(Math.abs(b.vx)+Math.abs(b.vy)+Math.abs(b.va))*.05>.12)live=true;paint();
  if(live)requestAnimationFrame(step);else{on=0;B.forEach(b=>{Object.assign(b,{x:b.gx,y:b.gy,a:b.ga,s:b.gs,vx:0,vy:0,va:0,vs:0})});paint();wt.splice(0).forEach(r=>r())}};
 aim();
 // карточка просит книгу: pull — раздвинуть и держать место, done — сомкнуть
 S.pull=e=>{const b=by(e);if(!b||still)return Promise.resolve();keep=true;focus(b);wake();return Promise.race([new Promise(r=>wt.push(r)),wait(700)])};S.done=()=>{keep=false;if(!h){F=null;aim();wake()}};
 if(still)return;
 // наведение считаем по местам книг, а не по самим книгам: они сдвигаются, и курсор не должен их гонять
 const at=e=>{const r=S.getBoundingClientRect(),x=e.clientX-r.left+S.scrollLeft,y=e.clientY-r.top,has=b=>{const o=b.e;return x>o.offsetLeft&&x<o.offsetLeft+o.offsetWidth&&y>o.offsetTop-36*U()&&y<o.offsetTop+o.offsetHeight+8};return F&&has(F)?F:B.filter(has).at(-1)||null};
 const hov=b=>{if(keep||h||B.some(q=>q.up))return;B.forEach(q=>q.hov=q===b);S.classList.toggle('ho',!!b);focus(b)};
 S.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')hov(at(e))});S.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hov(null)});
 // нажали в просвет или мимо приподнятой книги: открываем ту, что под курсором по месту
 S.addEventListener('click',e=>{if(!e.target.closest('button')&&F)F.e.click()});
 B.forEach(b=>{let moved=0;b.e.addEventListener('dragstart',e=>e.preventDefault());b.e.addEventListener('contextmenu',e=>{if(moved||h)e.preventDefault()});
  b.e.addEventListener('pointerdown',e=>{if(e.button)return;const touch=e.pointerType==='touch',id=e.pointerId,ox=b.x,oy=b.y;let T=0;moved=0;
   const take=()=>{moved=1;b.o=0;b.tx=ox;b.ty=oy;h=b;F=null;focus(b);S.classList.add('go');tip.classList.remove('on');if(touch){b.ty=oy-14;navigator.vibrate?.(8)}try{b.e.setPointerCapture(id)}catch{}wake()};
   const mv=v=>{if(v.pointerId!==id)return;const x=v.clientX-e.clientX,y=v.clientY-e.clientY;if(!moved){if(Math.hypot(x,y)<6)return;if(touch)return end();take()}b.tx=ox+x;b.ty=oy+y-(touch?14:0);wake()},end=()=>{clearTimeout(T);removeEventListener('pointermove',mv);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);if(h===b){h=null;b.hov=false;aim();if(!b.up){F=null;aim()}b.vx=Math.max(-900,Math.min(900,b.vx));b.vy=Math.max(-900,Math.min(900,b.vy));wake()}};
   if(touch)T=setTimeout(take,280);addEventListener('pointermove',mv);addEventListener('pointerup',end);addEventListener('pointercancel',end)});
  b.e.addEventListener('click',e=>{if(moved){moved=0;e.stopImmediatePropagation();e.preventDefault()}},true)});
 S.addEventListener('touchmove',e=>{if(h)e.preventDefault()},{passive:false});
 let sl=S.scrollLeft,ts=0;S.addEventListener('scroll',()=>{if(h)return;const n=performance.now(),v=(S.scrollLeft-sl)/Math.max(8,n-ts);sl=S.scrollLeft;ts=n;B.forEach((b,i)=>b.va-=Math.max(-3,Math.min(3,v))*(9+i%3*4));wake()},{passive:true})}
