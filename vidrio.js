/* Vidrio y movimiento. Un solo motor de muelles para toda la app:
   - toque: lo que pulsas se hincha, se ilumina bajo el dedo y se estira hacia el
   - lente: la pastilla de vidrio de las pestañas y los selectores
   - gota: el dia elegido, que viaja de un dia a otro
   - cantos: el borde de las tarjetas dobla la foto que hay detras
   Todo arranca de donde esta en pantalla, asi que se puede cortar a mitad. */
window.Vidrio=(function(){
var raiz=document.documentElement;
function quieto(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}}
function lim(v,a,b){return Math.max(a,Math.min(b,v));}
function goma(x,d){return x*d*.55/(d+.55*Math.abs(x));}
function el(c,t){var e=document.createElement(t||'span');e.className=c;e.setAttribute('aria-hidden','true');return e;}

/* ---------- Motor ---------- */
function eje(v){return {v:v,to:v,d:0,z:1,r:.36};}
function avanza(q,dt,fin){
  var w=2*Math.PI/q.r,x=q.v-q.to,v=q.d,n=Math.ceil(dt/.004),h=dt/n;
  for(var i=0;i<n;i++){v+=(-w*w*x-2*q.z*w*v)*h;x+=v*h;}
  if(Math.abs(x)<fin&&Math.abs(v)<fin*25){q.v=q.to;q.d=0;return false;}
  q.v=q.to+x;q.d=v;return true;
}
function va(q,to,z,r){q.to=to;q.z=z;q.r=r;if(quieto()){q.v=to;q.d=0;}}
var vivos=new Set(),raf=0,ult=0;
function paso(ts){
  var dt=ult?Math.min(.034,(ts-ult)/1000):1/60;ult=ts;
  vivos.forEach(function(o){if(!o.paso(dt)){vivos.delete(o);}});
  if(moviendo){dibujaCantos();}
  if(vivos.size){raf=requestAnimationFrame(paso);}else{raf=0;ult=0;moviendo=false;dibujaCantos();}
}
function viva(o){vivos.add(o);if(!raf){ult=0;raf=requestAnimationFrame(paso);}}

/* ---------- Mover cualquier elemento: x, y, sx, sy, o ---------- */
var BASE={x:0,y:0,sx:1,sy:1,o:1},FIN={x:.15,y:.15,sx:.0008,sy:.0008,o:.01},piezas=new WeakMap(),moviendo=false;
function Pieza(e){this.e=e;this.q={};}
Pieza.prototype.val=function(k){return this.q[k]?this.q[k].v:BASE[k];};
Pieza.prototype.pinta=function(){
  var s=this.e.style,x=this.val('x'),y=this.val('y'),a=this.val('sx'),b=this.val('sy'),o=this.val('o');
  s.translate=x||y?x.toFixed(2)+'px '+y.toFixed(2)+'px':'';
  s.scale=a!==1||b!==1?a.toFixed(4)+' '+b.toFixed(4):'';
  s.opacity=o!==1?lim(o,0,1).toFixed(3):'';
};
Pieza.prototype.paso=function(dt){
  if(!this.e.isConnected){return false;}
  var sigue=false,k;
  for(k in this.q){if(avanza(this.q[k],dt,FIN[k])){sigue=true;}}
  this.pinta();return sigue;
};
function mueve(e,a,z,r,de){
  var p=piezas.get(e),k;if(!p){p=new Pieza(e);piezas.set(e,p);}
  for(k in a){
    var q=p.q[k]||(p.q[k]=eje(BASE[k]));
    if(de&&de[k]!==undefined){q.v=de[k];q.d=0;}
    va(q,a[k],z||1,r||.36);
  }
  p.pinta();viva(p);
}

/* ---------- Toque: hincha, ilumina y estira ---------- */
var CRISTAL='.nav,.mom-b,.hoy-b,.fab,.xb,.tick,.mom-x',
    BOTON='.btn,.mini,.sw,.fo,.fondos button,.mom-hoja button,.mom-acc button,.linea.nada',
    FILA='.ev,.ag,button.letter,.linea,.since,.hero,.todo',T=null;
function brilla(x,y){
  var t=T;if(!t||t.e.matches('.hero,.sw')){return;}
  if(!t.b){t.b=t.e.querySelector(':scope>.brillo')||t.e.appendChild(el('brillo'));void t.b.offsetWidth;t.b.classList.add('on');}
  t.b.style.setProperty('--gx',x.toFixed(1)+'px');t.b.style.setProperty('--gy',y.toFixed(1)+'px');
}
function aprieta(){
  var t=T;if(!t||t.on){return;}
  t.on=true;brilla(t.x-t.l,t.y-t.t);
  if(t.k==='f'){mueve(t.e,{sx:t.s,sy:t.s},.9,.24);}else{mueve(t.e,{sx:t.s,sy:t.s},.58,.28);}
}
function suelta(t){
  if(t.b){t.b.classList.remove('on');}
  mueve(t.e,{x:0,y:0,sx:1,sy:1},t.k==='c'?.42:(t.k==='b'?.5:.72),t.k==='f'?.34:.44);
}
document.addEventListener('pointerdown',function(ev){
  if(ev.button>0||!ev.isPrimary||!ev.target.closest){return;}
  if(T){clearTimeout(T.w);if(T.on){suelta(T);}T=null;}
  var k='c',e=ev.target.closest(CRISTAL);
  if(!e){k='b';e=ev.target.closest(BOTON);}
  if(!e){k='f';e=ev.target.closest(FILA);}
  if(!e||e.disabled){return;}
  var r=e.getBoundingClientRect(),m=Math.max(r.width,r.height);
  T={e:e,k:k,id:ev.pointerId,x:ev.clientX,y:ev.clientY,l:r.left,t:r.top,W:r.width,H:r.height,s:k==='c'?1+Math.min(.24,10/m):(k==='b'?1+Math.min(.07,10/m):1-Math.min(.03,9/m))};
  /* en las filas espera un instante, por si lo que quieres es bajar la pagina */
  if(k==='f'){T.w=setTimeout(aprieta,70);}else{aprieta();}
},{capture:true,passive:true});
document.addEventListener('pointermove',function(ev){
  var t=T;if(!t||ev.pointerId!==t.id||!t.on){return;}
  var dx=ev.clientX-t.x,dy=ev.clientY-t.y;brilla(ev.clientX-t.l,ev.clientY-t.t);
  if(t.k==='f'){return;}
  var g=t.k==='c'?.34:.1,a=Math.min(.24,Math.abs(dx)/260)*(t.k==='c'?1:.25),b=Math.min(.24,Math.abs(dy)/260)*(t.k==='c'?1:.25);
  mueve(t.e,{x:goma(dx,t.W)*g,y:goma(dy,t.H)*g,sx:t.s+a-b*.5,sy:t.s+b-a*.5},.78,.2);
},{capture:true,passive:true});
function fin(ev){
  var t=T;if(!t||ev.pointerId!==t.id){return;}
  clearTimeout(t.w);
  if(!t.on&&ev.type==='pointerup'){aprieta();T=null;setTimeout(function(){suelta(t);},90);return;}
  T=null;if(t.on){suelta(t);}
}
document.addEventListener('pointerup',fin,{capture:true,passive:true});
document.addEventListener('pointercancel',fin,{capture:true,passive:true});

/* ---------- Lente ---------- */
function pildora(x,y,w,h){
  var r=Math.min(w,h)/2,f=function(n){return n.toFixed(2);};
  return 'M'+f(x+r)+' '+f(y)+'H'+f(x+w-r)+'A'+f(r)+' '+f(r)+' 0 0 1 '+f(x+w)+' '+f(y+r)+'V'+f(y+h-r)+'A'+f(r)+' '+f(r)+' 0 0 1 '+f(x+w-r)+' '+f(y+h)+'H'+f(x+r)+'A'+f(r)+' '+f(r)+' 0 0 1 '+f(x)+' '+f(y+h-r)+'V'+f(y+r)+'A'+f(r)+' '+f(r)+' 0 0 1 '+f(x+r)+' '+f(y)+'Z';
}
/* o: caja, lente, n() casillas, elige(i), y si hay: base y barra (se recortan), tinte y canto (se ven dentro) */
function Lente(o){
  this.o=o;this.x=eje(0);this.s=eje(0);this.i=-1;this.D=null;this.W=0;
  var L=this,c=o.caja;
  c.addEventListener('pointerdown',function(ev){
    if(ev.button>0||!ev.isPrimary){return;}
    L.mide();var x=L.dedo(ev);
    L.D={id:ev.pointerId,x:ev.clientX,mov:false};
    try{c.setPointerCapture(ev.pointerId);}catch(e){}
    va(L.s,1,.62,.3);va(L.x,L.centro(L.casilla(x)),.72,.34);
    if(o.hincha){mueve(c,{sx:1.025,sy:1.025},.7,.3);}
    viva(L);
  });
  c.addEventListener('pointermove',function(ev){
    var d=L.D;if(!d||ev.pointerId!==d.id){return;}
    if(!d.mov&&Math.abs(ev.clientX-d.x)<6){return;}
    d.mov=true;
    var x=L.dedo(ev),a=L.centro(0),b=L.centro(o.n()-1),y=lim(x,a,b),fuera=x-y;
    va(L.x,y+goma(fuera,60)*.16,.86,.15);
    if(o.hincha){mueve(c,{x:goma(fuera,200)*.16},.8,.2);}
    if(o.pasa){o.pasa(L.casilla(x));}
    viva(L);
  });
  function fin(ev){
    var d=L.D;if(!d||ev.pointerId!==d.id){return;}
    L.D=null;va(L.s,0,.62,.42);
    if(o.hincha){mueve(c,{x:0,sx:1,sy:1},.5,.44);}
    var i=ev.type==='pointerup'?L.casilla(L.dedo(ev)):o.sel();
    L.a(i);if(ev.type==='pointerup'){o.elige(i);}
  }
  c.addEventListener('pointerup',fin);c.addEventListener('pointercancel',fin);
}
Lente.prototype={
  mide:function(){var c=this.o.caja,p=this.o.margen;this.W=c.clientWidth;this.H=c.clientHeight;this.w=(this.W-2*p)/this.o.n();this.h=this.H-2*p;},
  dedo:function(ev){return ev.clientX-this.o.caja.getBoundingClientRect().left;},
  centro:function(i){return this.o.margen+(i+.5)*this.w;},
  casilla:function(x){return lim(Math.floor((x-this.o.margen)/this.w),0,this.o.n()-1);},
  /* va a la casilla i; la primera vez aparece alli */
  a:function(i){
    var nueva=this.i<0||!this.W;this.mide();if(!this.W){return;}
    this.i=i;
    if(nueva){this.x.v=this.x.to=this.centro(i);this.x.d=0;this.dibuja();return;}
    va(this.x,this.centro(i),.68,.38);viva(this);
  },
  /* sigue a las paginas mientras se arrastran (f puede ser 1.4) */
  sigue:function(f,toca){
    if(!this.W){this.mide();}
    var x=this.centro(f);this.x.d=lim((x-this.x.v)*60,-2500,2500);this.x.v=this.x.to=x;
    va(this.s,toca?.7:0,.7,.36);viva(this);
  },
  paso:function(dt){
    if(!this.o.caja.isConnected){return false;}
    var a=avanza(this.x,dt,.15),b=avanza(this.s,dt,.002);this.dibuja();
    return a||b;
  },
  dibuja:function(){
    var o=this.o,s=this.s.v,e=Math.min(.26,Math.abs(this.x.d)/5200),
        w=this.w*(1+.16*s)*(1+e),h=this.h*(1+.22*s)*(1-e*.42),x=this.x.v-w/2,y=(this.H-h)/2,f=pildora(x,y,w,h);
    var q=o.lente.style;q.width=w.toFixed(2)+'px';q.height=h.toFixed(2)+'px';q.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
    q.setProperty('--s',lim(s,0,1).toFixed(3));
    var hueco='path(evenodd,"M-60 -60H'+(this.W+60)+'V'+(this.H+60)+'H-60Z'+f+'")';
    if(o.base){o.base.style.clipPath=hueco;}
    if(o.barra){o.barra.style.clipPath=hueco;}
    if(o.tinte){
      o.tinte.style.clipPath='path("'+f+'")';
      var t=o.tinte.firstElementChild.style;t.transformOrigin=this.x.v.toFixed(2)+'px 50%';t.transform='scale('+(1+.09*s).toFixed(4)+')';
    }
    if(o.canto){
      var g=7*lim(s,0,1);o.canto.style.opacity=lim(s*1.4,0,1).toFixed(3);
      if(s>.02){
        o.canto.style.clipPath='path(evenodd,"'+f+pildora(x+g,y+g*.8,w-2*g,h-1.6*g)+'")';
        var k=o.canto.firstElementChild.style;k.transformOrigin=this.x.v.toFixed(2)+'px 50%';k.transform='scale(.8,.74)';
      }
    }
  }
};
/* Selectores de las hojas: Tipo, Tema... Se crean solos al abrir la hoja */
function selectores(c){
  c.querySelectorAll('.seg3,.types').forEach(function(g){
    if(g.lente){return;}
    var b=function(){return Array.prototype.slice.call(g.querySelectorAll('button'));};
    var l=el('gl','i');g.insertBefore(l,g.firstChild);g.classList.add('selector');
    var sel=function(){return Math.max(0,b().findIndex(function(x){return x.getAttribute('aria-pressed')==='true';}));};
    var pinta=function(i){var q=b()[i];l.className='gl '+(q?q.className:'');b().forEach(function(x,j){x.classList.toggle('bajo-gl',j===i);});};
    g.lente=new Lente({caja:g,lente:l,margen:4,n:function(){return b().length;},sel:sel,pasa:pinta,elige:function(i){var q=b()[i];if(q){q.click();}}});
    /* el clic lo da la lente: se anula el del navegador para no repetirlo */
    pinta(sel());g.lente.a(sel());
    new MutationObserver(function(){if(!g.lente.D){pinta(sel());g.lente.a(sel());}}).observe(g,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
  });
}

/* ---------- Gota: el dia elegido ---------- */
var gotas={};
function Gota(){this.e=el('gota','i');this.x=eje(0);this.y=eje(0);this.s=eje(0);this.k=null;this.tira=false;}
Gota.prototype.paso=function(dt){
  if(!this.e.isConnected){return false;}
  var a=avanza(this.x,dt,.15),b=avanza(this.y,dt,.15),c=avanza(this.s,dt,.004);this.dibuja();return a||b||c;
};
Gota.prototype.dibuja=function(){
  var v=Math.hypot(this.x.d,this.y.d),e=Math.min(.42,v/2400),g=v>1?Math.atan2(this.y.d,this.x.d):0,s=Math.max(0,this.s.v);
  this.e.style.transform='translate3d('+(this.x.v-16).toFixed(2)+'px,'+(this.y.v-16).toFixed(2)+'px,0) rotate('+g.toFixed(3)+'rad) scale('+(s*(1+e)).toFixed(4)+','+(s*(1-e*.45)).toFixed(4)+')';
};
/* caja: contenedor; clave: si cambia (otro mes) la gota no viaja, nace en su sitio */
function gota(id,caja,clave){
  var g=gotas[id]||(gotas[id]=new Gota());
  if(g.e.parentNode!==caja){caja.insertBefore(g.e,caja.firstChild);}
  if(g.tira){return g;}
  var n=caja.querySelector('.day[aria-pressed="true"]:not([tabindex="-1"]) .n');
  if(!n){va(g.s,0,1,.24);g.k=null;viva(g);return g;}
  var a=caja.getBoundingClientRect(),d=n.parentNode.getBoundingClientRect();
  if(!d.width){return g;}
  var x=d.left-a.left+d.width/2,y=n.offsetTop+16+(d.top-a.top);
  g.e.classList.toggle('hoy',n.parentNode.classList.contains('today'));
  if(g.k!==clave||g.s.v<.05){g.x.v=x;g.y.v=y;g.x.d=g.y.d=0;if(g.k!==clave){g.s.v=.4;}}
  g.k=clave;
  va(g.x,x,.7,.38);va(g.y,y,.7,.38);va(g.s,1,.58,.34);g.dibuja();viva(g);return g;
}
/* Recorrer la semana con el dedo */
function recorre(caja,o){
  var D=null,no=false;
  caja.addEventListener('pointerdown',function(ev){if(ev.button>0||!ev.isPrimary){return;}no=false;D={id:ev.pointerId,x:ev.clientX,y:ev.clientY,on:false,i:-1};});
  caja.addEventListener('pointermove',function(ev){
    if(!D||ev.pointerId!==D.id){return;}
    var g=gotas.semana,r=caja.getBoundingClientRect(),w=r.width/7,x=ev.clientX-r.left;
    if(!D.on){
      if(Math.abs(ev.clientX-D.x)<8||Math.abs(ev.clientX-D.x)<Math.abs(ev.clientY-D.y)){return;}
      D.on=no=true;g.tira=true;try{caja.setPointerCapture(D.id);}catch(e){}
      va(g.s,1.36,.6,.3);
    }
    va(g.x,lim(x,w/2,r.width-w/2),.86,.15);viva(g);
    var i=lim(Math.floor(x/w),0,6);if(i!==D.i){D.i=i;o.pasa(i);}
  });
  function fin(ev){
    if(!D||ev.pointerId!==D.id){return;}
    var d=D;D=null;if(!d.on){return;}
    gotas.semana.tira=false;o.fin();
  }
  caja.addEventListener('pointerup',fin);caja.addEventListener('pointercancel',fin);
  caja.addEventListener('click',function(ev){if(no){no=false;ev.stopPropagation();ev.preventDefault();}},true);
}

/* ---------- Listas: cada fila viaja a su nuevo sitio ---------- */
function clave(f){var d=f.dataset.id||(f.querySelector('[data-id]')||{dataset:{}}).dataset.id;return d||f.textContent;}
function mide(caja,sel){
  var m=null;
  caja.querySelectorAll(sel).forEach(function(f){var r=f.getBoundingClientRect();if(r.height){m=m||{};m[clave(f)]=r.top;}});
  return m;
}
function recoloca(caja,sel,antes){
  if(!antes||quieto()){return;}
  caja.querySelectorAll(sel).forEach(function(f){
    var k=clave(f),r=f.getBoundingClientRect();if(!r.height){return;}
    if(antes[k]===undefined){mueve(f,{sx:1,sy:1,o:1},.68,.4,{sx:.86,sy:.86,o:0});return;}
    var d=antes[k]-r.top;if(Math.abs(d)>1){mueve(f,{y:0},.76,.42,{y:d});}
  });
}
/* Lo que entra llega escalonado, desde el lado por el que has venido */
function entra(hijos,de,z){
  if(quieto()){return;}
  var n=0;
  Array.prototype.forEach.call(hijos,function(h){
    if(n>9||h.hidden||!h.getBoundingClientRect().height||h.getBoundingClientRect().top>innerHeight){return;}
    mueve(h,{x:0,y:0,o:1},z||.8,.38+n*.035,{x:(de.x||0)*(1+n*.45),y:(de.y||0)*(1+n*.45),o:0});n++;
  });
  moviendo=true;
}

/* ---------- Cantos: el borde grueso del vidrio, que dobla la foto ---------- */
var url='',cantos=[];
function foto(u){url=u;cantos.forEach(function(c){c.i.src=u;});ponCantos();}
function ponCantos(){
  if(!url||raiz.dataset.glass!=='on'){return;}
  document.querySelectorAll('.caja,.cal,.daily,#p-lista>.list,.letters').forEach(function(p){
    if(p.querySelector(':scope>.canto')){return;}
    var c=el('canto'),i=document.createElement('img');i.alt='';i.src=url;c.appendChild(i);p.insertBefore(c,p.firstChild);
  });
  cantos=Array.prototype.map.call(document.querySelectorAll('.canto'),function(c){return {c:c,i:c.firstChild};});
  dibujaCantos();
}
function dibujaCantos(){
  if(raiz.classList.contains('ligero')){return;}
  var K=1.16,k,r,c,H=innerHeight,m=[];
  for(k=0;k<cantos.length;k++){c=cantos[k];r=c.c.getBoundingClientRect();m.push(r.height&&r.bottom>0&&r.top<H?r:null);}
  for(k=0;k<cantos.length;k++){
    r=m[k];if(!r){continue;}
    /* la foto, vista desde el centro de la tarjeta y algo ampliada */
    cantos[k].i.style.transform='translate3d('+(r.width/2-K*(r.left+r.width/2)).toFixed(1)+'px,'+(r.height/2-K*(r.top+r.height/2)).toFixed(1)+'px,0) scale('+K+')';
  }
}
var pend=0;
function pronto(){if(!pend){pend=requestAnimationFrame(function(){pend=0;dibujaCantos();});}}
addEventListener('scroll',pronto,{passive:true});
addEventListener('resize',function(){for(var k in gotas){gotas[k].k=null;}pronto();});
if(window.ResizeObserver){var ro=new ResizeObserver(pronto);addEventListener('load',function(){['p-cal','p-lista','p-cartas'].forEach(function(i){var e=document.getElementById(i);if(e){ro.observe(e);}});});}

/* ---------- Si este movil no llega, se quitan solos los bordes gruesos ---------- */
function ritmo(n,cb){
  var t=[],l=0;
  requestAnimationFrame(function f(x){if(l){t.push(x-l);}l=x;if(t.length<n){requestAnimationFrame(f);}else{t.sort(function(a,b){return a-b;});cb(t[n>>1]);}});
}
var quietoMs=0,malas=0,midiendo=false;
setTimeout(function(){ritmo(15,function(m){quietoMs=Math.min(m,34);});},2500);
addEventListener('scroll',function(){
  if(midiendo||!quietoMs||malas>1){return;}
  midiendo=true;
  ritmo(21,function(m){midiendo=false;malas=m>Math.max(26,quietoMs*1.6)?malas+1:0;if(malas>1){raiz.classList.add('ligero');}});
},{passive:true});

return {mueve:mueve,Lente:Lente,selectores:selectores,gota:gota,recorre:recorre,mide:mide,recoloca:recoloca,entra:entra,foto:foto,ponCantos:ponCantos,pronto:pronto};
})();
