/* Momentos: fotos que duran 3 horas y se ven como historias. */
(function(){
var DURA=3*60*60*1000, PASO=5000, VISTOS_KEY='nuestro-calendario-momentos-vistos';
var app=null, estrenada=false, lista=[], bar=null, ver=null, nuevo=null, inpFoto=null, inpGal=null, hoja=null, inpSelfie=null, borrando={};

function el(tag,cls,html){var e=document.createElement(tag);if(cls){e.className=cls;}if(html!==undefined){e.innerHTML=html;}return e;}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function leerVistos(){try{return JSON.parse(localStorage.getItem(VISTOS_KEY))||{};}catch(e){return {};}}
var vistos=leerVistos();
function marcar(id){vistos[id]=1;try{localStorage.setItem(VISTOS_KEY,JSON.stringify(vistos));}catch(e){}}

function vivos(){var lim=Date.now()-DURA;return lista.filter(function(m){return m.creada>lim&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(m.foto||'');}).sort(function(a,b){return a.creada-b.creada;});}
function mios(){var me=app.me();return vivos().filter(function(m){return m.autor===me;});}
function suyos(){var me=app.me();return vivos().filter(function(m){return m.autor!==me;});}
function limpiar(){
  var lim=Date.now()-DURA-60000;
  lista.forEach(function(m){
    if(m.creada<lim&&!borrando[m.id]){borrando[m.id]=1;app.db.collection('momentos').doc(m.id).delete().catch(function(){});}
  });
}

var CSS=''+
'.mom{display:flex;gap:16px;margin:2px 0 14px}'+
'.mom-b{position:relative;border:0;background:none;padding:0;width:76px;display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--muted);font:600 12px/1.2 inherit;font-family:inherit}'+
'.mom-r{width:68px;height:68px;border-radius:50%;padding:3px;background:var(--line);display:block;transition:transform .2s cubic-bezier(.34,1.56,.5,1)}'+
'.mom-b:active .mom-r{transform:scale(.92)}'+
'.mom-r.new{background:conic-gradient(var(--rose),#f7b267,var(--rose))}'+
'.mom-r span{display:flex;align-items:center;justify-content:center;width:100%;height:100%;border-radius:50%;border:2px solid var(--surface);background:var(--surface) center/cover no-repeat;font-size:24px;color:var(--rose)}'+
'.mom-mas{position:absolute;right:2px;top:44px;width:26px;height:26px;border-radius:50%;border:2px solid var(--surface);background:var(--rose);color:#fff;font:700 18px/22px sans-serif;text-align:center}'+
'.mom-n{max-width:76px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
'.mom-ov{position:fixed;inset:0;z-index:200;background:#000;color:#fff;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top) + 10px) 12px calc(env(safe-area-inset-bottom) + 14px);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}'+
'.mom-velo{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.45);display:flex;align-items:flex-end}'+
'.mom-hoja{width:100%;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;background:#141414;border-radius:24px 24px 0 0;padding:16px 14px calc(env(safe-area-inset-bottom) + 16px)}'+
'.mom-hoja button{border:0;border-radius:14px;padding:15px;font-size:16px;font-weight:700;font-family:inherit;color:#fff;background:rgba(255,255,255,.14)}.mom-hoja .ok{background:var(--rose)}.mom-hoja button:active{transform:scale(.96)}'+
'.mom-tag{align-self:center;flex:none;margin-top:10px;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.16);font-size:13px;font-weight:600}.mom-tag[hidden]{display:none}'+
'.mom-seg{display:flex;gap:4px}.mom-seg i{flex:1;height:3px;border-radius:3px;background:rgba(255,255,255,.3);overflow:hidden}.mom-seg b{display:block;height:100%;width:0;background:#fff}'+
'.mom-top{display:flex;align-items:center;gap:10px;padding:10px 0}.mom-top div{flex:1;font-size:13px}.mom-top small{display:block;opacity:.7;font-size:13px}'+
'.mom-x{border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:999px;min-width:40px;height:40px;padding:0 14px;font:600 15px inherit}'+
'.mom-img{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}.mom-img img{-webkit-user-drag:none;max-width:100%;max-height:100%;border-radius:16px;pointer-events:none}'+
'.mom-txt{text-align:center;padding:12px 8px 0;font-size:16px;min-height:20px;overflow-wrap:anywhere}'+
'.mom-in{width:100%;box-sizing:border-box;border:0;border-radius:14px;padding:13px 14px;font-size:16px;background:#222!important;color:#fff!important;margin-top:12px;-webkit-user-select:text;user-select:text}'+
'.mom-r{position:relative;isolation:isolate}.mom-r span{position:relative;z-index:1}'+
'.mom-r.new{background:none}.mom-r.new::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--rose),#f7b267,#ffd6e0,var(--rose));animation:mom-gira 2.4s linear infinite}'+
'.mom-mas{z-index:2;animation:mom-late 2.2s ease-in-out infinite}'+
'.mom-b{-webkit-tap-highlight-color:transparent}'+
'.mom-ov{overflow:hidden;will-change:transform}.mom-fuera{z-index:199}.mom-tira{box-shadow:0 20px 60px rgba(0,0,0,.45)}'+
'.mom-asa{width:40px;height:5px;border-radius:5px;background:rgba(255,255,255,.35);margin:0 auto 8px;flex:none}'+
'.mom-seg,.mom-top,.mom-txt{transition:opacity .2s}.mom-ov.mom-hold .mom-seg,.mom-ov.mom-hold .mom-top,.mom-ov.mom-hold .mom-txt{opacity:0}'+
'.mom-x,.mom-acc button{transition:transform .25s cubic-bezier(.34,1.56,.5,1);-webkit-tap-highlight-color:transparent}.mom-x:active,.mom-acc button:active{transform:scale(.9)}'+
'@keyframes mom-gira{to{transform:rotate(360deg)}}@keyframes mom-late{0%,70%,100%{transform:scale(1)}82%{transform:scale(1.18)}}'+
'@media (prefers-reduced-motion:reduce){.mom-r.new::before,.mom-mas{animation:none}}'+
'.mom-acc{display:flex;gap:10px;margin-top:10px}.mom-acc button{flex:1;border:0;border-radius:14px;padding:14px;font-size:16px;font-weight:700;background:rgba(255,255,255,.16);color:#fff}.mom-acc .ok{background:var(--rose)}';

var MUELLE='cubic-bezier(.34,1.45,.5,1)', SUAVE='cubic-bezier(.22,1,.36,1)';
function quieto(){return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
function anim(e,k,o){if(!e||!e.animate||quieto()){return null;}return e.animate(k,o);}
function centro(sel){
  var b=sel&&document.querySelector(sel);if(!b){return {x:innerWidth/2,y:innerHeight,r:0};}
  var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,r:r.width/2};
}
function circulo(c,r){return 'circle('+r+'px at '+c.x+'px '+c.y+'px)';}
/* Cierra una capa: vuelve al circulo de origen o cae hacia abajo */
function salir(ov,sel,arrastrada){
  ov.style.pointerEvents='none';ov.classList.add('mom-fuera');
  var c=centro(sel),a;
  if(sel&&!arrastrada){a=anim(ov,[{clipPath:circulo(c,Math.hypot(innerWidth,innerHeight))},{clipPath:circulo(c,c.r)}],{duration:300,easing:SUAVE,fill:'forwards'});}
  else{
    var fin=sel?'translate('+(c.x-innerWidth/2)+'px,'+(c.y-innerHeight/2)+'px) scale(.12)':'translateY(100%)';
    a=anim(ov,[{transform:ov.style.transform||'none',opacity:1},{transform:fin,opacity:sel?0:1}],{duration:280,easing:SUAVE,fill:'forwards'});
  }
  var quitar=function(){ov.remove();};
  if(a){a.onfinish=quitar;setTimeout(quitar,450);}else{quitar();}
}
/* Arrastrar hacia abajo siguiendo el dedo. fin(true) si hay que cerrar */
function arrastre(ov,umbral,op){
  var p=null;
  ov.addEventListener('pointerdown',function(ev){
    if(ev.target.closest('button,input')){return;}
    p={x:ev.clientX,y:ev.clientY,t:Date.now(),baja:false,uy:ev.clientY,ut:ev.timeStamp,v:0};
    if(ov.setPointerCapture){try{ov.setPointerCapture(ev.pointerId);}catch(e){}}
    if(op.toca){op.toca();}
  });
  ov.addEventListener('pointermove',function(ev){
    if(!p){return;}
    var dx=ev.clientX-p.x,dy=ev.clientY-p.y;
    if(!p.baja&&dy>8&&dy>Math.abs(dx)){p.baja=true;ov.classList.add('mom-tira');}
    if(!p.baja){return;}
    var d=ev.timeStamp-p.ut;if(d>0){p.v=(ev.clientY-p.uy)/d;}p.uy=ev.clientY;p.ut=ev.timeStamp;
    var y=Math.max(0,dy),k=Math.min(1,y/innerHeight);
    ov.style.transform='translate('+(dx*.4)+'px,'+y+'px) scale('+(1-k*.35)+')';
    ov.style.borderRadius=Math.min(36,y/4)+'px';
  });
  function volver(){
    var de=ov.style.transform;ov.style.transform='';ov.style.borderRadius='';ov.classList.remove('mom-tira');
    if(de){anim(ov,[{transform:de},{transform:'none'}],{duration:380,easing:MUELLE});}
  }
  ov.addEventListener('pointerup',function(ev){
    if(!p){return;}
    var q=p,dx=ev.clientX-q.x,dy=ev.clientY-q.y,dt=Date.now()-q.t;p=null;
    if(q.baja){
      var fuera=dy>umbral||(q.v>.6&&dy>40&&ev.timeStamp-q.ut<120);
      if(fuera){op.cerrar();}else{volver();if(op.suelta){op.suelta();}}
      return;
    }
    if(op.suelta){op.suelta();}
    if(op.toque){op.toque(ev,dx,dt);}
  });
  ov.addEventListener('pointercancel',function(){if(!p){return;}p=null;volver();if(op.suelta){op.suelta();}});
}
function nombre(id){return app.name(id)||'Tu pareja';}
function burbuja(etq,fotos,nuevoAnillo,icono){
  var ult=fotos[fotos.length-1];
  var b=el('button','mom-b');b.type='button';
  var r=el('span','mom-r'+(nuevoAnillo?' new':''));var s=el('span');
  if(ult){s.style.backgroundImage='url('+ult.foto+')';}else{s.innerHTML=icono;}
  r.appendChild(s);b.appendChild(r);b.appendChild(el('span','mom-n',esc(etq)));
  return b;
}
function pintar(){
  if(!bar){return;}
  if(!app.me()){bar.hidden=true;return;}
  bar.hidden=false;bar.innerHTML='';
  var m=mios(),s=suyos();
  var yo=burbuja('Tú',m,false,'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.500 6h1.300l1.400-2h5.600l1.400 2h1.300A2.500 2.500 0 0 1 20 8.500v8a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 16.500z"/><circle cx="12" cy="12.300" r="3.300"/></svg>');yo.setAttribute('aria-label',m.length?'Ver tu momento':'Subir un momento');yo.setAttribute('data-mom','yo');
  var mas=el('span','mom-mas','+');mas.setAttribute('data-mom','mas');yo.appendChild(mas);
  yo.onclick=function(ev){if(!m.length||ev.target===mas){elegir();}else{abrir(m,true);}};
  var pid=s.length?s[s.length-1].autor:null;
  var el2=burbuja(pid?nombre(pid):'Tu pareja',s,s.some(function(x){return !vistos[x.id];}),'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20l-1.200-1.100C6.200 14.800 3.500 12.300 3.500 9.200A4.200 4.200 0 0 1 7.700 5c1.500 0 3 .800 4.300 2.300C13.300 5.800 14.800 5 16.300 5a4.200 4.200 0 0 1 4.200 4.200c0 3.100-2.700 5.600-7.300 9.700z"/></svg>');el2.setAttribute('data-mom','pareja');el2.setAttribute('aria-label',s.length?'Ver el momento de tu pareja':'Tu pareja no tiene fotos ahora');
  el2.onclick=function(){
    if(!s.length){app.decir('Sin fotos por ahora');return;}
    var i=0;while(i<s.length-1&&vistos[s[i].id]){i++;}
    abrir(s,false,vistos[s[i].id]?0:i);
  };
  bar.appendChild(yo);bar.appendChild(el2);
  if(!estrenada){estrenada=true;[yo,el2].forEach(function(b,k){anim(b,[{transform:'scale(.4)',opacity:0},{transform:'none',opacity:1}],{duration:480,delay:120+k*90,easing:MUELLE,fill:'backwards'});});}
}

/* ---------- Elegir de donde sale la foto ---------- */
function cerrarHoja(){
  if(!hoja){return;}
  var h=hoja;hoja=null;h.style.pointerEvents='none';
  var a=anim(h,[{opacity:1},{opacity:0}],{duration:200,fill:'forwards'});
  anim(h.firstChild,[{transform:'none'},{transform:'translateY(100%)'}],{duration:200,easing:SUAVE,fill:'forwards'});
  if(a){a.onfinish=function(){h.remove();};setTimeout(function(){h.remove();},350);}else{h.remove();}
}
function elegir(){
  cerrarHoja();
  var h=el('div','mom-velo'),c=el('div','mom-hoja');
  var cam=el('button','ok','📷 Hacer foto'),gal=el('button','','🖼️ Elegir de la galería'),no=el('button','','Cancelar');
  cam.type=gal.type=no.type='button';
  c.appendChild(cam);c.appendChild(gal);c.appendChild(no);h.appendChild(c);document.body.appendChild(h);hoja=h;
  anim(h,[{opacity:0},{opacity:1}],{duration:220});
  anim(c,[{transform:'translateY(100%)'},{transform:'none'}],{duration:420,easing:MUELLE});
  cam.onclick=function(){inpFoto.click();cerrarHoja();};
  gal.onclick=function(){inpGal.click();cerrarHoja();};
  no.onclick=cerrarHoja;h.onclick=function(ev){if(ev.target===h){cerrarHoja();}};
}

/* ---------- Visor tipo historias ---------- */
function hace(t){var m=Math.floor((Date.now()-t)/60000);return m<1?'ahora':m<60?'hace '+m+' min':'hace '+Math.floor(m/60)+' h '+(m%60)+' min';}
function quedan(t){var m=Math.max(1,Math.ceil((t+DURA-Date.now())/60000));return m<60?'quedan '+m+' min':'quedan '+Math.floor(m/60)+' h '+(m%60)+' min';}
function cerrar(arrastrada){
  if(!ver){return;}
  var v=ver;cancelAnimationFrame(v.raf);ver=null;document.body.style.overflow='';pintar();
  salir(v.ov,v.origen,arrastrada===true);
}
function abrir(fotos,propias,desde){
  cerrar();
  var ov=el('div','mom-ov');ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Momentos');
  var seg=el('div','mom-seg');fotos.forEach(function(){seg.appendChild(el('i','','<b></b>'));});
  var top=el('div','mom-top'),info=el('div'),del=el('button','mom-x','Borrar'),x=el('button','mom-x','✕');
  del.type=x.type='button';x.setAttribute('aria-label','Cerrar');
  top.appendChild(info);if(propias){top.appendChild(del);}top.appendChild(x);
  var caja=el('div','mom-img'),img=el('img');img.alt='Momento';caja.appendChild(img);
  var txt=el('div','mom-txt'),tag=el('span','mom-tag','🖼️ De la galería');
  ov.appendChild(el('div','mom-asa'));ov.appendChild(seg);ov.appendChild(top);ov.appendChild(caja);ov.appendChild(tag);ov.appendChild(txt);
  document.body.appendChild(ov);document.body.style.overflow='hidden';
  ver={ov:ov,i:desde||0,t:0,ult:null,pausa:false,raf:0,origen:'[data-mom='+(propias?'yo':'pareja')+'] .mom-r'};
  var seguro=false;
  function mostrar(d){
    var f=fotos[ver.i];if(!f||f.creada<=Date.now()-DURA){cerrar();return;}
    ver.t=0;img.src=f.foto;tag.hidden=!f.galeria;txt.textContent=f.texto||'';
    info.innerHTML=esc(propias?'Tú':nombre(f.autor))+'<small>'+hace(f.creada)+' · '+quedan(f.creada)+'</small>';
    seg.querySelectorAll('b').forEach(function(b,k){b.style.width=k<ver.i?'100%':'0';});
    seguro=false;del.textContent='Borrar';marcar(f.id);
    if(d){anim(img,[{transform:'translateX('+(d*45)+'px) scale(.94)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:SUAVE});}
    anim(txt,[{transform:'translateY(12px)',opacity:0},{transform:'none',opacity:1}],{duration:360,delay:80,easing:SUAVE,fill:'backwards'});
  }
  function ir(d){var j=ver.i+d;if(j>=fotos.length){cerrar();return;}ver.i=Math.max(0,j);mostrar(d);}
  function tic(ts){
    if(!ver){return;}
    if(ver.ult!==null&&!ver.pausa){ver.t+=ts-ver.ult;}
    ver.ult=ts;
    var b=seg.querySelectorAll('b')[ver.i];if(b){b.style.width=Math.min(100,ver.t/PASO*100)+'%';}
    if(ver.t>=PASO){ir(1);}
    if(ver){ver.raf=requestAnimationFrame(tic);}
  }
  var espera=0;
  arrastre(ov,110,{
    toca:function(){if(!ver){return;}ver.pausa=true;espera=setTimeout(function(){ov.classList.add('mom-hold');},260);},
    suelta:function(){clearTimeout(espera);ov.classList.remove('mom-hold');if(ver){ver.pausa=false;}},
    cerrar:function(){clearTimeout(espera);cerrar(true);},
    toque:function(ev,dx,dt){
      if(!ver){return;}
      if(Math.abs(dx)>60){ir(dx<0?1:-1);return;}
      if(dt<300){ir(ev.clientX<window.innerWidth/3?-1:1);}
    }
  });
  ov.addEventListener('contextmenu',function(ev){ev.preventDefault();});
  x.onclick=function(){cerrar();};
  del.onclick=function(){
    if(!seguro){seguro=true;del.textContent='¿Seguro?';ver.pausa=true;setTimeout(function(){if(ver){ver.pausa=false;seguro=false;del.textContent='Borrar';}},3000);return;}
    app.db.collection('momentos').doc(fotos[ver.i].id).delete().catch(function(){});
    cerrar();
  };
  mostrar();
  if(ver){
    var c=centro(ver.origen);
    anim(ov,[{clipPath:circulo(c,c.r)},{clipPath:circulo(c,Math.hypot(innerWidth,innerHeight))}],{duration:420,easing:SUAVE});
    anim(img,[{transform:'scale(.7)'},{transform:'none'}],{duration:520,easing:MUELLE});
    ver.raf=requestAnimationFrame(tic);
  }
}

/* ---------- Hacer la foto ---------- */
function cargar(file,cb){
  var url=URL.createObjectURL(file),i=new Image();
  i.onload=function(){URL.revokeObjectURL(url);cb(i);};
  i.onerror=function(){URL.revokeObjectURL(url);cb(null);};
  i.src=url;
}
function componer(){
  var f=nuevo.foto,r=Math.min(1,1280/Math.max(f.naturalWidth,f.naturalHeight));
  var c=document.createElement('canvas');c.width=Math.round(f.naturalWidth*r);c.height=Math.round(f.naturalHeight*r);
  var g=c.getContext('2d');g.drawImage(f,0,0,c.width,c.height);
  var s=nuevo.selfie;
  if(s){
    var w=c.width*.3,h=w*4/3,x=c.width*.04,y=x,rad=w*.12;
    var k=Math.max(w/s.naturalWidth,h/s.naturalHeight),sw=w/k,sh=h/k;
    g.save();g.beginPath();
    g.moveTo(x+rad,y);g.arcTo(x+w,y,x+w,y+h,rad);g.arcTo(x+w,y+h,x,y+h,rad);g.arcTo(x,y+h,x,y,rad);g.arcTo(x,y,x+w,y,rad);g.closePath();
    g.save();g.clip();g.drawImage(s,(s.naturalWidth-sw)/2,(s.naturalHeight-sh)/2,sw,sh,x,y,w,h);g.restore();
    g.lineWidth=Math.max(2,w*.035);g.strokeStyle='#000';g.stroke();g.restore();
  }
  var q=.78,d=c.toDataURL('image/jpeg',q);
  while(d.length>700000&&q>.3){q-=.1;d=c.toDataURL('image/jpeg',q);}
  return d;
}
function descartar(animado,arrastrada,destino){
  if(!nuevo){return;}
  var ov=nuevo.ov;nuevo=null;document.body.style.overflow='';
  if(animado){salir(ov,destino||null,arrastrada===true);}else{ov.remove();}
}
function previa(foto,galeria){
  descartar();
  var ov=el('div','mom-ov');ov.appendChild(el('div','mom-asa'));
  var caja=el('div','mom-img'),img=el('img');img.alt='Vista previa';caja.appendChild(img);
  var inp=el('input','mom-in');inp.type='text';inp.maxLength=80;inp.placeholder='Escribe algo (opcional)';
  var err=el('div','mom-txt','Se borrará en 3 horas');
  var acc=el('div','mom-acc'),no=el('button','','Cancelar'),sf=el('button','','Añadir selfie'),ok=el('button','ok','Publicar');
  no.type=sf.type=ok.type='button';acc.appendChild(no);acc.appendChild(sf);acc.appendChild(ok);
  ov.appendChild(caja);if(galeria){ov.appendChild(el('span','mom-tag','🖼️ De la galería'));}ov.appendChild(err);ov.appendChild(inp);ov.appendChild(acc);
  document.body.appendChild(ov);document.body.style.overflow='hidden';
  nuevo={ov:ov,foto:foto,selfie:null,pintar:function(){img.src=componer();if(nuevo.selfie){sf.textContent='Otro selfie';anim(img,[{transform:'scale(.93)'},{transform:'none'}],{duration:420,easing:MUELLE});}}};
  nuevo.pintar();
  anim(ov,[{transform:'translateY(100%)'},{transform:'none'}],{duration:420,easing:SUAVE});
  anim(img,[{transform:'scale(.8)',opacity:0},{transform:'none',opacity:1}],{duration:480,delay:120,easing:MUELLE,fill:'backwards'});
  arrastre(ov,170,{cerrar:function(){descartar(true,true);}});
  no.onclick=function(){descartar(true);};sf.onclick=function(){inpSelfie.click();};
  ok.onclick=function(){
    var me=app.me();if(!me){return;}
    ok.disabled=true;ok.textContent='Subiendo...';
    var ahora=Date.now();
    app.db.collection('momentos').doc(me+'_'+ahora).set({autor:me,creada:ahora,foto:componer(),texto:inp.value.trim().slice(0,80),galeria:!!galeria}).then(function(){
      app.avisar('Ha subido un momento 📸 Tienes 3 horas para verlo');descartar(true,false,'[data-mom=yo] .mom-r');
      setTimeout(function(){anim(document.querySelector('[data-mom=yo] .mom-r'),[{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:480,easing:MUELLE});},280);
    }).catch(function(){ok.disabled=false;ok.textContent='Publicar';err.textContent='No se ha podido subir. Inténtalo otra vez.';});
  };
}
function entrada(modo,id,alElegir){
  var i=el('input');i.type='file';i.accept='image/*';if(modo){i.setAttribute('capture',modo);}i.hidden=true;i.id=id;
  i.addEventListener('change',function(ev){ev.stopPropagation();var f=i.files&&i.files[0];if(f){cargar(f,function(img){if(img){alElegir(img);}});}i.value='';});
  document.body.appendChild(i);return i;
}

window.Momentos={start:function(a){
  if(app){return;}
  app=a;
  document.head.appendChild(el('style','',CSS));
  bar=el('section','mom');bar.id='momentos';bar.setAttribute('aria-label','Momentos');bar.hidden=true;
  document.getElementById('momhead').appendChild(bar);
  inpFoto=entrada('environment','mom-camara',function(img){previa(img,false);});
  inpGal=entrada('','mom-galeria',function(img){previa(img,true);});
  inpSelfie=entrada('user','mom-selfie',function(img){if(nuevo){nuevo.selfie=img;nuevo.pintar();}});
  app.db.collection('momentos').onSnapshot(function(snap){
    lista=snap.docs.map(function(d){var o=d.data()||{};o.id=d.id;return o;});
    limpiar();pintar();
  },function(){lista=[];if(bar){bar.remove();bar=null;}});
  setInterval(function(){if(!ver){limpiar();pintar();}},30000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden){pintar();}});
},repintar:function(){pintar();}};
})();
