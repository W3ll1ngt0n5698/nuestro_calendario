/* Momentos: fotos que duran 3 horas y se ven como historias. */
(function(){
var DURA=3*60*60*1000, PASO=5000, VISTOS_KEY='nuestro-calendario-momentos-vistos';
var app=null, lista=[], bar=null, ver=null, nuevo=null, inpFoto=null, inpSelfie=null, borrando={};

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
'.mom-seg{display:flex;gap:4px}.mom-seg i{flex:1;height:3px;border-radius:3px;background:rgba(255,255,255,.3);overflow:hidden}.mom-seg b{display:block;height:100%;width:0;background:#fff}'+
'.mom-top{display:flex;align-items:center;gap:10px;padding:10px 0}.mom-top div{flex:1;font-size:14px}.mom-top small{display:block;opacity:.7;font-size:12px}'+
'.mom-x{border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:999px;min-width:40px;height:40px;padding:0 14px;font:600 15px inherit}'+
'.mom-img{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}.mom-img img{max-width:100%;max-height:100%;border-radius:16px;pointer-events:none}'+
'.mom-txt{text-align:center;padding:12px 8px 0;font-size:16px;min-height:20px;overflow-wrap:anywhere}'+
'.mom-in{width:100%;box-sizing:border-box;border:0;border-radius:14px;padding:13px 14px;font-size:16px;background:#222!important;color:#fff!important;margin-top:12px;-webkit-user-select:text;user-select:text}'+
'.mom-acc{display:flex;gap:10px;margin-top:10px}.mom-acc button{flex:1;border:0;border-radius:14px;padding:14px;font-size:16px;font-weight:700;background:rgba(255,255,255,.16);color:#fff}.mom-acc .ok{background:var(--rose)}';

function nombre(id){return app.name(id)||'Tu pareja';}
function burbuja(etq,fotos,nuevoAnillo,icono){
  var ult=fotos[fotos.length-1];
  var b=el('button','mom-b');b.type='button';
  var r=el('span','mom-r'+(nuevoAnillo?' new':''));var s=el('span');
  if(ult){s.style.backgroundImage='url('+ult.foto+')';}else{s.textContent=icono;}
  r.appendChild(s);b.appendChild(r);b.appendChild(el('span','mom-n',esc(etq)));
  return b;
}
function pintar(){
  if(!bar){return;}
  if(!app.me()){bar.hidden=true;return;}
  bar.hidden=false;bar.innerHTML='';
  var m=mios(),s=suyos();
  var yo=burbuja('Tú',m,false,'📷');yo.setAttribute('data-mom','yo');
  var mas=el('span','mom-mas','+');mas.setAttribute('data-mom','mas');yo.appendChild(mas);
  yo.onclick=function(ev){if(!m.length||ev.target===mas){inpFoto.click();}else{abrir(m,true);}};
  var pid=s.length?s[s.length-1].autor:null;
  var el2=burbuja(pid?nombre(pid):'Tu pareja',s,s.some(function(x){return !vistos[x.id];}),'♡');el2.setAttribute('data-mom','pareja');
  el2.onclick=function(){
    if(!s.length){el2.querySelector('.mom-n').textContent='Sin fotos';setTimeout(pintar,1500);return;}
    var i=0;while(i<s.length-1&&vistos[s[i].id]){i++;}
    abrir(s,false,vistos[s[i].id]?0:i);
  };
  bar.appendChild(yo);bar.appendChild(el2);
}

/* ---------- Visor tipo historias ---------- */
function hace(t){var m=Math.floor((Date.now()-t)/60000);return m<1?'ahora':m<60?'hace '+m+' min':'hace '+Math.floor(m/60)+' h '+(m%60)+' min';}
function quedan(t){var m=Math.max(1,Math.ceil((t+DURA-Date.now())/60000));return m<60?'quedan '+m+' min':'quedan '+Math.floor(m/60)+' h '+(m%60)+' min';}
function cerrar(){if(!ver){return;}cancelAnimationFrame(ver.raf);ver.ov.remove();ver=null;document.body.style.overflow='';pintar();}
function abrir(fotos,propias,desde){
  cerrar();
  var ov=el('div','mom-ov');ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Momentos');
  var seg=el('div','mom-seg');fotos.forEach(function(){seg.appendChild(el('i','','<b></b>'));});
  var top=el('div','mom-top'),info=el('div'),del=el('button','mom-x','Borrar'),x=el('button','mom-x','✕');
  del.type=x.type='button';x.setAttribute('aria-label','Cerrar');
  top.appendChild(info);if(propias){top.appendChild(del);}top.appendChild(x);
  var caja=el('div','mom-img'),img=el('img');img.alt='Momento';caja.appendChild(img);
  var txt=el('div','mom-txt');
  ov.appendChild(seg);ov.appendChild(top);ov.appendChild(caja);ov.appendChild(txt);
  document.body.appendChild(ov);document.body.style.overflow='hidden';
  ver={ov:ov,i:desde||0,t:0,ult:null,pausa:false,raf:0};
  var seguro=false;
  function mostrar(){
    var f=fotos[ver.i];if(!f||f.creada<=Date.now()-DURA){cerrar();return;}
    ver.t=0;img.src=f.foto;txt.textContent=f.texto||'';
    info.innerHTML=esc(propias?'Tú':nombre(f.autor))+'<small>'+hace(f.creada)+' · '+quedan(f.creada)+'</small>';
    seg.querySelectorAll('b').forEach(function(b,k){b.style.width=k<ver.i?'100%':'0';});
    seguro=false;del.textContent='Borrar';marcar(f.id);
  }
  function ir(d){var j=ver.i+d;if(j>=fotos.length){cerrar();return;}ver.i=Math.max(0,j);mostrar();}
  function tic(ts){
    if(!ver){return;}
    if(ver.ult!==null&&!ver.pausa){ver.t+=ts-ver.ult;}
    ver.ult=ts;
    var b=seg.querySelectorAll('b')[ver.i];if(b){b.style.width=Math.min(100,ver.t/PASO*100)+'%';}
    if(ver.t>=PASO){ir(1);}
    if(ver){ver.raf=requestAnimationFrame(tic);}
  }
  var p=null;
  ov.addEventListener('pointerdown',function(ev){if(ev.target.closest('button')){return;}p={x:ev.clientX,y:ev.clientY,t:Date.now()};ver.pausa=true;});
  ov.addEventListener('pointerup',function(ev){
    if(!p||!ver){return;}
    var dx=ev.clientX-p.x,dy=ev.clientY-p.y,dt=Date.now()-p.t;p=null;ver.pausa=false;
    if(dy>80){cerrar();return;}
    if(Math.abs(dx)>60){ir(dx<0?1:-1);return;}
    if(dt<300){ir(ev.clientX<window.innerWidth/3?-1:1);}
  });
  ov.addEventListener('pointercancel',function(){p=null;if(ver){ver.pausa=false;}});
  ov.addEventListener('contextmenu',function(ev){ev.preventDefault();});
  x.onclick=cerrar;
  del.onclick=function(){
    if(!seguro){seguro=true;del.textContent='¿Seguro?';ver.pausa=true;setTimeout(function(){if(ver){ver.pausa=false;seguro=false;del.textContent='Borrar';}},3000);return;}
    app.db.collection('momentos').doc(fotos[ver.i].id).delete().catch(function(){});
    cerrar();
  };
  mostrar();if(ver){ver.raf=requestAnimationFrame(tic);}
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
function descartar(){if(nuevo){nuevo.ov.remove();nuevo=null;document.body.style.overflow='';}}
function previa(foto){
  descartar();
  var ov=el('div','mom-ov');ov.style.touchAction='manipulation';
  var caja=el('div','mom-img'),img=el('img');img.alt='Vista previa';caja.appendChild(img);
  var inp=el('input','mom-in');inp.type='text';inp.maxLength=80;inp.placeholder='Escribe algo (opcional)';
  var err=el('div','mom-txt','Se borrará en 3 horas');
  var acc=el('div','mom-acc'),no=el('button','','Cancelar'),sf=el('button','','Añadir selfie'),ok=el('button','ok','Publicar');
  no.type=sf.type=ok.type='button';acc.appendChild(no);acc.appendChild(sf);acc.appendChild(ok);
  ov.appendChild(caja);ov.appendChild(err);ov.appendChild(inp);ov.appendChild(acc);
  document.body.appendChild(ov);document.body.style.overflow='hidden';
  nuevo={ov:ov,foto:foto,selfie:null,pintar:function(){img.src=componer();if(nuevo.selfie){sf.textContent='Otro selfie';}}};
  nuevo.pintar();
  no.onclick=descartar;sf.onclick=function(){inpSelfie.click();};
  ok.onclick=function(){
    var me=app.me();if(!me){return;}
    ok.disabled=true;ok.textContent='Subiendo...';
    var ahora=Date.now();
    app.db.collection('momentos').doc(me+'_'+ahora).set({autor:me,creada:ahora,foto:componer(),texto:inp.value.trim().slice(0,80)}).then(function(){
      app.avisar('Ha subido un momento 📸 Tienes 3 horas para verlo');descartar();
    }).catch(function(){ok.disabled=false;ok.textContent='Publicar';err.textContent='No se ha podido subir. Inténtalo otra vez.';});
  };
}
function entrada(modo,alElegir){
  var i=el('input');i.type='file';i.accept='image/*';i.setAttribute('capture',modo);i.hidden=true;i.id='mom-'+modo;
  i.addEventListener('change',function(ev){ev.stopPropagation();var f=i.files&&i.files[0];if(f){cargar(f,function(img){if(img){alElegir(img);}});}i.value='';});
  document.body.appendChild(i);return i;
}

window.Momentos={start:function(a){
  if(app){return;}
  app=a;
  document.head.appendChild(el('style','',CSS));
  var antes=document.getElementById('daily');
  bar=el('section','mom');bar.id='momentos';bar.setAttribute('aria-label','Momentos');bar.hidden=true;
  antes.parentNode.insertBefore(bar,antes);
  inpFoto=entrada('environment',previa);
  inpSelfie=entrada('user',function(img){if(nuevo){nuevo.selfie=img;nuevo.pintar();}});
  app.db.collection('momentos').onSnapshot(function(snap){
    lista=snap.docs.map(function(d){var o=d.data()||{};o.id=d.id;return o;});
    limpiar();pintar();
  },function(){lista=[];if(bar){bar.remove();bar=null;}});
  setInterval(function(){if(!ver){limpiar();pintar();}},30000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden){pintar();}});
},repintar:function(){pintar();}};
})();
