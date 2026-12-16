(function () {
'use strict';
const presets=[
 {id:'ease',cat:'Easing',name:'Standard',desc:'Gradual acceleration and a long ease-out.',fields:[]},
 {id:'reveal',cat:'Text',name:'Soft Reveal',desc:'Scale, opacity, and blur on a text layer.',fields:[['Duration',.1,3,.05,.8,'s'],['Preview Blur',0,40,1,12,'px'],['Start Scale',10,100,1,60,'%']]},
 {id:'slide',cat:'Text',name:'Slide',desc:'Vertical slide, letter by letter.',fields:[['Duration',.2,3,.05,.8,'s'],['Distance',0,200,1,70,'px']]},
 {id:'rotate',cat:'Text',name:'Bounce Rotate',desc:'Damped rotation, letter by letter.',fields:[['Duration',.2,3,.05,.9,'s'],['Angle',0,180,1,45,'°'],['Bounce',1,5,1,3,'']]},
 {id:'pop-single',cat:'Transitions',name:'Pop In',desc:'Spring scale entrance.',fields:[['Duration',.05,2,.05,.6,'s']]},
 {id:'pop',cat:'Transitions',name:'Staggered Pop',desc:'Scale bounce from top to bottom of the layer stack.',fields:[['Duration',.05,2,.05,.25,'s'],['Stagger',0,.4,.01,.06,'s'],['Start Scale',0,100,1,70,'%']]},
 {id:'bump',cat:'Shakes',name:'Bump',desc:'Damped vertical hit.',fields:[['Duration',.1,2,.05,.5,'s'],['Amplitude',0,160,1,55,'px'],['Oscillations',1,6,1,2,'']]},
 {id:'breathe',cat:'Expressions',name:'Breathe',desc:'Soft, looping scale pulse.',fields:[['Amount',0,30,1,6,'%'],['Speed',.25,2,.05,.6,'Hz']]},
 {id:'hover',cat:'Expressions',name:'Hover Float',desc:'Gentle, looping vertical float.',fields:[['Amplitude',0,80,1,16,'px'],['Speed',.25,2,.05,.5,'Hz']]},
 {id:'fade',cat:'Expressions',name:'Auto-Fade',desc:'Fades at the start and end of each layer.',fields:[['In',0,2,.05,.25,'s'],['Out',0,2,.05,.25,'s']]}
];
const $=id=>document.getElementById(id), cep=window.__adobe_cep__, connected=!!(cep&&cep.evalScript), cats=['Easing','Text','Transitions','Glass','Styles','Shakes','Expressions','Favorites'];
ML13.rows.forEach(function(r){presets.push(r);});
const liquid=presets.filter(item=>item.id==='ml-liquid-glass')[0];
liquid.desc='Rounded frosted card with a colored rim. No refraction.';
liquid.fields=[['Width',120,1200,1,792,'px'],['Height',80,800,1,388,'px'],['Corner Radius',0,400,1,150,'px'],['Frost Blur',0,100,1,28,'px'],['Glow',0,100,1,55,'%']];
let liquidColor='#fff8eb';
function actionLabel(){return p&&p.id==='ml-liquid-glass'?'Insert':'Apply';}
const vals={};
presets.forEach(function(preset){vals[preset.id]=preset.fields.map(function(field){return field[4];});});
function clear(node){while(node.firstChild)node.removeChild(node.firstChild);}
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
let paused=motionPreference.matches, previewFrame=0, previewWait=0, previewTime=0;
function stopPreview(){cancelAnimationFrame(previewFrame);clearTimeout(previewWait);}
function load(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch(e){return fallback}}
function save(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch(e){}}
let p=presets[1],cat=p.cat,dir=0,favorites=load('motionlab.favorites',[]),seq=0,busy=false,canApply=false,replyToken=0;
const prefDefaults={mode:'system',palette:'studio',density:'comfortable',motion:'system',parity:true};
const prefKey='motionlab.preferences.v1', scheme=window.matchMedia('(prefers-color-scheme: light)');
let prefs=Object.assign({},prefDefaults,{mode:load('motionlab.light',false)?'light':'system'},load(prefKey,{}));
function syncPreferences(){
 const body=document.body;
 body.classList.toggle('light',prefs.mode==='light'||(prefs.mode==='system'&&scheme.matches));
 body.dataset.palette=prefs.palette;body.dataset.density=prefs.density;
 paused=motionPreference.matches||prefs.motion==='still';
 body.classList.toggle('still-previews',paused);
 $('parity').hidden=!p||!prefs.parity;
}
function initPreferences(){
 const dialog=$('preferences'), trigger=$('theme');
 const parity=$('prefs-parity'), radios=Array.from(dialog.querySelectorAll('input[type="radio"]'));
 function accentName(){const active=radios.find(input=>input.name==='palette'&&input.checked);$('prefs-accent-name').textContent=active?active.parentElement.title:'';}
 function fill(){parity.checked=prefs.parity;radios.forEach(input=>{input.checked=input.value===prefs[input.name];});accentName();}
 function update(){const wasPaused=paused;save(prefKey,prefs);syncPreferences();accentName();if(paused!==wasPaused)play();}
 parity.onchange=()=>{prefs.parity=parity.checked;update();};
 radios.forEach(input=>{input.onchange=()=>{if(input.checked){prefs[input.name]=input.value;update();}};});
 $('prefs-reset').onclick=()=>{prefs=Object.assign({},prefDefaults);fill();update();};
 trigger.onclick=()=>{fill();if(!dialog.open)dialog.showModal();};
 dialog.addEventListener('close',()=>trigger.focus());
 if(scheme.addListener)scheme.addListener(syncPreferences);
 syncPreferences();
}
function button(text,fn,selected){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;if(selected!==undefined)b.setAttribute('aria-pressed',String(selected));return b}
function plist(){return presets.filter(item=>cat==='Favorites'?favorites.includes(item.id):item.cat===cat)}
const transitionGroups=[
 ['Transitions',[['Pop In','Spring scale entrance.','pop-single'],['Zoom','Quick scale change.'],['Whip Pan','Fast slide with blur.'],['Spin In','Rotating entrance.'],['Blur','Blur transition.'],['Iris','Circular wipe.']]],
 ['Stagger',[['Rise','Fade up in sequence.'],['Drop','Fall in with a bounce.'],['Staggered Pop','Scale in one by one.','pop'],['Slide','Slide in one by one.'],['Fade','Fade in one by one.']]],
 ['Carousel',[['Carousel','Loop layers around a path.']]]
];
const catalogGroups={
 Easing:[['Easing',[['Standard','','ease'],['Emphasized','Pronounced curve.'],['Decelerated','Gradual deceleration.'],['Accelerated','Gradual acceleration.'],['Spring · Soft','Gentle spring.'],['Spring · Bouncy','Lively spring.'],['Snap','Brief overshoot.'],['Anticipate','Wind-up before motion.'],['Bouncy','Elastic bounce.']]]],
 Text:[['Animate In / Out',[['Soft Reveal','','reveal'],['Slide','','slide'],['Bounce Rotate','','rotate'],['Slide Up','Rise and fade by word.'],['Scale Bounce','Spring scale.'],['Color Scale','Scale and color.'],['Skew Color','Skew and color.'],['Word Stagger','Per-word slide and blur.'],['Letter Stagger','Per-letter slide and scale.'],['Word Bounce','Per-word spring scale.'],['Burst','Scale and blur.'],['Typewriter','Type on letter by letter.'],['Bounce Up','Rise with a bounce.'],['Soft Bounce','Gentle bounce.'],['Iris','Scale and blur reveal.'],['Number Counter','Animated counter.'],['Elastic In','Elastic entrance.'],['Scramble','Scramble and reveal text.']]],['Loops',[['Drift','Continuous drift.'],['Hover','Continuous hover.'],['Wiggle Letters','Oscillating letters.'],['Breathe','Soft pulse.'],['Sway','Swaying motion.'],['Wave','Text wave.']]]],
 Transitions:transitionGroups,
 Glass:[['Glass Effects',[['Liquid Glass','Refractive card.'],['Colored Glass','Tinted glass.'],['Glass Object','Glass effect on an object.']]]],
 Styles:[['Styles',[['Soft Shadow','Soft shadow.'],['Glow','Luminous halo.'],['Hairline','Thin outline.'],['Inner Highlight','Inner highlight.'],['Light Sweep','Sweep of light.'],['Display','Text styling.'],['Chrome','Chrome finish.'],['Liquid Color','Fluid colors.'],['Anamorphic Streak','Light streak.']]]],
 Shakes:[['Shakes',[['Bump','','bump'],['Zoom Punch','Scale punch.'],['Whip','Sideways shake.'],['Slam','Heavy impact.'],['Jitter','Short jitter.']]]],
 Expressions:[['Expressions',[['Auto-Fade','','fade'],['Wiggle','Random variation.'],['Bounce','Bouncy interpolation.'],['Bounce Out','Bounce after the last keyframe.'],['Loop Out','Loop keyframes.'],['Random Seed','Reproducible randomness.'],['Sine Wave','Sine wave motion.'],['Hover Float','','hover'],['Throw','Throw and settle.'],['Breathe','','breathe'],['Flicker','Random flicker.']]]]
};
function statusFor(item){
 if(item.id==='ml-drift')return 'Lite preview matched in motion design; full After Effects result unverified';
 if(['ease','reveal','slide','rotate','pop-single','bump','fade'].indexOf(item.id)!==-1)return 'Lite reference available; parity unverified';
 return 'MotionLab implementation; full AppleFX parity unverified';
}
function renderCatalog(list){
 const rail=$('catalog'), previous=rail.querySelector('.catalog-scroll'), offset=previous&&previous.getAttribute('data-category')===cat?previous.scrollTop:0;
 clear(rail);
 const heading=document.createElement('div'),count=document.createElement('span'),scroller=document.createElement('div');
 const groups=catalogGroups[cat],total=groups?groups.reduce((n,g)=>n+g[1].length,0):list.length;
 heading.className='catalog-head';heading.textContent=cat;count.textContent=groups?list.length+' / '+total:String(total);count.title=list.length+' available out of '+total;heading.appendChild(count);rail.appendChild(heading);
 scroller.className='catalog-scroll';scroller.setAttribute('data-category',cat);rail.appendChild(scroller);
 function row(name,desc,item){
   const b=button(name,function(){if(item&&p!==item){p=item;render();}},p===item&&!!item);
   const sub=document.createElement('small');sub.textContent=desc;b.appendChild(sub);
   if(item)b.setAttribute('data-focus',item.id);else {b.disabled=true;b.className='planned';b.title='Not implemented in this version';const hint=document.createElement('span');hint.className='sr-only';hint.textContent=' — not implemented';b.appendChild(hint);}
   const wrapper=document.createElement('div');wrapper.className='preset-row';wrapper.appendChild(b);
   if(item){
     const starred=favorites.indexOf(item.id)!==-1;
     const star=button(starred?'★':'☆',function(){
       favorites=starred?favorites.filter(id=>id!==item.id):favorites.concat(item.id);
       save('motionlab.favorites',favorites);
       if(cat==='Favorites' && p===item)p=plist()[0]||null;
       render();
       if(cat==='Favorites' && starred){const active=$('catalog').querySelector('[aria-pressed="true"]');if(active)active.focus();else $('tabs').lastElementChild.focus();}
     },starred);
     star.className='preset-star';star.title=starred?'Remove from Favorites':'Add to Favorites';star.setAttribute('aria-label',star.title+': '+name);star.setAttribute('data-focus','favorite-'+item.id);wrapper.appendChild(star);
   }
   if(item){const badge=document.createElement('span');badge.className='preset-status';badge.textContent='!';badge.title=statusFor(item);badge.setAttribute('aria-hidden','true');wrapper.appendChild(badge);b.setAttribute('aria-label',name+' — '+statusFor(item));}
   scroller.appendChild(wrapper);
 }
 if(groups)groups.forEach(group=>{const title=document.createElement('div');title.className='catalog-group';title.textContent=group[0];scroller.appendChild(title);group[1].forEach(entry=>{const item=list.filter(preset=>entry[2]?preset.id===entry[2]:preset.name===entry[0])[0];row(entry[0],item?item.desc:entry[1],item);});});
 else list.forEach(item=>row(item.name,item.desc,item));
 const filter=document.createElement('input'), empty=document.createElement('p');
 filter.type='search';filter.className='catalog-filter';filter.placeholder='Find a preset…';filter.setAttribute('aria-label','Find a preset in '+cat);filter.value=catalogQueries[cat]||'';
 empty.className='catalog-empty';empty.setAttribute('role','status');scroller.appendChild(empty);rail.insertBefore(filter,scroller);
 function filterRows(){
   const query=filter.value.trim().toLowerCase();catalogQueries[cat]=filter.value;
   let group=null,visible=0;
   Array.prototype.forEach.call(scroller.children,function(node){
     if(node.className==='catalog-group'){group=node;group.hidden=true;return;}
     if(node.className!=='preset-row')return;
     node.hidden=node.firstElementChild.textContent.toLowerCase().indexOf(query)===-1;
     if(!node.hidden){visible++;if(group)group.hidden=false;}
   });
   empty.hidden=!query||visible>0;empty.textContent=empty.hidden?'':'No matching presets.';
 }
 filter.oninput=filterRows;filterRows();scroller.scrollTop=offset;
}
const catalogQueries=Object.create(null);
function render(){
 const focus=document.activeElement, key=focus&&focus.getAttribute('data-focus');
 const icons={
   Easing:'<path d="M3 19C9 19 9 5 21 5"/>',
   Text:'<path d="m2 18 5-12 5 12M4 13h6m11 5v-6a3 3 0 0 0-5-2m5 4c-4-2-7 1-5 3 1 1 4 1 5-1"/>',
   Transitions:'<rect x="3" y="6" width="12" height="12" rx="2"/><rect x="9" y="6" width="12" height="12" rx="2"/>',
   Glass:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 13 5-5m-2 8 5-5"/>',
   Styles:'<path d="m10 3 2 5 5 2-5 2-2 5-2-5-5-2 5-2Zm8 11 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
   Shakes:'<path d="M2 12h5l2-6 4 12 3-9 2 3h4"/>',
   Expressions:'<path d="m9 6-6 6 6 6m6-12 6 6-6 6"/>',
   Favorites:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>'
 };
 clear($('tabs'));cats.forEach(c=>{const b=button('',()=>{if(cat!==c){cat=c;p=plist()[0]||null;render()}},c===cat);b.setAttribute('data-focus','tab-'+c);b.setAttribute('aria-label',c);b.title=c;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+icons[c]+'</svg>';$('tabs').appendChild(b)});
 renderCatalog(plist());
 $('parity').hidden=!p||!prefs.parity;$('parity').title=p?statusFor(p):'';
 $('name').textContent=p?p.name:cat==='Favorites'?'No favorites yet':cat;$('desc').textContent=p?p.desc:cat==='Favorites'?'Use the star beside a preset to add it here.':'Locked presets are not implemented yet.';$('notice').textContent='';clear($('settings'));clear($('sample'));
 canApply=false;$('apply').disabled=true;if(!busy)$('apply').textContent=actionLabel();$('settings').hidden=!p;$('inspector').hidden=!p;
 const reset=$('reset-settings');reset.setAttribute('data-focus','reset-settings');reset.hidden=!p||(!p.fields.length&&p!==liquid);
 reset.onclick=function(){if(!p)return;vals[p.id]=p.fields.map(field=>field[4]);dir=0;if(p===liquid)liquidColor='#fff8eb';render();};
 if(!p){stopPreview();seq++;updateSelection();return}
 if(['reveal','slide','rotate','ml-word-stagger'].indexOf(p.id)!==-1){const row=document.createElement('div'), label=document.createElement('span'), group=document.createElement('div');row.className='direction';label.textContent='Direction';group.className='tools';[0,1].forEach(n=>{const b=button(n?'Out':'In',()=>{dir=n;render()},dir===n);b.setAttribute('data-focus','direction-'+n);group.appendChild(b)});row.appendChild(label);row.appendChild(group);$('settings').appendChild(row)}
 p.fields.forEach(function(field,i){
   const label=field[0],unit=field[5],l=document.createElement('label'),head=document.createElement('span'),txt=document.createElement('span'),reading=document.createElement('span'),value=document.createElement('output'),suffix=document.createElement('span'),input=document.createElement('input');
   head.className='setting-head';reading.className='reading';suffix.className='unit';txt.textContent=label;suffix.textContent=unit;reading.appendChild(value);if(unit)reading.appendChild(suffix);head.appendChild(txt);head.appendChild(reading);
   input.type='range';input.setAttribute('aria-label',label);input.min=field[1];input.max=field[2];input.step=field[3];input.value=vals[p.id][i];
   const set=()=>{const n=Number(input.value),text=n.toLocaleString('en-US',{minimumFractionDigits:(unit==='s'||unit==='Hz'||unit==='×'||field[3]<1)?2:0,maximumFractionDigits:(unit==='s'||unit==='Hz'||unit==='×'||field[3]<1)?2:0});value.textContent=text;input.setAttribute('aria-valuetext',text+(unit?' '+unit:''));input.style.setProperty('--fill',100*(n-field[1])/(field[2]-field[1])+'%');};
   set();input.oninput=()=>{vals[p.id][i]=Number(input.value);set();play()};l.appendChild(head);l.appendChild(input);$('settings').appendChild(l);
 });
 if(p===liquid){
   const row=document.createElement('label'),color=document.createElement('input'),note=document.createElement('p');
   row.className='setting-head glass-color';row.textContent='Glow Color';color.type='color';color.value=liquidColor;color.setAttribute('aria-label','Glow Color');
   color.oninput=function(){liquidColor=color.value;play();};row.appendChild(color);$('settings').appendChild(row);
   note.className='glass-note';note.textContent='Glass Strength and Glass Height are unavailable: this effect does not refract the background.';$('settings').appendChild(note);
 }
 $('sample').className=p.id+(p.id==='pop'||p.id==='pop-single'||p.id==='bump'?' scenic-preview':'');
 if(ML13.get(p.id))buildLibraryPreview(p);
 else if(p.id==='slide'||p.id==='rotate'){for(const letter of 'MotionLab'){const span=document.createElement('span');span.textContent=letter;$('sample').appendChild(span);}}
 else if(p.id==='ease'){
   const graph='<svg viewBox="0 0 360 200" role="img" aria-label="Standard curve: progress over time"><path class="grid" d="M22 22H338V178H22Z M22 61H338 M22 100H338 M22 139H338 M101 22V178 M180 22V178 M259 22V178"/><path class="handles" d="M22 178H148.4 M85.2 22H338"/><path class="curve" d="M22 178 C148.4 178 85.2 22 338 22"/><circle class="endpoint" cx="22" cy="178" r="3"/><circle class="endpoint" cx="338" cy="22" r="3"/><circle class="handle" cx="148.4" cy="178" r="5"/><circle class="handle" cx="85.2" cy="22" r="5"/><circle class="playhead" cx="22" cy="178" r="4"/></svg>';
   $('sample').innerHTML=graph;
   const code=document.createElement('code');code.className='curve-code';code.textContent='cubic-bezier(0.4, 0, 0.2, 1)';$('settings').appendChild(code);
 }
 else if(p.id==='breathe'||p.id==='hover'){
   $('sample').classList.add('scenic-preview');
   $('sample').appendChild(document.createElement('i'));
 }
 else if(p.id==='pop'||p.id==='pop-single')for(let i=0;i<(p.id==='pop'?3:1);i++)$('sample').appendChild(document.createElement('i'));else $('sample').textContent=p.id==='reveal'?'MotionLab':p.id==='bump'?'Bump':'Fade';
 if(!motionPreference.matches && typeof $('settings').animate==='function'){$('settings').animate([{opacity:.55},{opacity:1}],{duration:160});}
 play();updateSelection();if(key){const nodes=document.querySelectorAll('[data-focus]');for(let i=0;i<nodes.length;i++)if(nodes[i].getAttribute('data-focus')===key){nodes[i].focus();break}}
}
const clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function play(resume){
 stopPreview();if(!p)return;$('sample').removeAttribute('style');
 if(ML13.get(p.id)){playLibrary(p);return;}
 const id=p.id,a=vals[id][0],b=id==='pop-single'?0:vals[id][1],c=id==='pop-single'?0:vals[id][2],ticket=++seq, el=$('sample');
 const continuous=id==='breathe'||id==='hover';
 const end=continuous?1/b:id==='ease'?1.1:['reveal','slide','rotate','bump'].indexOf(id)!==-1?a:id==='fade'?a+b+.85:a+2*b;
 const rest=id==='pop'?1500:id==='reveal'&&!dir?1300:750;
 function paint(t){
   if(continuous){const wave=Math.sin(t*b*Math.PI*2);el.style.transform=id==='hover'?'translateY('+(a*wave)+'px)':'scale('+(1+a*wave/100)+')';}
   if(id==='ease'){
     const x=clamp(t/1.1);let lo=0,hi=1;
     for(let i=0;i<16;i++){const m=(lo+hi)/2,j=1-m,at=1.2*j*j*m+.6*j*m*m+m*m*m;if(at<x)lo=m;else hi=m;}
     const dot=el.querySelector('.playhead');dot.setAttribute('cx',22+316*x);dot.setAttribute('cy',178-156*smooth((lo+hi)/2));
   }
   if(id==='rotate'){const k=.8/Math.max(.15,a),fr=2.5*c/3*k,dc=6*k,fd=Math.min(.3,a*.45),n=el.children.length,step=1.8/30;for(let i=0;i<n;i++){const span=el.children[i],tt=dir?Math.max(0,a-t):t,tc=Math.max(0,tt-(dir?n-1-i:i)*step),amt=Math.max(-.95,Math.min(1.5,Math.exp(-dc*tc)*Math.cos(fr*2*Math.PI*tc)));span.style.transformOrigin='50% 100%';span.style.opacity=clamp((tc-1/30)/fd);span.style.transform='rotate('+(b*amt)+'deg)';}}
   else if(id==='slide'||id==='rotate'){const q=dir?1-clamp(t/a):clamp(t/a);for(let i=0;i<el.children.length;i++){const u=clamp((q-.4*i/Math.max(1,el.children.length-1))/.6),v=1-smooth(u),span=el.children[i];span.style.opacity=id==='slide'?1-v:clamp(1-Math.pow(1-u,2)*Math.cos(u*Math.PI*c));span.style.transform=id==='slide'?'translateY('+(v*b)+'px)':'rotate('+(b*Math.pow(1-u,2)*Math.cos(u*Math.PI*c))+'deg)';}}
   if(id==='reveal'){const q=smooth(t/a),w=dir?1-q:q;el.style.opacity=w;el.style.transform='scale('+(c/100+(1-c/100)*w)+')';el.style.filter='blur('+(b*(1-w))+'px)';}
   if(id==='bump'){const u=clamp(t/a),y=Math.sin(u*Math.PI*2*c)*Math.pow(1-u,3)*b;el.style.transform='translateY('+y+'px)';}
   if(id==='fade')el.style.opacity=(a?smooth(t/a):1)*(b?1-smooth((t-a-.85)/b):1);
   if(id==='pop'||id==='pop-single')for(let i=0;i<el.children.length;i++){const q=(t-i*b)/a, peak=id==='pop-single'?.6:.65;const k=q<=peak?c/100+(1.08-c/100)*smooth(q/peak):1.08-.08*smooth((q-peak)/(1-peak));if(id==='pop-single')el.children[i].style.opacity=smooth(q*2);el.children[i].style.transform='scale('+k+')';}
 }
 function cycle(from){
   if(ticket!==seq||paused||document.hidden)return;
   const start=performance.now()-from*1000;paint(from);
   function tick(now){if(ticket!==seq||paused||document.hidden)return;previewTime=Math.min(end,(now-start)/1000);paint(previewTime);if(previewTime<end)previewFrame=requestAnimationFrame(tick);else if(continuous)cycle(((now-start)/1000)%end);else previewWait=setTimeout(function(){cycle(0);},rest);}
   previewFrame=requestAnimationFrame(tick);
 }
 if(resume!==true)previewTime=0;
 if(paused){if(resume===true)paint(previewTime);else paint(continuous?0:id==='pop'||id==='pop-single'?end:id==='fade'?a:dir?0:end);return;}
 cycle(previewTime<end?previewTime:0);
}
function buildLibraryPreview(r){
 const el=$('sample');el.className='library-preview';
 el.removeAttribute('data-style');
 if(r.cat==='Transitions'||r.cat==='Shakes'||r.cat==='Expressions')el.classList.add('scenic-preview');
 if(r.cat==='Transitions')el.classList.add('preview-transition');
 if(r.cat==='Styles'){buildStylePreview(el,r);return;}
 if(r.extra==='glass-object')el.classList.add('scenic-preview','style-preview');
 if(r.mode==='curve'){
   const v=r.extra,x=22,y=114,w=316,h=68;
   el.innerHTML='<svg viewBox="0 0 360 160" role="img" aria-label="Bézier curve"><path class="grid" d="M22 22H338V138H22Z M22 52H338 M22 82H338 M22 112H338 M101 22V138 M180 22V138 M259 22V138"/><path class="curve" d="M'+x+' '+y+' C'+(x+w*v[0])+' '+(y-h*v[1])+' '+(x+w*v[2])+' '+(y-h*v[3])+' '+(x+w)+' '+(y-h)+'"/></svg>';
   const code=document.createElement('code');code.className='curve-code';code.textContent='cubic-bezier('+v.join(', ')+')';$('settings').appendChild(code);
 }else if(r.cat==='Text'){
   if(r.mode==='word'){
     el.classList.add('word-preview');
     for(const word of ['Motion','in','Focus']){const span=document.createElement('span');span.textContent=word;el.appendChild(span);}
   }else if(r.mode==='text'||r.mode==='text-loop'){for(const letter of 'MotionLab'){const span=document.createElement('span');span.textContent=letter;el.appendChild(span);}}
   else el.textContent='MotionLab';
 }else{
   const n=r.mode==='position-fade'||r.extra==='stagger'||r.extra==='orbit'?3:1;
   if(r.extra==='hairline'){
     el.classList.remove('scenic-preview','style-preview');
     el.classList.add('hairline-preview');
     const card=document.createElement('span');card.className='hairline-card';card.textContent='Hairline';el.appendChild(card);
   }else for(let i=0;i<n;i++)el.appendChild(document.createElement('i'));
   if(r.mode==='glass'){
     el.classList.add('glass-study','liquid-preview');
     const card=document.createElement('div'),title=document.createElement('span'),size=document.createElement('small');
     card.className='liquid-card';title.textContent=r.name;size.textContent='480 × 240';
     card.appendChild(title);card.appendChild(size);el.replaceChild(card,el.firstChild);
   }
 }
}
function buildStylePreview(el,r){
 const kind=r.mode==='shadow'||r.mode==='glow'?r.mode:r.extra;
 el.classList.add('styles-stage');el.setAttribute('data-style',kind);
 const art=document.createElement('span');art.className='style-art';
 const label=document.createElement('span');label.className='style-label';
 label.textContent=kind==='liquid-color'||kind==='chrome'||kind==='display'?'MotionLab':r.name;
 art.appendChild(label);el.appendChild(art);
}
function playStylePreview(el,r,a,b,c){
 const kind=el.getAttribute('data-style'),art=el.querySelector('.style-art');if(!art)return;
 const set=(name,value)=>art.style.setProperty('--'+name,value);
 if(kind==='shadow'){set('shadow-y',Math.min(48,a)+'px');set('shadow-blur',Math.min(100,b)+'px');set('shadow-alpha',c/100);}
 if(kind==='glow'){set('glow-radius',Math.min(a,105)+'px');set('glow-alpha',1-Math.exp(-b));}
 if(kind==='hairline')set('line',a+'px');
 if(kind==='inner'||kind==='chrome')set('edge',a+'px');
 if(kind==='display')set('tracking',a/1000+'em');
 if(kind==='streak'){set('beam-width',(18+42*clamp(a/200))+'%');set('beam-alpha',1-Math.exp(-b));}
 if(kind==='sweep'){set('sweep-duration',a+'s');set('sweep-width',Math.min(85,10+b*.36)+'%');}
 if(kind==='liquid-color')set('color-duration',Math.max(1.2,2/Math.max(.25,a))+'s');
}
function playLibrary(r){
 const el=$('sample'),v=vals[r.id],a=v[0]||0,b=v[1]||0,c=v[2]||0,m=r.mode,k=r.extra,ticket=++seq;
 if(m==='curve')return;
 if(r.cat==='Styles'){playStylePreview(el,r,a,b,c);return;}
 if(r===liquid){
   const w=v[0],h=v[1],card=el.querySelector('.liquid-card');
   const scale=Math.min(el.clientWidth/1800,el.clientHeight/525,.86*el.clientWidth/w,.86*el.clientHeight/h);
   card.style.width=w*scale+'px';card.style.height=h*scale+'px';card.style.maxWidth='none';card.style.aspectRatio='auto';
   card.style.borderRadius=Math.min(v[2],w/2,h/2)*scale+'px';card.lastChild.textContent=w+' × '+h;
   el.style.setProperty('--frost',v[3]*scale+'px');el.style.setProperty('--tint','.18');
   const rgb=[1,3,5].map(i=>parseInt(liquidColor.slice(i,i+2),16)).join(',');
   card.style.borderColor='rgba('+rgb+','+v[4]/100+')';
   card.style.boxShadow='0 12px 25px #46466033, inset 0 0 '+(3+v[4]/4)+'px rgba('+rgb+','+v[4]/230+')';
   return;
 }
 const continuous=r.cat==='Expressions'||k==='liquid-color'||m==='drift'||m==='text-loop'||k==='orbit'||String(k).indexOf('sine-')===0;
 function paint(t){
   const u=clamp(t/Math.max(.1,a)),w=Math.sin(t*b*2*Math.PI),hit=Math.sin(u*Math.PI*2*c)*Math.pow(1-u,3);
   if(m==='drift'){
     const hz=Math.max(1,Math.round(b*2))/4,z=(f,p)=>Math.sin(t*f*Math.PI*2+p),amp=Math.min(a,60)*.7;
     const x=amp*(.62*z(hz,.7)+.38*z(hz+.25,2.1)),y=amp*(.62*z(hz,3.9)+.38*z(hz+.25,5.3));
     el.style.transform='translate('+x+'px,'+y+'px) scale('+(1+.03*z(hz,1.4))+') rotate('+(1.6*z(hz,4.6))+'deg)';
   }else if(m==='pack'){
     const n=el.firstChild;if(!n)return;
     if(k==='whip-pan'){n.style.transform='translateX('+(-Math.min(b,180)*Math.pow(1-u,3))+'px)';n.style.filter='blur('+(c*.25*Math.pow(1-u,3))+'px)';}
     else if(k==='iris')n.style.clipPath='circle('+(u*72)+'% at center)';
     else if(k==='glass-object')n.style.background='linear-gradient(140deg,#d9f4ff99,#9dc5ff26)';
     else if(k==='hairline')n.style.setProperty('--hairline-width',Math.max(.5,a)+'px');
     else if(k==='display'){n.textContent='MotionLab';n.style.cssText='width:auto;background:none;font-style:normal;color:var(--ink);';n.style.letterSpacing=(a*.04)+'px';}
     else if(k==='inner')n.style.boxShadow='inset 0 0 '+(a*3)+'px #dcefff';
     else if(k==='sweep')n.style.background='linear-gradient(115deg,#314064 '+(u*130-30)+'%,#dfedff '+(u*130-15)+'%,#314064 '+(u*130)+'%)';
     else if(k==='chrome')n.style.background='linear-gradient(#fbfdff,#7c91ac 46%,#273750 50%,#95b3d4)';
     else if(k==='liquid-color')n.style.background='linear-gradient('+(125+35*Math.sin(t*a*6.283))+'deg,#5945ee,#ff6597)';
     else if(k==='streak')n.style.boxShadow='0 0 '+a*.35+'px rgba(106,185,255,'+Math.min(1,b)+')';
   }else if(m==='text'||m==='text-loop'||m==='word')for(let i=0;i<el.children.length;i++){
     const n=el.children[i],phase=k==='word-rise'&&dir?1-u:u,q=clamp((phase-.4*i/Math.max(1,el.children.length-1))/.6),f=1-smooth(q),spring=Math.pow(1-q,2)*Math.cos(8*q);
     if(k==='word-rise'){n.style.opacity=1-f;n.style.transform='translateY('+(36*f)+'px) scale('+(1-(1-c/100)*f)+')';n.style.filter='blur('+(b*f)+'px)';continue;}
     if(k==='word-spring'){n.style.opacity=clamp(1-spring);n.style.transform='scale('+(1-(1-b/100)*spring)+')';continue;}
     if(k==='letter-scale'){n.style.opacity=1-f;n.style.transform='translateY('+(b*f)+'px) scale('+(1-(1-c/100)*f)+')';continue;}
     n.style.opacity=m==='text-loop'?1:(k==='spring'||k==='word-spring')||k==='scale'?clamp(1-spring):1-f;
     n.style.transform=m==='text-loop'?'translateY('+(a*Math.sin(t*b*2*Math.PI-i*.65))+'px)':k==='scale'?'scale('+(1-(1-b/100)*spring)+')':['color-scale','burst','iris'].indexOf(k)!==-1?'scale('+(1+(b/100-1)*f)+')':k==='skew-color'?'translateY('+(c*f)+'px) skewX('+(b*f)+'deg)':'translateY('+(b*(k==='drop'?-f:(k==='spring'||k==='word-spring')?spring:f))+'px)';
     if(['color-scale','burst','iris'].indexOf(k)!==-1)n.style.filter='blur('+(c*f)+'px)';
     if(k==='color-scale'||k==='skew-color')n.style.color=f>.1?'rgba(75,150,255,'+Math.min(1,f+.3)+')':'';
   }else if(m==='source'){
     const word='MotionLab',j=Math.floor(word.length*u);el.textContent=k==='count'?String(Math.round(b+(c-b)*u)):k==='type'?word.slice(0,j):word.slice(0,j)+'XQZKXQZKX'.slice(j);
   }else if(m==='glass'){
     el.style.setProperty('--frost',Math.min(24,a*.35)+'px');el.style.setProperty('--tint',String(b/100));el.classList.toggle('tinted',k==='tint');
   }else if(m==='shadow')el.firstChild.style.boxShadow='0 '+Math.min(45,a)+'px '+b+'px rgba(0,0,0,'+c/100+')';
   else if(m==='glow')el.firstChild.style.boxShadow='0 0 '+a+'px rgba(40,150,255,'+Math.min(1,b)+')';
   else if(m==='position-fade'||k==='stagger'||k==='orbit')for(let i=0;i<el.children.length;i++){
     const n=el.children[i],q=clamp((t-i*b)/a),f=1-q,x=t*b*Math.PI*2+i/3*Math.PI*2;
     n.style.opacity=k==='orbit'?1:smooth(q);
     n.style.transform=k==='orbit'?'translate('+(Math.min(80,a)*Math.cos(x))+'px,'+(Math.min(65,a)*Math.sin(x))+'px)':k==='left'?'translateX('+(-c*f)+'px)':'translateY('+(k==='drop'?-c*f*f*Math.cos(8*q):k==='rise'?c*f:0)+'px)';
   }else if(k==='zoom')el.style.transform='scale('+(b/100+(1-b/100)*smooth(u))+')';
   else if(k==='spin'){
     // Public browser preview: hold, overshoot, settle. Angle scales the preview's rotation only.
     const rise=smooth((u-.20)/.48), settle=smooth((u-.68)/.32);
     const rotation=(-2*b+(2+14/90)*b*rise)-(14/90)*b*settle;
     el.style.transform='rotate('+rotation+'deg) scale('+(.5+.58*rise-.08*settle)+')';
     el.style.opacity=rise;
   }
   else if(m==='blur')el.style.filter='blur('+(b*(1-smooth(u)))+'px)';
   else if(k==='sine-x'||k==='sine-y')el.style.transform='translate'+(k==='sine-x'?'X':'Y')+'('+(a*w)+'px)';
   else if(k==='sine-scale'||k==='punch')el.style.transform='scale('+(1+(k==='punch'?b*hit:a*w)/100)+')';
   else if(k==='sine-r'||k==='slam')el.style.transform='rotate('+(k==='slam'?b*hit:a*w)+'deg)';
   else if(k==='whip'||k==='jitter')el.style.transform='translate('+(b*hit)+'px,'+(k==='jitter'?b*.65*Math.sin(u*86)*Math.pow(1-u,3):0)+'px)';
   else if(k==='throw')el.style.transform='translateX('+(b*smooth(u))+'px)';
   else if(k==='flicker')el.style.opacity=a/100+(1-a/100)*(.5+.5*Math.sin(Math.floor(t*b)*7.3));
   else if(k==='wiggle'||k==='random'){const n=k==='random'?Math.floor(t*b)+c:t*b*2;el.style.transform='translate('+(a*Math.sin(n*2.7))+'px,'+(a*Math.cos(n*3.1))+'px)';}
   else if(m==='selected'){const q=t%1.5;el.style.transform='translateX('+((k==='loop'?92*smooth(q/1.5):q<.45?92*smooth(q/.45):92+25*Math.sin((q-.45)*a*2*Math.PI)*Math.exp(-(q-.45)*b))-46)+'px)';}
 }
 if(m==='glass'||m==='shadow'||m==='glow'){paint(0);return;}
 if(paused){paint(k==='word-rise'&&dir?0:continuous?0:a+2*b);return;}
 const start=performance.now(),duration=continuous?(k==='throw'?a+1:12):a+((m==='position-fade'||k==='stagger')?2*b:0)+1;
 function tick(now){if(ticket!==seq||document.hidden||paused)return;const t=(now-start)/1000;paint(k==='throw'?t%duration:continuous?t:t%duration);previewFrame=requestAnimationFrame(tick);}
 paint(0);previewFrame=requestAnimationFrame(tick);
}
function invoke(code,callback){try{cep.evalScript(code,callback)}catch(e){callback('EvalScript error.')}}
function updateSelection(){const token=++replyToken;if(!connected||!p){canApply=false;$('apply').disabled=true;$('selection').textContent=connected?(cat==='Favorites'?'No favorites yet':'No presets available in this category'):'Preview mode · Open in After Effects to apply';return}const id=p.id;invoke('MotionLabCEP.selection('+JSON.stringify(id)+')',msg=>{if(token!==replyToken)return;const parts=String(msg).split('|');canApply=parts[0]==='1';$('selection').textContent=parts.length>1?parts.slice(1).join('|'):'After Effects connection unavailable';$('apply').disabled=busy||!canApply})}
$('apply').onclick=()=>{if(!p||busy||!canApply)return;const id=p.id;const v=vals[id],args=[id,v[0]||0,v[1]||0,id==='slide'?1:id==='pop-single'?55:v[2]||0,dir].map(x=>JSON.stringify(x)).join(',');busy=true;$('apply').disabled=true;$('apply').textContent=p===liquid?'Inserting…':'Applying…';const call=p===liquid?'MotionLabCEP.insertLiquid('+JSON.stringify(v)+','+JSON.stringify(liquidColor)+')':'MotionLabCEP.apply('+args+')';invoke(call,msg=>{busy=false;$('apply').textContent=actionLabel();$('notice').textContent=String(msg);updateSelection()})};
window.addEventListener('resize',function(){if(p===liquid)play();});
if(motionPreference.addListener)motionPreference.addListener(function(){syncPreferences();play();});
document.addEventListener('visibilitychange',function(){if(document.hidden)stopPreview();else if(!paused)play(true);});initPreferences();render();window.motionlabBooted=true;if(connected)setInterval(updateSelection,1000);
}());
