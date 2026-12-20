(() => {
 const root=document.querySelector('#setup');
 const find=s=>root.querySelector(s);
 const visor=find('.visor'), stage=find('.plano'), overlay=find('.marcas'), lines=find('.trazos');
 const bubble=find('.detalle'), link=find('.detalle a'), keys=find('.claves');
 const tabs=[...root.querySelectorAll('.vistas button')];
 const groups=[...root.querySelectorAll('.inventory article')];
 const picker=find('#category'), filters=find('.filters'), inventory=find('.inventory');
 const byId=id=>document.getElementById('item-'+id);
 let selected=null, active=null, pins=[], lastTrigger;
 const motion=matchMedia('(prefers-reduced-motion:no-preference) and (hover:hover) and (pointer:fine)');
 function clearItem(){
   selected?.classList.remove('destino');selected=null;
 }
 function filter(i){
   picker.selectedIndex=i;
   groups.forEach((g,j)=>g.hidden=i!==0&&j!==i-1);
   [...filters.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
   inventory.classList.toggle('filtered',i!==0);
 }
 function choose(i){
   clearItem();
   if(location.hash.startsWith('#item-'))history.replaceState(null,'','#setup');
   filter(i);inventory.scrollIntoView({block:'start'});
 }
 ['Todo',...groups.map(g=>g.querySelector('h3').textContent)].forEach((text,i)=>{
   const btn=document.createElement('button');btn.textContent=text;btn.onclick=()=>choose(i);
   filters.append(btn);picker.add(new Option(text,String(i)));
 });
 filters.onkeydown=e=>{if(e.key==='Escape'){choose(0);filters.firstChild.focus({preventScroll:true})}};
 picker.onchange=()=>choose(picker.selectedIndex);
 filter(0);
 for(const item of inventory.querySelectorAll('[id^="item-"]')){
   // Sin role/aria-label: un <div> con rol dentro de <dl> rompe la estructura de la lista (axe: definition-list, dlitem).
   item.tabIndex=-1;
   const url=comprasSetup[item.id.slice(5)];
   if(url && /^https:\/\//.test(url)){
     const buy=document.createElement('a');buy.href=url;buy.textContent='Ver producto';buy.rel='sponsored noopener';item.querySelector('dd').append(buy);
   }
 }
 function showItem(){
   clearItem();
   if(!location.hash.startsWith('#item-'))return;
   const item=document.getElementById(location.hash.slice(1));if(!item||!inventory.contains(item))return;
   filter(groups.indexOf(item.closest('article'))+1);
   selected=item;item.classList.add('destino');item.focus({preventScroll:true});item.scrollIntoView({block:'center'});
 }
 window.addEventListener('hashchange',showItem);
 function resetTilt(){stage.style.removeProperty('--rx');stage.style.removeProperty('--ry')}
 function close(restore=false){
   if(!active)return;
   active.button.setAttribute('aria-expanded','false');active.key.setAttribute('aria-pressed','false');
   active=null;bubble.hidden=true;
   if(restore)lastTrigger.focus({preventScroll:true});
 }
 function locate(){
   if(!active)return;
   const {left,top}=active;
   bubble.style.setProperty('--left',left+'%');bubble.style.setProperty('--top',stage.offsetHeight*top/100+'px');
   bubble.classList.toggle('arriba',top>52);
 }
 function openPin(pin,trigger){
   if(active===pin){close(true);return}
   close();resetTilt();lastTrigger=trigger;active=pin;
   const {point,button,key}=pin, item=byId(point.ficha);
   button.setAttribute('aria-expanded','true');key.setAttribute('aria-pressed','true');
   const type=['control','consola'].includes(point.ficha)?item.querySelector('dt').textContent:point.nombre;
   find('.detalle small').textContent=type+' · '+item.closest('article').querySelector('h3').textContent;
   find('.detalle strong').textContent=point.detalle || (point.ficha==='control'?point.nombre:item.querySelector('dd').firstChild.textContent);
   link.href='#'+item.id;bubble.hidden=false;locate();link.focus({preventScroll:true});
   const box=bubble.getBoundingClientRect();
   if(box.top<8||box.bottom>innerHeight-8||trigger===key)visor.scrollIntoView({block:'center'});
 }
 link.onclick=e=>{e.preventDefault();history.pushState(null,'',link.hash);close();showItem()};
 find('.detalle button').onclick=()=>close(true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close(true)});
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.detalle,.punto,.claves'))close()});
 // Adaptador 2D: separa las etiquetas en pantallas estrechas sin mover el anclaje real.
 // El futuro visor Three.js puede sustituir este proyector por el de su cámara.
 function imagePosition(point,image){
   return [point.x,100*(image.offsetTop+image.offsetHeight*point.y/100)/stage.offsetHeight];
 }
 function project(){
   const image=stage.querySelector('img:not([hidden])');
   const offset=Math.min(1,Math.max(0,(760-stage.clientWidth)/470));
   for(const pin of pins){
     const {point:p,button,line}=pin;
     const [u,v]=imagePosition(p,image);
     const [dx,dy]=p.compacto||[u,v];
     const x=u+(dx-u)*offset,y=v+(dy-v)*offset;
     pin.left=x;pin.top=y;button.style.left=x+'%';button.style.top=y+'%';
     line.setAttribute('x1',u+'%');line.setAttribute('y1',v+'%');
     line.setAttribute('x2',x+'%');line.setAttribute('y2',y+'%');
   }
   locate();
 }
 function view(name){
   const deferred=stage.querySelector(`img[data-layer="${name}"][data-src]`);
   if(deferred){deferred.src=deferred.dataset.src;delete deferred.dataset.src}
   close();resetTilt();visor.dataset.view=name;
   tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===name));
   visor.querySelectorAll('[data-layer]').forEach(layer=>layer.hidden=layer.dataset.layer!==name);
   overlay.replaceChildren();keys.replaceChildren();lines.replaceChildren();
   pins=escenasSetup[name].map((point,i)=>{
     const button=document.createElement('button'),key=document.createElement('button');
     const line=document.createElementNS('http://www.w3.org/2000/svg','line');
     button.className='punto';button.id='punto-'+point.id;
     if(point.oculto)button.classList.add('trasero');
     button.setAttribute('aria-label',`${i+1}. ${point.nombre}`);button.setAttribute('aria-expanded','false');
     key.setAttribute('aria-pressed','false');
     const pin={point,button,key,line};
     for(const control of [button,key]){
       const n=document.createElement('span');n.textContent=i+1;control.append(n);
       control.setAttribute('aria-controls','detalle-setup');control.onclick=()=>openPin(pin,control);
     }
     key.append(point.nombre);keys.append(key);overlay.append(button);lines.append(line);return pin;
   });
   project();
 }
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 function stopReveal(){
   window.anime?.remove(stage.querySelectorAll('img,.trazos'));
   stage.querySelectorAll('img,.trazos').forEach(el=>el.style.removeProperty('opacity'));
 }
 reduced.addEventListener('change',stopReveal);
 tabs.forEach(tab=>tab.onclick=()=>{
   if(tab.dataset.view===visor.dataset.view){close();return}
   stopReveal();view(tab.dataset.view);
   if(!reduced.matches && window.anime){
     window.anime({targets:[stage.querySelector('img:not([hidden])'),lines],opacity:[.55,1],
       delay:window.anime.stagger(65),duration:270,easing:'easeOutQuad'});
   }
 });
 visor.onpointermove=e=>{
   if(active||!motion.matches||e.pointerType!=='mouse')return;
   const box=visor.getBoundingClientRect();
   stage.style.setProperty('--rx',(.5-(e.clientY-box.top)/box.height)*1.6+'deg');
   stage.style.setProperty('--ry',((e.clientX-box.left)/box.width-.5)*2.2+'deg');
 };
 visor.onpointerleave=resetTilt;motion.addEventListener('change',resetTilt);
 new ResizeObserver(project).observe(stage);
 view('puesto');showItem();
})();
