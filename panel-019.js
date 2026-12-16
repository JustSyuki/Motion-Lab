(function () {
'use strict';
const presets=[
 {id:'ease',cat:'Courbes',name:'Standard',desc:'Accélération progressive et décélération longue.',fields:[]},
 {id:'reveal',cat:'Texte',name:'Révélation douce',desc:'Échelle, opacité et flou sur un calque de texte.',fields:[['Durée',.1,3,.05,.8,'s'],['Flou de démo',0,40,1,12,'px'],['Échelle de départ',10,100,1,60,'%']]},
 {id:'slide',cat:'Texte',name:'Slide',desc:'Glissement vertical, lettre par lettre.',fields:[['Durée',.2,3,.05,.8,'s'],['Distance',0,200,1,70,'px']]},
 {id:'rotate',cat:'Texte',name:'Bounce Rotate',desc:'Rotation amortie, lettre par lettre.',fields:[['Durée',.2,3,.05,.9,'s'],['Angle',0,180,1,45,'°'],['Rebond',1,5,1,3,'']]},
 {id:'pop-single',cat:'Transitions',name:'Pop In',desc:'Entrée avec rebond d’échelle.',fields:[['Durée',.05,2,.05,.6,'s']]},
 {id:'pop',cat:'Transitions',name:'Pop décalé',desc:'Rebond d’échelle du haut vers le bas de la pile.',fields:[['Durée',.05,2,.05,.25,'s'],['Décalage',0,.4,.01,.06,'s'],['Échelle de départ',0,100,1,70,'%']]},
 {id:'bump',cat:'Secousses',name:'Bump',desc:'Impulsion verticale amortie.',fields:[['Durée',.1,2,.05,.5,'s'],['Amplitude',0,160,1,55,'px'],['Oscillations',1,6,1,2,'']]},
 {id:'fade',cat:'Expressions',name:'Fondu automatique',desc:'Fondus liés au début et à la fin de chaque calque.',fields:[['Entrée',0,2,.05,.25,'s'],['Sortie',0,2,.05,.25,'s']]}
];
const $=id=>document.getElementById(id), cep=window.__adobe_cep__, connected=!!(cep&&cep.evalScript), cats=['Courbes','Texte','Transitions','Secousses','Expressions','Favoris'];
const vals={};
presets.forEach(function(preset){vals[preset.id]=preset.fields.map(function(field){return field[4];});});
function clear(node){while(node.firstChild)node.removeChild(node.firstChild);}
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
let paused=motionPreference.matches, previewFrame=0, previewWait=0, previewTime=0;
function stopPreview(){cancelAnimationFrame(previewFrame);clearTimeout(previewWait);}
function load(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch(e){return fallback}}
function save(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch(e){}}
let p=presets[1],cat=p.cat,dir=0,favorites=load('motionlab.favorites',[]),seq=0,busy=false,canApply=false,replyToken=0;
if(load('motionlab.light',false))document.body.classList.add('light');
function button(text,fn,selected){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;if(selected!==undefined)b.setAttribute('aria-pressed',String(selected));return b}
function plist(){return presets.filter(item=>cat==='Favoris'?favorites.includes(item.id):item.cat===cat)}
const transitionGroups=[
 ['Transitions',[['Pop In','Entrée avec rebond d’échelle.','pop-single'],['Zoom','Variation rapide d’échelle.'],['Whip Pan','Glissement rapide avec flou.'],['Spin In','Entrée en rotation.'],['Blur','Transition par le flou.'],['Iris','Ouverture circulaire.']]],
 ['Stagger',[['Rise','Montée et fondu en séquence.'],['Drop','Chute et rebond en séquence.'],['Pop décalé','Rebond d’échelle en séquence.','pop'],['Slide','Glissement en séquence.'],['Fade','Fondu en séquence.']]],
 ['Carousel',[['Carousel','Déplacement des calques en boucle.']]]
];
function renderCatalog(list){
 const rail=$('catalog'), previous=rail.querySelector('.catalog-scroll'), offset=previous&&previous.getAttribute('data-category')===cat?previous.scrollTop:0;
 clear(rail);
 const heading=document.createElement('div'),count=document.createElement('span'),scroller=document.createElement('div');
 heading.className='catalog-head';heading.textContent=cat;count.textContent=cat==='Transitions'?'2 / 12':String(list.length);if(cat==='Transitions')count.title='2 outils disponibles sur 12 entrées';heading.appendChild(count);rail.appendChild(heading);
 scroller.className='catalog-scroll';scroller.setAttribute('data-category',cat);rail.appendChild(scroller);
 function row(name,desc,item){
   const b=button(name,function(){if(item&&p!==item){p=item;render();}},p===item&&!!item);
   const sub=document.createElement('small');sub.textContent=desc;b.appendChild(sub);
   if(item)b.setAttribute('data-focus',item.id);else {b.disabled=true;b.className='planned';b.title='Non implémenté dans cette version';const hint=document.createElement('span');hint.className='sr-only';hint.textContent=' — non implémenté';b.appendChild(hint);}
   scroller.appendChild(b);
 }
 if(cat==='Transitions')transitionGroups.forEach(group=>{const title=document.createElement('div');title.className='catalog-group';title.textContent=group[0];scroller.appendChild(title);group[1].forEach(entry=>row(entry[0],entry[1],list.filter(item=>item.id===entry[2])[0]));});
 else list.forEach(item=>row(item.name,item.desc,item));
 scroller.scrollTop=offset;
}
function render(){
 const focus=document.activeElement, key=focus&&focus.getAttribute('data-focus');
 clear($('tabs'));cats.forEach(c=>{const b=button(c,()=>{if(cat!==c){cat=c;p=plist()[0]||null;render()}},c===cat);b.setAttribute('data-focus','tab-'+c);$('tabs').appendChild(b)});
 renderCatalog(plist());
 $('name').textContent=p?p.name:'Aucun favori';$('desc').textContent=p?p.desc:'Ajoute un preset avec l’étoile.';$('notice').textContent='';clear($('settings'));clear($('sample'));
 canApply=false;$('apply').disabled=true;$('favorite').disabled=!p;$('replay').disabled=!p;$('pause').disabled=!p;$('settings').hidden=!p;
 if(!p){stopPreview();seq++;updateSelection();return}
 $('favorite').textContent=favorites.indexOf(p.id)!==-1?'★':'☆';$('favorite').setAttribute('aria-pressed',String(favorites.indexOf(p.id)!==-1));$('favorite').setAttribute('aria-label',favorites.indexOf(p.id)!==-1?'Retirer des favoris':'Ajouter aux favoris');
 if(['reveal','slide','rotate'].indexOf(p.id)!==-1){const row=document.createElement('div'), label=document.createElement('span'), group=document.createElement('div');row.className='direction';label.textContent='Direction';group.className='tools';[0,1].forEach(n=>{const b=button(n?'Sortie':'Entrée',()=>{dir=n;render()},dir===n);b.setAttribute('data-focus','direction-'+n);group.appendChild(b)});row.appendChild(label);row.appendChild(group);$('settings').appendChild(row)}
 p.fields.forEach(function(field,i){
   const label=field[0],unit=field[5],l=document.createElement('label'),head=document.createElement('span'),txt=document.createElement('span'),reading=document.createElement('span'),value=document.createElement('output'),suffix=document.createElement('span'),input=document.createElement('input');
   head.className='setting-head';reading.className='reading';suffix.className='unit';txt.textContent=label;suffix.textContent=unit;reading.appendChild(value);if(unit)reading.appendChild(suffix);head.appendChild(txt);head.appendChild(reading);
   input.type='range';input.setAttribute('aria-label',label);input.min=field[1];input.max=field[2];input.step=field[3];input.value=vals[p.id][i];
   const set=()=>{const n=Number(input.value),text=n.toLocaleString('fr-FR',{minimumFractionDigits:unit==='s'?2:0,maximumFractionDigits:unit==='s'?2:0});value.textContent=text;input.setAttribute('aria-valuetext',text+(unit?' '+unit:''));input.style.setProperty('--fill',100*(n-field[1])/(field[2]-field[1])+'%');};
   set();input.oninput=()=>{vals[p.id][i]=Number(input.value);set();play()};l.appendChild(head);l.appendChild(input);$('settings').appendChild(l);
 });
 $('sample').className=p.id;
 if(p.id==='slide'||p.id==='rotate'){for(const letter of 'MotionLab'){const span=document.createElement('span');span.textContent=letter;$('sample').appendChild(span);}}
 else if(p.id==='ease'){
   const graph='<svg viewBox="0 0 360 200" role="img" aria-label="Courbe Standard : progression en fonction du temps"><path class="grid" d="M22 22H338V178H22Z M22 61H338 M22 100H338 M22 139H338 M101 22V178 M180 22V178 M259 22V178"/><path class="handles" d="M22 178H148.4 M85.2 22H338"/><path class="curve" d="M22 178 C148.4 178 85.2 22 338 22"/><circle class="endpoint" cx="22" cy="178" r="3"/><circle class="endpoint" cx="338" cy="22" r="3"/><circle class="handle" cx="148.4" cy="178" r="5"/><circle class="handle" cx="85.2" cy="22" r="5"/><circle class="playhead" cx="22" cy="178" r="4"/></svg>';
   $('sample').innerHTML=graph;
   const code=document.createElement('code');code.className='curve-code';code.textContent='cubic-bezier(0.4, 0, 0.2, 1)';$('settings').appendChild(code);
 }
 else if(p.id==='pop'||p.id==='pop-single')for(let i=0;i<(p.id==='pop'?3:1);i++)$('sample').appendChild(document.createElement('i'));else $('sample').textContent=p.id==='reveal'?'MotionLab':p.id==='bump'?'Bump':'Fondu';
 if(!motionPreference.matches && typeof $('settings').animate==='function'){$('settings').animate([{opacity:.55},{opacity:1}],{duration:160});}
 play();updateSelection();if(key){const nodes=document.querySelectorAll('[data-focus]');for(let i=0;i<nodes.length;i++)if(nodes[i].getAttribute('data-focus')===key){nodes[i].focus();break}}
}
const clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function play(resume){
 stopPreview();if(!p)return;$('sample').removeAttribute('style');
 const id=p.id,a=vals[id][0],b=id==='pop-single'?0:vals[id][1],c=id==='pop-single'?55:vals[id][2],ticket=++seq, el=$('sample');
 const end=id==='ease'?1.1:['reveal','slide','rotate','bump'].indexOf(id)!==-1?a:id==='fade'?a+b+.85:a+2*b;
 const rest=id==='pop'?1500:id==='reveal'&&!dir?1300:750;
 const toggle=$('pause');toggle.textContent=paused?'Lire':'Pause';toggle.setAttribute('aria-label',paused?'Relancer la boucle d’aperçu':'Mettre l’aperçu en pause');
 function paint(t){
   if(id==='ease'){
     const x=clamp(t/1.1);let lo=0,hi=1;
     for(let i=0;i<16;i++){const m=(lo+hi)/2,j=1-m,at=1.2*j*j*m+.6*j*m*m+m*m*m;if(at<x)lo=m;else hi=m;}
     const dot=el.querySelector('.playhead');dot.setAttribute('cx',22+316*x);dot.setAttribute('cy',178-156*smooth((lo+hi)/2));
   }
   if(id==='slide'||id==='rotate'){const q=dir?1-clamp(t/a):clamp(t/a);for(let i=0;i<el.children.length;i++){const u=clamp((q-.4*i/Math.max(1,el.children.length-1))/.6),v=1-smooth(u),span=el.children[i];span.style.opacity=id==='slide'?1-v:clamp(1-Math.pow(1-u,2)*Math.cos(u*Math.PI*c));span.style.transform=id==='slide'?'translateY('+(v*b)+'px)':'rotate('+(b*Math.pow(1-u,2)*Math.cos(u*Math.PI*c))+'deg)';}}
   if(id==='reveal'){const q=smooth(t/a),w=dir?1-q:q;el.style.opacity=w;el.style.transform='scale('+(c/100+(1-c/100)*w)+')';el.style.filter='blur('+(b*(1-w))+'px)';}
   if(id==='bump'){const u=clamp(t/a),y=Math.sin(u*Math.PI*2*c)*Math.pow(1-u,3)*b;el.style.transform='translateY('+y+'px)';}
   if(id==='fade')el.style.opacity=(a?smooth(t/a):1)*(b?1-smooth((t-a-.85)/b):1);
   if(id==='pop'||id==='pop-single')for(let i=0;i<el.children.length;i++){const q=(t-i*b)/a;const k=q<=.65?c/100+(1.08-c/100)*smooth(q/.65):1.08-.08*smooth((q-.65)/.35);el.children[i].style.transform='scale('+k+')';}
 }
 function cycle(from){
   if(ticket!==seq||paused||document.hidden)return;
   const start=performance.now()-from*1000;paint(from);
   function tick(now){if(ticket!==seq||paused||document.hidden)return;previewTime=Math.min(end,(now-start)/1000);paint(previewTime);if(previewTime<end)previewFrame=requestAnimationFrame(tick);else previewWait=setTimeout(function(){cycle(0);},rest);}
   previewFrame=requestAnimationFrame(tick);
 }
 if(resume!==true)previewTime=0;
 if(paused){if(resume===true)paint(previewTime);else paint(id==='pop'||id==='pop-single'?end:id==='fade'?a:dir?0:end);return;}
 cycle(previewTime<end?previewTime:0);
}
function invoke(code,callback){try{cep.evalScript(code,callback)}catch(e){callback('EvalScript error.')}}
function updateSelection(){const token=++replyToken;if(!connected||!p){canApply=false;$('apply').disabled=true;$('selection').textContent=connected?'Aucun preset sélectionné':'Mode démo · Ouvre le panneau dans After Effects pour appliquer';return}const id=p.id;invoke('MotionLabCEP.selection('+JSON.stringify(id==='pop-single'?'pop':id)+')',msg=>{if(token!==replyToken)return;const parts=String(msg).split('|');canApply=parts[0]==='1';$('selection').textContent=parts.length>1?parts.slice(1).join('|'):'Pont After Effects indisponible';$('apply').disabled=busy||!canApply})}
$('apply').onclick=()=>{if(!p||busy||!canApply)return;const id=p.id;const v=vals[id],args=[id==='pop-single'?'pop':id,v[0]||0,v[1]||0,id==='slide'?1:id==='pop-single'?55:v[2]||0,dir].map(x=>JSON.stringify(x)).join(',');busy=true;$('apply').disabled=true;$('apply').textContent='Application…';invoke('MotionLabCEP.apply('+args+')',msg=>{busy=false;$('apply').textContent='Appliquer';$('notice').textContent=String(msg);updateSelection()})};
$('replay').onclick=function(){paused=false;play();};
$('pause').onclick=function(){if(!p)return;paused=!paused;play(true);};
if(motionPreference.addListener)motionPreference.addListener(function(event){if(event.matches){paused=true;play();}});
document.addEventListener('visibilitychange',function(){if(document.hidden)stopPreview();else if(!paused)play(true);});$('favorite').onclick=()=>{if(!p)return;favorites=favorites.includes(p.id)?favorites.filter(id=>id!==p.id):favorites.concat(p.id);save('motionlab.favorites',favorites);if(cat==='Favoris')p=plist()[0]||null;render()};$('theme').onclick=()=>{document.body.classList.toggle('light');save('motionlab.light',document.body.classList.contains('light'))};render();window.motionlabBooted=true;if(connected)setInterval(updateSelection,1000);
}());
