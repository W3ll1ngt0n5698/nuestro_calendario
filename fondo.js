/* Fondo compartido: una foto a pantalla completa que ven los dos.
   Se guarda la foto entera y el encuadre (zoom y punto central), asi que
   cada movil la coloca bien aunque las pantallas no midan lo mismo. */
(function(){
var LISTOS={atardecer:'fondos/atardecer.jpg',dia:'fondos/dia.jpg'};
var CACHE='nuestro-calendario-fondo',VISTO='nuestro-calendario-fondo-visto',TOPE=880000,ZMAX=4;
var op=null,F=null,doc=null,E=null,turno=0,entradaFoto=null;
var caja=document.getElementById('fondo'),foto=document.getElementById('fondoimg'),raiz=document.documentElement;

function el(t,c,h){var e=document.createElement(t);if(c){e.className=c;}if(h!==undefined){e.innerHTML=h;}return e;}
function lim(v,a,b){return Math.max(a,Math.min(b,v));}
function num(v,d){return typeof v==='number'&&isFinite(v)?v:d;}
function pantalla(){return {w:caja.clientWidth||innerWidth,h:caja.clientHeight||innerHeight};}

/* Tamaño y sitio de la foto para este movil, siempre cubriendo toda la pantalla */
function base(f){var b=pantalla();return Math.max(b.w/f.iw,b.h/f.ih);}
function encaja(f){
  var b=pantalla(),s=base(f)*f.z,w=f.iw*s,h=f.ih*s;
  return {w:w,h:h,l:lim(b.w/2-f.x*w,b.w-w,0),t:lim(b.h/2-f.y*h,b.h-h,0)};
}
function pinta(m){foto.style.width=m.w+'px';foto.style.height=m.h+'px';foto.style.transform='translate3d('+m.l+'px,'+m.t+'px,0)';}

/* Oscurece solo lo necesario para que el texto blanco se lea sobre esta foto */
function alfa(v){return lim((v-96)/(v-16),.24,.74);}
function luz(m){
  var b=pantalla(),W=36,H=Math.round(36*b.h/b.w),k=W/b.w,a1=.45,a2=.45,k1=.6,k2=.5;
  try{
    var c=document.createElement('canvas');c.width=W;c.height=H;
    var g=c.getContext('2d');g.drawImage(foto,m.l*k,m.t*k,m.w*k,m.h*k);
    var d=g.getImageData(0,0,W,H).data,arriba=[],todo=[],i,v,y;
    for(i=0;i<d.length;i+=4){
      v=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];y=Math.floor(i/4/W)/k;
      todo.push(v);if(y<330){arriba.push(v);}
    }
    var p=function(l){l.sort(function(x,y){return x-y;});return l[Math.floor(l.length*.9)]||0;};
    a1=alfa(p(arriba));a2=alfa(p(todo));
    k1=lim(104/p(todo),.36,.92);var o=todo[Math.floor(todo.length*.1)]||0;k2=lim((150-o)/(255-o),.3,.56);
    reflejo(m,k1);
  }catch(e){}
  raiz.style.setProperty('--vid-k',k1.toFixed(3));raiz.style.setProperty('--vid-a',k2.toFixed(3));
  raiz.style.setProperty('--velo-a',a1.toFixed(3));raiz.style.setProperty('--velo-b',a2.toFixed(3));
}
/* Copia pequeña de lo que se ve, para los bordes de vidrio */
var urlRef='',tRef=0;
function reflejo(m,k){
  clearTimeout(tRef);if(E){return;}
  tRef=setTimeout(function(){
    try{
      var b=pantalla(),z=1.5,c=document.createElement('canvas');c.width=Math.round(b.w*z);c.height=Math.round(b.h*z);
      var g=c.getContext('2d');g.drawImage(foto,m.l*z,m.t*z,m.w*z,m.h*z);
      g.fillStyle='rgba(12,6,22,'+lim(1-k*1.3,0,.6).toFixed(3)+')';g.fillRect(0,0,c.width,c.height);
      c.toBlob(function(f){if(!f){return;}var v=urlRef;urlRef=URL.createObjectURL(f);window.Vidrio.foto(urlRef);if(v){setTimeout(function(){URL.revokeObjectURL(v);},4000);}},'image/jpeg',.86);
    }catch(e){}
  },60);
}
function coloca(){if(!F||E){return;}var m=encaja(F);pinta(m);luz(m);}

/* Carga una foto y, cuando esta lista, la enseña */
function carga(src,cb){var i=new Image();i.onload=function(){cb(i);};i.onerror=function(){cb(null);};i.src=src;}
function fuente(o){return o&&/^data:image\/jpeg;base64,/.test(o.data||'')?o.data:(LISTOS[o&&o.preset]||LISTOS.atardecer);}
function ense(f){
  F=f;if(E){return;}
  if(foto.getAttribute('src')!==f.src){
    foto.src=f.src;foto.classList.remove('entra');void foto.offsetWidth;foto.classList.add('entra');
    if(foto.decode){foto.decode().then(coloca,coloca);}
  }
  coloca();
}
function datos(o){
  var antes=doc&&doc.ts;
  doc=o||{preset:'atardecer'};
  if(F&&antes===doc.ts&&F.src===fuente(doc)){mirar();return;}
  var t=++turno,d=doc;
  carga(fuente(d),function(i){
    if(t!==turno||!i){return;}
    ense({src:fuente(d),iw:i.naturalWidth,ih:i.naturalHeight,z:lim(num(d.z,1),1,ZMAX),x:lim(num(d.x,.5),0,1),y:lim(num(d.y,.5),0,1),preset:d.data?null:(d.preset||'atardecer')});
  });
  try{localStorage.setItem(CACHE,JSON.stringify(doc));}catch(e){try{localStorage.removeItem(CACHE);}catch(x){}}
  mirar();
}
/* Aviso corto si lo ha cambiado la otra persona */
function mirar(){
  if(!op||!doc||!doc.ts||!op.me()){return;}
  var v=0;try{v=Number(localStorage.getItem(VISTO))||0;}catch(e){}
  if(doc.ts<=v){return;}
  try{localStorage.setItem(VISTO,String(doc.ts));}catch(e){}
  if(doc.por&&doc.por!==op.me()&&Date.now()-doc.ts<6048e5){op.decir('Fondo nuevo de '+(op.nombre(doc.por)||'tu pareja'));}
}

/* La foto de la galeria se reduce hasta caber en la base gratuita */
function reduce(img){
  var w=img.naturalWidth,h=img.naturalHeight,r=Math.min(1,Math.sqrt(3.2e6/(w*h))),q=.84,d,c=document.createElement('canvas');
  for(var n=0;n<14;n++){
    c.width=Math.max(1,Math.round(w*r));c.height=Math.max(1,Math.round(h*r));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    d=c.toDataURL('image/jpeg',q);
    if(d.length<TOPE){return {src:d,iw:c.width,ih:c.height,z:1,x:.5,y:.5,preset:null};}
    if(q>.62){q-=.08;}else{r*=.85;}
  }
  return null;
}
function elegir(){entradaFoto.click();}

/* ---------- Ajustar: un dedo mueve, dos amplian ---------- */
function ajustar(f){
  if(E){return;}
  op.casa();
  var ov=el('div','aj'),b=pantalla();
  ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Ajustar el fondo');
  ov.innerHTML='<div class="aj-c"><p>Mueve con un dedo y amplía con dos.</p>'+
    '<label class="aj-z"><span>Zoom</span><input type="range" min="1" max="'+ZMAX+'" step="0.01" aria-label="Zoom"></label>'+
    '<div class="aj-b"><button type="button" class="btn soft">Cancelar</button><button type="button" class="btn main">Poner a los dos</button></div></div>';
  document.body.appendChild(ov);raiz.classList.add('ajustando');
  E={f:f,z:f.z,m:null,p:{},n:0,sp:[],h:null};
  var rango=ov.querySelector('input'),bs=ov.querySelectorAll('button');
  foto.src=f.src;
  function lados(z){var s=base(f)*z;return {w:f.iw*s,h:f.ih*s};}
  function pon(z,l,t){var a=lados(z);E.z=z;E.m={w:a.w,h:a.h,l:l,t:t};pinta(E.m);rango.value=z;}
  function dentro(m){return {l:lim(m.l,b.w-m.w,0),t:lim(m.t,b.h-m.h,0)};}
  function goma(v,a,c,d){return v<a?a+op.goma(v-a,d):(v>c?c+op.goma(v-c,d):v);}
  function quieta(){E.sp.forEach(function(s){s.stop();});E.sp=[];}
  function amplia(z,cx,cy,ox,oy){ /* el punto (cx,cy) de la pantalla no se mueve de sitio en la foto */
    z=lim(z,1,ZMAX);var m=E.m,a=lados(z),u=(cx-m.l)/m.w,v=(cy-m.t)/m.h;
    pon(z,ox-u*a.w,oy-v*a.h);
  }
  function asienta(vx,vy){
    quieta();
    var m=E.m,d=dentro({w:m.w,h:m.h,l:m.l+op.proyecta(vx)*.35,t:m.t+op.proyecta(vy)*.35});
    function eje(k,to,v){E.sp.push(op.muelle({x:E.m[k],to:to,v:v,r:.38,set:function(y){if(E){E.m[k]=y;pinta(E.m);}},done:function(){if(E){luz(E.m);}}}));}
    eje('l',d.l,vx);eje('t',d.t,vy);
  }
  function arranca(){ /* se rehace al poner o quitar un dedo, para que no haya saltos */
    var ks=Object.keys(E.p),a=E.p[ks[0]],c=E.p[ks[1]];
    E.hx=[];E.hy=[];
    E.g=c?{x:(a.x+c.x)/2,y:(a.y+c.y)/2,d:Math.max(20,Math.hypot(a.x-c.x,a.y-c.y)),z:E.z,m:E.m,dos:true}:(a?{x:a.x,y:a.y,m:E.m}:null);
  }
  var m0=encaja(f);pon(f.z,m0.l,m0.t);
  if(foto.decode){foto.decode().then(function(){if(E){luz(E.m);}},function(){});}
  ov.addEventListener('pointerdown',function(ev){
    if(ev.target.closest('.aj-c')||E.n>=2){return;}
    quieta();try{ov.setPointerCapture(ev.pointerId);}catch(e){}
    E.p[ev.pointerId]={x:ev.clientX,y:ev.clientY};E.n++;raiz.classList.add('moviendo');arranca();
  });
  ov.addEventListener('pointermove',function(ev){
    if(!E||!E.p[ev.pointerId]){return;}
    E.p[ev.pointerId]={x:ev.clientX,y:ev.clientY};
    var ks=Object.keys(E.p),a=E.p[ks[0]],c=E.p[ks[1]],g=E.g;
    if(g.dos&&c){
      var x=(a.x+c.x)/2,y=(a.y+c.y)/2;E.m=g.m;
      amplia(g.z*Math.hypot(a.x-c.x,a.y-c.y)/g.d,g.x,g.y,x,y);
    }else{
      op.anota(E.hx,ev.clientX);op.anota(E.hy,ev.clientY);
      pon(E.z,goma(g.m.l+ev.clientX-g.x,b.w-g.m.w,0,b.w),goma(g.m.t+ev.clientY-g.y,b.h-g.m.h,0,b.h));
    }
  });
  function suelta(ev){
    if(!E||!E.p[ev.pointerId]){return;}
    var dos=E.g&&E.g.dos;delete E.p[ev.pointerId];E.n--;
    if(E.n){arranca();return;}
    raiz.classList.remove('moviendo');
    var ok=!dos&&ev.type==='pointerup';asienta(ok?op.velocidad(E.hx):0,ok?op.velocidad(E.hy):0);
  }
  ov.addEventListener('pointerup',suelta);ov.addEventListener('pointercancel',suelta);
  rango.addEventListener('input',function(){
    quieta();amplia(Number(rango.value),b.w/2,b.h/2,b.w/2,b.h/2);
    var d=dentro(E.m);E.m.l=d.l;E.m.t=d.t;pinta(E.m);luz(E.m);
  });
  function fuera(){quieta();E=null;raiz.classList.remove('ajustando','moviendo');ov.remove();}
  bs[0].onclick=function(){var v=F;fuera();if(v){ense(v);}else{datos(doc);}};
  bs[1].onclick=function(){
    var m=E.m,d=dentro(m),z=E.z,o={z:z,x:lim((b.w/2-d.l)/m.w,0,1),y:lim((b.h/2-d.t)/m.h,0,1),por:op.me()||'',ts:Date.now()};
    if(f.preset){o.preset=f.preset;}else{o.data=f.src;}
    fuera();
    try{localStorage.setItem(VISTO,String(o.ts));}catch(e){}
    datos(o);op.guardar(o);op.avisar('Ha cambiado el fondo del calendario 🖼️');
  };
}

window.Fondo={
  /* op: guardar, avisar, me, nombre, decir, casa y las funciones de los muelles */
  iniciar:function(o){
    op=o;
    entradaFoto=el('input');entradaFoto.type='file';entradaFoto.accept='image/*';entradaFoto.hidden=true;entradaFoto.id='fondo-in';
    entradaFoto.addEventListener('change',function(ev){
      ev.stopPropagation();
      var a=entradaFoto.files&&entradaFoto.files[0];if(!a){return;}
      var u=URL.createObjectURL(a);
      carga(u,function(i){
        var f=null;try{f=i&&reduce(i);}catch(e){}
        URL.revokeObjectURL(u);entradaFoto.value='';
        if(f){ajustar(f);}else{op.decir('No puedo abrir esa foto');}
      });
    });
    document.body.appendChild(entradaFoto);
    var t=0;
    window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(coloca,60);});
    var c=null;try{c=JSON.parse(localStorage.getItem(CACHE));}catch(e){}
    datos(c);
  },
  datos:datos,mirar:mirar,elegir:elegir,
  listo:function(k){carga(LISTOS[k],function(i){if(i){ajustar({src:LISTOS[k],iw:i.naturalWidth,ih:i.naturalHeight,z:1,x:.5,y:.5,preset:k});}});},
  reajustar:function(){if(F){ajustar({src:F.src,iw:F.iw,ih:F.ih,z:F.z,x:F.x,y:F.y,preset:F.preset});}},
  actual:function(){return F?(F.preset||'propia'):'atardecer';}
};
})();
