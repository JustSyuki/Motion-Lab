/* MotionLab Studio: After Effects side of the CEP panel. */
$.global.MotionLabCEP = (function () {
    var marker = '// MotionLab Studio v1\n';
    var legacy = '// MotionLab Test v1\n';
    function property(layer, id) {
        var tr = layer.property('ADBE Transform Group');
        if (!tr) return null;
        if (id === 'fade') return tr.property('ADBE Opacity');
        if (id === 'bump' || id === 'hover') return tr.property('ADBE Position');
        return tr.property('ADBE Scale');
    }
    function isText(id) { return id === 'reveal' || id === 'slide' || id === 'rotate'; }
    function easingTargets(comp) {
        var props=comp.selectedProperties, found=[], i, p, keys, a, b;
        for (i=0;i<props.length;i++) {
            p=props[i];
            if (!(p instanceof Property) || p.propertyValueType!==PropertyValueType.OneD || !p.isInterpolationTypeValid(KeyframeInterpolationType.BEZIER)) continue;
            keys=p.selectedKeys;
            if (keys.length!==2 || keys[1]!==keys[0]+1) continue;
            a=keys[0]; b=keys[1];
            if (p.keyOutInterpolationType(a)===KeyframeInterpolationType.HOLD || p.keyInInterpolationType(b)===KeyframeInterpolationType.HOLD) continue;
            found.push({prop:p,a:a,b:b});
        }
        return found;
    }
    function easingApply(comp) {
        var targets=easingTargets(comp), count=0, failed=0, i,t,p,bez=KeyframeInterpolationType.BEZIER;
        if (!targets.length) return 'Select two adjacent keyframes on a single-value property, such as Opacity.';
        app.beginUndoGroup('MotionLab: Standard Easing');
        try {
            for (i=0;i<targets.length;i++) {
                t=targets[i]; p=t.prop;
                try {
                    var first=p.keyInTemporalEase(t.a), last=p.keyOutTemporalEase(t.b);
                    p.setInterpolationTypeAtKey(t.a,p.keyInInterpolationType(t.a),bez);
                    p.setInterpolationTypeAtKey(t.b,bez,p.keyOutInterpolationType(t.b));
                    p.setTemporalAutoBezierAtKey(t.a,false); p.setTemporalAutoBezierAtKey(t.b,false);
                    p.setTemporalContinuousAtKey(t.a,false); p.setTemporalContinuousAtKey(t.b,false);
                    p.setTemporalEaseAtKey(t.a,first,[new KeyframeEase(0,40)]);
                    p.setTemporalEaseAtKey(t.b,[new KeyframeEase(0,80)],last);
                    count++;
                } catch(e) { failed++; }
            }
        } finally {app.endUndoGroup();}
        return count+' segment(s) adjusted'+(failed?' · '+failed+' failed. Use Undo to revert.':'.');
    }
    function selection(id) {
        var comp = app.project && app.project.activeItem;
        var list = [], all = [], i, layer, prop, current;
        if (!(comp instanceof CompItem)) return { comp: null, list: list, total: 0 };
        all = comp.selectedLayers;
        for (i = 0; i < all.length; i++) {
            layer = all[i];
            if (layer.locked) continue;
            if (isText(id)) {
                if (layer instanceof TextLayer) list.push(layer);
            } else {
                prop = property(layer, id);
                if (!prop || !prop.canSetExpression || ((id === 'bump' || id === 'hover') && prop.dimensionsSeparated)) continue;
                current = prop.expression || '';
                if ((id==='breathe'||id==='hover') && current && current.indexOf(marker+'// '+id+'\n')!==0) continue;
                if (!current || current.indexOf(marker) === 0 || current.indexOf(legacy) === 0) list.push(layer);
            }
        }
        list.sort(function(a,b) { return a.index-b.index; });
        return { comp: comp, list: list, total: all.length };
    }
    function fade(a,b) {
        var lines = [marker + '// Auto-Fade v4',
            'var mlStart = Math.min(thisLayer.inPoint, thisLayer.outPoint);',
            'var mlEnd = Math.max(thisLayer.inPoint, thisLayer.outPoint);',
            'var mlFit = Math.min(1, (mlEnd - mlStart) / '+(a+b)+');',
            'var mlIn = 1;', 'var mlOut = 1;'];
        if (a > 0) lines.push('mlIn = Math.max(0, Math.min(1, (time - mlStart) / Math.max(0.000001, '+a+' * mlFit)));');
        if (b > 0) lines.push('mlOut = Math.max(0, Math.min(1, (mlEnd - time) / Math.max(0.000001, '+b+' * mlFit)));');
        lines.push('value * (mlIn * mlIn * (3 - 2 * mlIn)) * (mlOut * mlOut * (3 - 2 * mlOut));');
        return lines.join('\n');
    }
    function pop(a,offset,c) {
        return marker + 'var t=time-inPoint-'+offset+';\n' +
            'var d='+a+',k=t<=d*.65?ease(t,0,d*.65,'+c/100+',1.08):ease(t,d*.65,d,1.08,1);\n' +
            'value.length===3?[value[0]*k,value[1]*k,value[2]*k]:[value[0]*k,value[1]*k];';
    }
    function bump(duration, pixels, cycles) {
        return marker + 'var u=Math.max(0,Math.min(1,(time-inPoint)/'+duration+'));\n' +
            'var y=Math.sin(u*Math.PI*2*'+cycles+')*Math.pow(1-u,3)*'+pixels+';\n' +
            'value.length===3?[value[0],value[1]+y,value[2]]:[value[0],value[1]+y];';
    }
    function loopExpression(id, amplitude, speed) {
        var wave=marker+'// '+id+'\nvar wave=Math.sin((time-inPoint)*Math.PI*2*'+speed+');\n';
        if(id==='hover') return wave+'var y='+amplitude+'*wave;\nvalue.length===3?[value[0],value[1]+y,value[2]]:[value[0],value[1]+y];';
        return wave+'var k=1+('+amplitude+'/100)*wave;\nvalue.length===3?[value[0]*k,value[1]*k,value[2]*k]:[value[0]*k,value[1]*k];';
    }
    function installExpression(prop, expr) {
        var prev = prop.expression, active = prop.expressionEnabled;
        try {
            prop.expression = expr;
            if (prop.expressionError) throw new Error(prop.expressionError);
        } catch (e) {
            prop.expression = prev;
            if (prev) prop.expressionEnabled = active;
            throw e;
        }
    }
    // Range-selector sweep measured on AppleFX Lite: Offset -100 -> 100 (linear),
    // ramp-up shape, Based On set per preset, ease levels drive the cascade.
    function centerGrouping(layer, mode) {
        try {
     var more = layer.property('ADBE Text Properties').property('ADBE Text More Options');
     var opt = more.property('ADBE Text Anchor Point Option'); if (opt) opt.setValue(mode);
     var align = more.property('ADBE Text Anchor Point Align'); if (align) align.setValue([0,-50]);
        } catch (e) {}
    }
    function rangeSweep(sel, start, a, out, basedOn, high, low) {
        sel.property('ADBE Text Percent Start').setValue(0);
        sel.property('ADBE Text Percent End').setValue(100);
        var off = sel.property('ADBE Text Percent Offset');
        off.setValueAtTime(start, out ? 100 : -100);
 off.setValueAtTime(start + a, out ? -100 : 100);
        for (var k = 1; k <= 2; k++) off.setInterpolationTypeAtKey(k, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        var adv = sel.property('ADBE Text Range Advanced');
 adv.property('ADBE Text Range Type2').setValue(basedOn);
        adv.property('ADBE Text Range Shape').setValue(2);
 adv.property('ADBE Text Levels Max Ease').setValue(high);
        adv.property('ADBE Text Levels Min Ease').setValue(low);
    }
    function slideSweep(layer,a,dist,out) {
        var list = layer.property('ADBE Text Properties').property('ADBE Text Animators');
        var name = 'MotionLab - Slide ' + (out ? '[Out]' : '[In]');
        var item = list.addProperty('ADBE Text Animator'), index = item.propertyIndex;
 try {
     item.name = name;
     var props = item.property('ADBE Text Animator Properties');
     var pos = props.addProperty('ADBE Text Position 3D');
     pos.setValue(pos.value.length === 3 ? [0,dist,0] : [0,dist]);
            props.addProperty('ADBE Text Opacity').setValue(0);
     var selectors = item.property('ADBE Text Selectors');
     while (selectors.numProperties) selectors.property(1).remove();
     var sel = selectors.addProperty('ADBE Text Selector');
     centerGrouping(layer, 1);
     rangeSweep(sel, out ? layer.outPoint-a : layer.inPoint, a, out, 1, out ? 0 : -36, 100);
        } catch (e) { list.property(index).remove(); throw e; }
 for (var i=index-1; i>=1; i--) if (list.property(i).name === name) list.property(i).remove();
    }
    // Bump: decaying two-cosine impact on a Transform effect (position, vertical bias).
    function bumpEffect(layer, duration, pixels, cycles) {
        var fx = layer.property('ADBE Effect Parade'), name = 'MotionLab - Bump';
 for (var i = fx.numProperties; i >= 1; i--) if (fx.property(i).name === name) fx.property(i).remove();
 var g = fx.addProperty('ADBE Geometry2');
        try {
     g.name = name;
     var decay = Math.max(1, 3 / duration), freq = Math.max(1, cycles) / duration / 2;
     installExpression(g.property('ADBE Geometry2-0002'), marker +
  't=Math.max(0,time-inPoint);env=Math.exp(-' + decay + '*t);w=2*Math.PI*' + freq + ';\n' +
         'osc=function(ph){return Math.cos(w*t+ph)*0.6+Math.cos(w*1.7*t+ph*2.3)*0.4;};\n' +
         '[value[0]+' + pixels + '*env*osc(0)*0.25,value[1]+' + pixels + '*env*osc(11)]');
        } catch (e) { g.remove(); throw e; }
    }
    // Bounce Rotate: per-character fade animator + damped spring on rotation,
    // pivot at the glyph baseline. Out mirrors the clock to the layer out point.
    function bounceRotate(layer,duration,angle,bounce,out) {
        var list = layer.property('ADBE Text Properties').property('ADBE Text Animators');
        var sfx = out ? ' [Out]' : ' [In]', names = ['MotionLab - Fade'+sfx, 'MotionLab - Bounce Rotate'+sfx];
        var clock = out ? 'outPoint - time' : 'time - inPoint', step = 'thisComp.frameDuration * 1.8';
        var k = 0.8 / Math.max(0.15, duration), freq = (2.5 * bounce / 3 * k).toFixed(4), decay = (6 * k).toFixed(4);
        var fadeDur = Math.min(0.3, duration * 0.45).toFixed(4), made = [], i;
        try {
     for (i = 0; i < 2; i++) {
         var anim = list.addProperty('ADBE Text Animator'); made.push(anim.propertyIndex); anim.name = names[i];
  var sels = anim.property('ADBE Text Selectors'); while (sels.numProperties) sels.property(1).remove();
  var sel = sels.addProperty('ADBE Text Expressible Selector');
         var props = anim.property('ADBE Text Animator Properties');
         if (i === 0) {
      props.addProperty('ADBE Text Opacity').setValue(0);
      installExpression(sel.property('ADBE Text Expressible Amount'),
          't = ' + clock + ' - (textIndex - 1) * ' + step + ' - thisComp.frameDuration;\n100 - ease(t, 0, ' + fadeDur + ', 0, 100);');
  } else {
      props.addProperty('ADBE Text Rotation').setValue(angle);
      installExpression(sel.property('ADBE Text Expressible Amount'),
   't = Math.max(0, ' + clock + ' - (textIndex - 1) * ' + step + ');\n' +
   'a = 100 * Math.exp(-' + decay + ' * t) * Math.cos(' + freq + ' * 2 * Math.PI * t);\n' +
          'a > 150 ? 150 : (a < -95 ? -95 : a);');
         }
     }
        } catch (e) { for (i = made.length - 1; i >= 0; i--) list.property(made[i]).remove(); throw e; }
        try {
     var more = layer.property('ADBE Text Properties').property('ADBE Text More Options');
     more.property('ADBE Text Anchor Point Option').setValue(1);
     more.property('ADBE Text Anchor Point Align').setValue([0,50]);
        } catch (e2) {}
 for (i = made[0] - 1; i >= 1; i--) { var n = list.property(i).name; if (n === names[0] || n === names[1]) list.property(i).remove(); }
    }
    function reveal(layer,a,b,c,out) {
        var list = layer.property('ADBE Text Properties').property('ADBE Text Animators');
        var name = 'MotionLab - Revelation douce ' + (out ? '[Out]' : '[In]');
        var item = list.addProperty('ADBE Text Animator'), index = item.propertyIndex;
        try {
            item.name = name;
            var props = item.property('ADBE Text Animator Properties');
            props.addProperty('ADBE Text Opacity').setValue(0);
            var scale = props.addProperty('ADBE Text Scale 3D');
            scale.setValue(scale.value.length === 3 ? [c,c,100] : [c,c]);
            props.addProperty('ADBE Text Blur').setValue([b*2.3,b*2.3]);
            var selectors = item.property('ADBE Text Selectors');
            while (selectors.numProperties) selectors.property(1).remove();
            var sel = selectors.addProperty('ADBE Text Selector');
            centerGrouping(layer, 4);
            rangeSweep(sel, out ? layer.outPoint-a : layer.inPoint, a, out, 4, 0, 100);
        } catch (e) { list.property(index).remove(); throw e; }
        // Replace our own animation in this direction only, after building the new one.
        for (var i=index-1; i>=1; i--) if (list.property(i).name === name) list.property(i).remove();
    }
    function textStagger(layer,id,duration,amount,unitOrBounce,out) {
        var list=layer.property('ADBE Text Properties').property('ADBE Text Animators');
        var name='MotionLab - '+(id==='slide'?'Slide':'Bounce Rotate')+(out?' [Out]':' [In]');
        var anim=list.addProperty('ADBE Text Animator'), index=anim.propertyIndex;
        var start=out?layer.outPoint-duration:layer.inPoint;
        try {
            anim.name=name;
            var props=anim.property('ADBE Text Animator Properties');
            props.addProperty('ADBE Text Opacity').setValue(0);
            if(id==='slide') {
                var pos=props.addProperty('ADBE Text Position 3D');
                pos.setValue(pos.value.length===3?[0,amount,0]:[0,amount]);
            } else props.addProperty('ADBE Text Rotation').setValue(amount);
            var selectors=anim.property('ADBE Text Selectors');
            while(selectors.numProperties) selectors.property(1).remove();
            var sel=selectors.addProperty('ADBE Text Expressible Selector');
            var units=sel.property('ADBE Text Range Type2');
            if(units) units.setValue(id==='slide'?unitOrBounce:1);
            else if(id==='slide' && unitOrBounce!==1) throw new Error('This selector does not support that unit.');
            var influence=sel.property('ADBE Text Expressible Amount');
            installExpression(influence, 'var q=clamp((time-'+start+')/'+duration+',0,1);\n'+
                'if ('+(out?'true':'false')+') q=1-q;\n'+
                'var i=(textIndex-1)/Math.max(1,textTotal-1);\n'+
                'var t=clamp((q-.4*i)/.6,0,1);\n'+
                (id==='rotate'?'100*Math.pow(1-t,2)*Math.cos(t*Math.PI*'+unitOrBounce+');':'100*(1-t*t*(3-2*t));'));
        } catch(e) { list.property(index).remove(); throw e; }
        for(var i=index-1;i>=1;i--) if(list.property(i).name===name) list.property(i).remove();
    }
    function valid(n,min,max) { return typeof n === 'number' && isFinite(n) && n>=min && n<=max; }
    return {
        selection: function(id) {
            if(id==='ease') {
                var comp=app.project && app.project.activeItem;
                var count=comp instanceof CompItem ? easingTargets(comp).length : 0;
                return (count?'1':'0')+'|'+(count?count+' segment(s) selected':'Select 2 adjacent keyframes on a single-value property (e.g. Opacity).');
            }
            var s=selection(id);
            return s.comp ? (s.list.length?'1':'0')+'|'+s.comp.name+' : '+s.list.length+'/'+s.total+' compatible' : '0|Open a composition';
        },
        apply: function(id,a,b,c,dir) {
            if(id==='ease') {
                var comp=app.project && app.project.activeItem;
                return comp instanceof CompItem ? easingApply(comp) : 'Open a composition.';
            }
            var ok = false, directionOK = dir === 0 || dir === 1;
            switch (id) {
                case 'fade': ok = valid(a,0,2) && valid(b,0,2) && a+b>0; break;
                case 'pop': ok = valid(a,.05,2) && valid(b,0,.4) && valid(c,0,100); break;
                case 'hover': ok = valid(a,0,80) && valid(b,.25,2); break;
                case 'breathe': ok = valid(a,0,30) && valid(b,.25,2); break;
                case 'bump': ok = valid(a,.1,2) && valid(b,0,160) && valid(c,1,6); break;
                case 'reveal': ok = valid(a,.1,3) && valid(b,0,40) && valid(c,10,100) && directionOK; break;
                case 'slide': ok = valid(a,.2,3) && valid(b,0,200) && c===1 && directionOK; break;
                case 'rotate': ok = valid(a,.2,3) && valid(b,0,180) && valid(c,1,5) && directionOK; break;
            }
            if (!ok) return 'Invalid settings.';
            var s=selection(id), done=0, tooShort=0, errors=[];
            if (!s.list.length) return 'No compatible layers.';
            app.beginUndoGroup('MotionLab Studio');
            try {
                for (var i=0;i<s.list.length;i++) {
                    var layer=s.list[i], offset=done*b;
                    if (id!=='fade' && id!=='hover' && id!=='breathe' && a+(id==='pop'?offset:0)>layer.outPoint-layer.inPoint+1e-8) { tooShort++; continue; }
                    try {
                        if (id==='reveal') reveal(layer,a,b,c,dir===1);
                        else if (id==='slide') slideSweep(layer,a,b,dir===1);
          else if (id==='rotate') bounceRotate(layer,a,b,c,dir===1);
                        else if (id==='hover'||id==='breathe') installExpression(property(layer,id),loopExpression(id,a,b));
                        else if (id==='fade') {
                            var code = fade(a,b);
                            try { installExpression(property(layer,id),code); }
                            catch (fadeError) { throw new Error(fadeError.toString()+'\nExpression générée :\n'+code); }
                        }
                        else if (id==='bump') bumpEffect(layer,a,b,c);
                        else installExpression(property(layer,id),pop(a,offset,c));
                        done++;
                    } catch (e) { errors.push(layer.name+': '+e.toString()); }
                }
            } finally { app.endUndoGroup(); }
            return done+' applied · '+(s.total-s.list.length)+' incompatible · '+tooShort+' too short'+(errors.length?' · '+errors.length+' error(s). First error:'+errors[0]:'');
        }
    };
}());

/* Shared catalog of MotionLab presets. ES3-compatible for ExtendScript. */
$.global.ML13 = (function () {
    var rows = [], byId = {};
    function add(cat, label, mode, description, fields, extra) {
        var r = { id: 'ml-' + label.toLowerCase().replace(/[^a-z0-9]+/g,'-'), cat:cat, name:label, mode:mode, desc:description, fields:fields, extra:extra };
        if(cat==='Text' && label==='Iris')r.id='ml-text-iris';
        rows.push(r); byId[r.id]=r;
    }
    function dur(n){return ['Duration',.1,3,.05,n||.6,'s'];}
    function step(){return ['Stagger',0,.4,.01,.09,'s'];}
    function rate(){return ['Speed',.25,4,.05,1,'Hz'];}
    function amount(n){return ['Amount',0,200,1,n,'px'];}
    add('Easing','Emphasized','curve','Quick acceleration, long ease-out.',[],[.2,0,0,1]);
    add('Easing','Decelerated','curve','Starts fast and settles gently.',[],[.001,0,.2,1]);
    add('Easing','Accelerated','curve','Starts slowly and picks up speed.',[],[.4,0,.999,1]);
    add('Easing','Snap','curve','Fast release into a short settle.',[],[.16,1.4,.3,1]);
    add('Easing','Anticipate','curve','Moves back briefly before advancing.',[],[.6,-.3,.4,1]);
    add('Easing','Spring · Soft','curve','Gentle overshoot on scalar keyframes.',[],[.25,1.18,.5,1]);
    add('Easing','Spring · Bouncy','curve','Stronger single overshoot on scalar keyframes.',[],[.3,1.55,.45,1]);
    add('Easing','Bouncy','curve','Elastic-style single overshoot.',[],[.34,1.56,.64,1]);
    add('Text','Slide Up','word','Rise and fade by word.',[dur(),amount(55)],'word-up');
    add('Text','Color Scale','text','Per-character scale and color reveal.',[dur(.9),['Start Scale',100,200,1,160,'%'],['Blur',0,40,1,12,'px']],'color-scale');
    add('Text','Skew Color','text','Per-character skew and color reveal.',[dur(.9),['Skew',0,50,1,22,'°'],amount(40)],'skew-color');
    add('Text','Burst','text','A short scale burst with blur.',[dur(.8),['Start Scale',20,100,1,65,'%'],['Blur',0,40,1,10,'px']],'burst');
    add('Text','Iris','text','Scale down from oversized and resolve blur.',[dur(.8),['Start Scale',100,200,1,140,'%'],['Blur',0,40,1,16,'px']],'iris');
    add('Text','Scale Bounce','text','Overshooting scale reveal.',[dur(),['Start Scale',0,100,1,45,'%']],'scale');
    add('Text','Letter Stagger','text','Slide and scale by letter.',[dur(.9),amount(50),['Scale start',10,100,1,65,'%']],'letter-scale');
    add('Text','Bounce Up','text','Rise with a damped bounce.',[dur(.8),amount(65)],'spring');
    add('Text','Soft Bounce','text','Soft vertical rebound.',[dur(.9),amount(35)],'spring');
    add('Text','Elastic In','text','Stretch in with an elastic scale.',[dur(.95),['Start Scale',0,100,1,30,'%']],'scale');
    add('Text','Typewriter','source','Reveal the existing text over time.',[dur(1.2)],'type');
    add('Text','Number Counter','source','Count from Start to End.',[dur(1.2),['Start',0,1000,1,0,''],['End',0,1000,1,100,'']],'count');
    add('Text','Scramble','source','Resolve a scrambled title into the original.',[dur(1)],'scramble');
    add('Text','Drift','drift','Two-axis drift, subtle scale and rotation.',[['Amount',1,200,1,20,'px'],['Speed',.1,5,.1,1,'Hz']],'drift');
    add('Text','Hover','position','Float the whole title vertically.',[amount(16),rate()],'sine-y');
    add('Text','Wiggle Letters','text-loop','Oscillate characters out of phase.',[amount(18),rate()],'wave');
    add('Text','Sway','rotation','Rock the whole title side to side.',[['Angle',0,45,1,8,'°'],rate()],'sine-r');
    add('Text','Wave','text-loop','Send a vertical wave across characters.',[amount(25),rate()],'wave');
    add('Text','Breathe','scale','Pulse the whole title.',[['Amount',0,30,1,6,'%'],rate()],'sine-scale');
    add('Transitions','Zoom','scale','Zoom in from a smaller scale.',[dur(),['Start Scale',0,100,1,45,'%']],'zoom');
    add('Transitions','Spin In','rotation','Rotate into the existing angle.',[dur(),['Angle',0,360,1,90,'°']],'spin');
    add('Transitions','Blur','blur','Resolve from Gaussian blur to sharp.',[dur(),amount(45)],'blur');
    add('Transitions','Rise','position-fade','Rise and fade in sequence.',[dur(),step(),amount(60)],'rise');
    add('Transitions','Drop','position-fade','Drop in sequence with a bounce.',[dur(),step(),amount(65)],'drop');
    add('Transitions','Slide','position-fade','Enter from the left in sequence.',[dur(),step(),amount(75)],'left');
    add('Transitions','Fade','opacity','Fade in in layer order.',[dur(),step()],'stagger');
    add('Transitions','Carousel','position','Orbit selected layers about their average position.',[amount(100),rate()],'orbit');
    add('Glass','Liquid Glass','glass','Frosted backdrop card (no refraction).',[amount(25),['Tint opacity',0,65,1,16,'%']],'clear');
    add('Glass','Colored Glass','glass','Blue-tinted frosted card (no refraction).',[amount(32),['Tint opacity',0,65,1,26,'%']],'tint');
    add('Styles','Soft Shadow','shadow','Native drop shadow.',[amount(18),['Softness',0,120,1,30,'px'],['Opacity',0,100,1,35,'%']]);
    add('Styles','Glow','glow','Native diffuse glow.',[['Radius',1,160,1,35,'px'],['Intensity',0,3,.05,.8,'×']]);
    add('Shakes','Zoom Punch','scale','Damped scale impulse.',[dur(.4),['Amount',0,75,1,16,'%'],['Cycles',1,6,1,2,'']],'punch');
    add('Shakes','Whip','position','Damped horizontal shake.',[dur(.45),amount(80),['Cycles',1,6,1,2,'']],'whip');
    add('Shakes','Slam','rotation','Damped rotation impact.',[dur(.45),['Angle',0,90,1,20,'°'],['Cycles',1,6,1,2,'']],'slam');
    add('Shakes','Jitter','position','Rapid decaying shake on both axes.',[dur(.5),amount(30),['Cycles',2,14,1,7,'']],'jitter');
    add('Expressions','Wiggle','position','Continuous random position variation.',[amount(24),rate()],'wiggle');
    add('Expressions','Sine Wave','position','Smooth vertical oscillation.',[amount(28),rate()],'sine-y');
    add('Expressions','Random Seed','position','Repeatable, stepped random offsets.',[amount(25),rate(),['Seed',1,100,1,5,'']],'random');
    add('Expressions','Flicker','opacity','Random opacity flicker.',[['Minimum',0,100,1,25,'%'],rate()],'flicker');
    add('Expressions','Throw','position','Travel right and settle.',[dur(),amount(95)],'throw');
    add('Expressions','Loop Out','selected','Cycle selected numeric properties with at least two keys.',[],'loop');
    add('Expressions','Bounce Out','selected','Damped rebound after the last keyframe.',[['Speed',1,8,.1,3,'Hz'],['Decay',1,12,.1,5,'']],'bounce');
    add('Expressions','Bounce','selected','Damped rebound after each reached keyframe.',[['Speed',1,8,.1,3,'Hz'],['Decay',1,12,.1,5,'']],'bounce-each');
    add('Text','Word Stagger','word','Per-word slide and blur.',[dur(.8),['Blur',0,40,1,12,'px'],['Scale start',10,100,1,60,'%']],'word-rise');
    add('Text','Word Bounce','word','Per-word spring scale.',[dur(.9),['Scale start',10,100,1,65,'%']],'word-spring');
    add('Transitions','Whip Pan','pack','Slide horizontally with decaying directional blur.',[dur(.45),['Distance',0,1600,1,420,'px'],['Blur',0,160,1,48,'px']],'whip-pan');
    add('Transitions','Iris','pack','Circular reveal.',[dur(.6),['Feather',0,180,1,24,'px']],'iris');
    add('Glass','Glass Object','pack','Frost and bevel the selected silhouette; no refraction.',[amount(12),['Edge',0,20,.1,3,'px']],'glass-object');
    add('Styles','Hairline','pack','Thin outline on text.',[['Width',.1,8,.1,1,'px']],'hairline');
    add('Styles','Inner Highlight','pack','Lit edge inside the silhouette.',[['Edge',.1,16,.1,3,'px']],'inner');
    add('Styles','Light Sweep','pack','Animated sheen across the layer.',[dur(1),['Width',5,200,1,55,'px']],'sweep');
    add('Styles','Display','pack','Airy letter spacing on text.',[['Tracking',0,200,1,30,'']],'display');
    add('Styles','Chrome','pack','Metallic gradient and beveled edge.',[['Edge',.1,20,.1,4,'px']],'chrome');
    add('Styles','Liquid Color','pack','Moving two-tone gradient.',[['Speed',.25,4,.05,.6,'Hz']],'liquid-color');
    add('Styles','Anamorphic Streak','pack','Horizontal light streak.',[amount(95),['Intensity',0,3,.05,.8,'×']],'streak');
    return { rows:rows, get:function(id){return Object.prototype.hasOwnProperty.call(byId,id)?byId[id]:null;} };
}());
/* Additional catalog runtime, appended to the stable host. */
(function (base) {
    var tag='// MotionLab library: ';
    function comp(){var c=app.project&&app.project.activeItem;return c instanceof CompItem?c:null;}
    function tr(l,n){var t=l.property('ADBE Transform Group');return t&&t.property(n);}
    function available(p,r){return p&&p.canSetExpression&&(!p.expression||p.expression.indexOf(tag+r.id+'\n')===0);}
    function target(l,r){
        switch(r.mode){
            case 'scale': return tr(l,'ADBE Scale');
            case 'rotation': return tr(l,'ADBE Rotate Z');
            case 'opacity': return tr(l,'ADBE Opacity');
            default: return tr(l,'ADBE Position');
        }
    }
    function targets(c,r){
        var all=r.mode==='selected'||r.mode==='curve'?c.selectedProperties:c.selectedLayers, out=[],i,p,l;
        for(i=0;i<all.length;i++){
            l=all[i];
            if(r.mode==='selected'||r.mode==='curve'){
                if(!(l instanceof Property)||l.numKeys<2)continue;
                if(r.mode==='curve'){
                    if(l.propertyValueType===PropertyValueType.OneD&&l.isInterpolationTypeValid(KeyframeInterpolationType.BEZIER)&&l.selectedKeys.length===2&&l.selectedKeys[1]===l.selectedKeys[0]+1&&l.keyOutInterpolationType(l.selectedKeys[0])!==KeyframeInterpolationType.HOLD&&l.keyInInterpolationType(l.selectedKeys[1])!==KeyframeInterpolationType.HOLD)out.push(l);
                }else if(available(l,r)&&(l.propertyValueType===PropertyValueType.OneD||l.propertyValueType===PropertyValueType.TwoD||l.propertyValueType===PropertyValueType.ThreeD||l.propertyValueType===PropertyValueType.TwoD_SPATIAL||l.propertyValueType===PropertyValueType.ThreeD_SPATIAL))out.push(l);
                continue;
            }
            if(l.locked)continue;
            if(r.cat==='Text'&&r.mode!=='drift'&&!(l instanceof TextLayer))continue;
            if(r.mode==='pack'){if(packTarget(l,r))out.push(l);continue;}
            if(r.mode==='word'){out.push(l);continue;}
            if(r.mode==='source'){
                p=l.property('ADBE Text Properties').property('ADBE Text Document');if(available(p,r))out.push(l);
            }else if(r.mode==='drift'){
                p=tr(l,'ADBE Position');if(available(p,r)&&!p.dimensionsSeparated&&available(tr(l,'ADBE Scale'),r)&&available(tr(l,'ADBE Rotate Z'),r))out.push(l);
            }else if(r.mode==='text'||r.mode==='text-loop')out.push(l);
            else if(r.mode==='glass'||r.mode==='glow'||r.mode==='shadow'||r.mode==='blur'){
                var fx = l.property('ADBE Effect Parade');
                var match = 'ADBE Gaussian Blur 2';
                if(r.mode==='glow')match='ADBE Glo2';
                if(r.mode==='shadow')match='ADBE Drop Shadow';
                if(fx && (r.mode==='glass' || fx.canAddProperty(match)))out.push(l);
            }
            else{
                p=target(l,r);if(available(p,r)&&!(p.isSeparationLeader&&p.dimensionsSeparated)&& (r.mode!=='position-fade'||available(tr(l,'ADBE Opacity'),r)))out.push(l);
            }
        }
        if(r.mode!=='curve'&&r.mode!=='selected')out.sort(function(a,b){return a.index-b.index;});
        return out;
    }
    function put(p,r,code){var old=p.expression,enabled=p.expressionEnabled;try{p.expression=tag+r.id+'\n'+code;if(p.expressionError)throw new Error(p.expressionError);}catch(e){p.expression=old;if(old)p.expressionEnabled=enabled;throw e;}}
    function pos(x,y){return 'var x='+x+',y='+y+';value.length===3?[value[0]+x,value[1]+y,value[2]]:[value[0]+x,value[1]+y];';}
    function scale(k){return 'var k='+k+';value.length===3?[value[0]*k,value[1]*k,value[2]*k]:[value[0]*k,value[1]*k];';}
    function curve(p,v){
        var i=p.selectedKeys[0],j=p.selectedKeys[1],d=(p.keyValue(j)-p.keyValue(i))/(p.keyTime(j)-p.keyTime(i)), b=KeyframeInterpolationType.BEZIER;
        var incoming=p.keyInTemporalEase(i),outgoing=p.keyOutTemporalEase(j), x=Math.max(.001,v[0]),y=Math.max(.001,1-v[2]);
        p.setInterpolationTypeAtKey(i,p.keyInInterpolationType(i),b);p.setInterpolationTypeAtKey(j,b,p.keyOutInterpolationType(j));
        p.setTemporalAutoBezierAtKey(i,false);p.setTemporalAutoBezierAtKey(j,false);p.setTemporalContinuousAtKey(i,false);p.setTemporalContinuousAtKey(j,false);
        p.setTemporalEaseAtKey(i,incoming,[new KeyframeEase(d*v[1]/x,Math.max(.1,x*100))]);p.setTemporalEaseAtKey(j,[new KeyframeEase(d*(1-v[3])/y,Math.max(.1,y*100))],outgoing);
    }
    function set(g,i,v){g.property(i).setValue(v);}
    function effect(l,match,r,fill){
        var fx=l.property('ADBE Effect Parade');if(!fx||!fx.canAddProperty(match))throw new Error('Effect unavailable: '+match);
        var name='MotionLab - '+r.name, added=fx.addProperty(match), index=added.propertyIndex,i;
        try{added.name=name;fill(added);}catch(e){fx.property(index).remove();throw e;}
        for(i=index-1;i>=1;i--)if(fx.property(i).name===name&&fx.property(i).matchName===match)fx.property(i).remove();
    }
    function glass(c,l,r,a,b){
        var w=Math.min(480,c.width),h=Math.min(240,c.height), card=c.layers.addSolid(r.extra==='tint'?[.22,.55,1]:[.85,.94,1],'MotionLab - '+r.name,w,h,c.pixelAspect,c.duration);
        try{
            card.moveBefore(l);card.adjustmentLayer=true;
            effect(card,'ADBE Gaussian Blur 2',r,function(g){set(g,1,a);set(g,3,true);});
            var solid=card.duplicate();
            try{solid.adjustmentLayer=false;solid.name='MotionLab - Glass tint';solid.property('ADBE Effect Parade').property(1).remove();solid.parent=card;tr(solid,'ADBE Opacity').setValue(b);}
            catch(e){solid.remove();throw e;}
        }catch(e){card.remove();throw e;}
    }
    function text(l,r,a,b,d){
        var group=l.property('ADBE Text Properties').property('ADBE Text Animators'), anim=group.addProperty('ADBE Text Animator'),idx=anim.propertyIndex,i,name='MotionLab - '+r.name;
        try{
            anim.name=name;var props=anim.property('ADBE Text Animator Properties'),prop;
            if(r.mode==='text')props.addProperty('ADBE Text Opacity').setValue(0);
            if(r.extra==='scale'||r.extra==='color-scale'||r.extra==='burst'||r.extra==='iris'){prop=props.addProperty('ADBE Text Scale 3D');prop.setValue(prop.value.length===3?[b,b,100]:[b,b]);}
            else{var dy=r.mode==='text-loop'?a:r.extra==='drop'?-b:r.extra==='skew-color'?d:b;prop=props.addProperty('ADBE Text Position 3D');prop.setValue(prop.value.length===3?[0,dy,0]:[0,dy]);}
            if(r.extra==='letter-scale'){prop=props.addProperty('ADBE Text Scale 3D');if(prop.value.length===3)prop.setValue([d,d,100]);else prop.setValue([d,d]);}
            if(r.extra==='color-scale'||r.extra==='burst'||r.extra==='iris')props.addProperty('ADBE Text Blur').setValue([d,d]);
            if(r.extra==='skew-color')props.addProperty('ADBE Text Skew').setValue(b);
            if(r.extra==='color-scale'||r.extra==='skew-color')props.addProperty('ADBE Text Fill Color').setValue([.2,.56,1]);
            var selectors=anim.property('ADBE Text Selectors');while(selectors.numProperties)selectors.property(1).remove();
            var sel=selectors.addProperty('ADBE Text Expressible Selector');
            put(sel.property('ADBE Text Expressible Amount'),r,r.mode==='text-loop'?'100*Math.sin((time-inPoint)*Math.PI*2*'+b+'-(textIndex-1)*.65);':'var u=clamp(((time-inPoint)/'+a+'-.4*(textIndex-1)/Math.max(1,textTotal-1))/.6,0,1);'+(r.extra==='spring'||r.extra==='scale'?'100*Math.pow(1-u,2)*Math.cos(u*8);':'100*(1-u*u*(3-2*u));'));
        }catch(e){group.property(idx).remove();throw e;}
        for(i=idx-1;i>=1;i--)if(group.property(i).name===name)group.property(i).remove();
    }
    function applyOne(c,l,r,a,b,d,i,total,center,dir){
        var k=r.extra,m=r.mode,p, q='var u=clamp((time-inPoint)/'+a+',0,1);', wave='var w=Math.sin((time-inPoint)*Math.PI*2*'+b+');', impact='var w=Math.sin(u*Math.PI*2*'+d+')*Math.pow(1-u,3);';
        if(m==='curve'){curve(l,r.extra);return;}
        if(m==='selected'){
            var code=k==='loop'?"loopOut('cycle');":'var n='+(k==='bounce'?'(time>=key(numKeys).time?numKeys:0)':'nearestKey(time).index')+';if(n>0&&key(n).time>time)n--;var v=value;if(n>1){var t=time-key(n).time;v=value+velocityAtTime(key(n).time-thisComp.frameDuration/10)*Math.sin(t*'+a+'*Math.PI*2)/('+a+'*Math.PI*2*Math.exp(t*'+b+'));}v;';
            put(l,r,code);return;
        }
        if(m==='pack'){pack(c,l,r,a,b,d);return;}
        if(m==='word'){word(l,r,a,b,d,dir);return;}
        if(m==='text'||m==='text-loop'){text(l,r,a,b,d);return;}
        if(m==='drift'){
            var ps=[tr(l,'ADBE Position'),tr(l,'ADBE Scale'),tr(l,'ADBE Rotate Z')],old=[],enabled=[],ii;
            var hz=Math.max(1,Math.round(b*2))/4;
            var common='var t=(time-inPoint)*Math.PI*2; function s(f,p){return Math.sin(t*f+p);}';
            var x=a+'*(.62*s('+hz+',.7)+.38*s('+(hz+.25)+',2.1))';
            var y=a+'*(.62*s('+hz+',3.9)+.38*s('+(hz+.25)+',5.3))';
            var snippets=[pos(x,y),scale('1+.03*s('+hz+',1.4)'),'value+1.6*s('+hz+',4.6);'];
            try{for(ii=0;ii<ps.length;ii++){old[ii]=ps[ii].expression;enabled[ii]=ps[ii].expressionEnabled;put(ps[ii],r,common+snippets[ii]);}}
            catch(e){for(ii=old.length-1;ii>=0;ii--){ps[ii].expression=old[ii];if(old[ii])ps[ii].expressionEnabled=enabled[ii];}throw e;}
            return;
        }
        if(m==='source'){
            p=l.property('ADBE Text Properties').property('ADBE Text Document');
            put(p,r,q+(k==='count'?'Math.round('+b+'+('+d+'-'+b+')*u).toString();':k==='type'?'String(value).substring(0,Math.floor(String(value).length*u));':'var s=String(value),n=Math.floor(s.length*u),out=s.substring(0,n);seedRandom(Math.floor(time*15),true);for(var j=n;j<s.length;j++)out+=s.charAt(j)===" "?" ":String.fromCharCode(Math.floor(random(65,91)));out;'));return;
        }
        if(m==='glass'){glass(c,l,r,a,b);return;}
        if(m==='shadow'){effect(l,'ADBE Drop Shadow',r,function(g){set(g,2,d);set(g,4,a);set(g,5,b);});return;}
        if(m==='glow'){effect(l,'ADBE Glo2',r,function(g){set(g,3,a);set(g,4,b);});return;}
        if(m==='blur'){effect(l,'ADBE Gaussian Blur 2',r,function(g){set(g,3,true);put(g.property(1),r,q+'ease(u,0,1,'+b+',0);');});return;}
        p=target(l,r);
        if(m==='position-fade'||k==='stagger'){
            var start=l.inPoint+i*b;if(start+a>l.outPoint)throw new Error('Layer too short for this stagger.');
            q='var u=clamp((time-'+start+')/'+a+',0,1);';
            var op=tr(l,'ADBE Opacity'),old=op.expression,en=op.expressionEnabled;
            put(op,r,q+'value*ease(u,0,1,0,1);');
            try{if(m==='position-fade')put(p,r,q+pos(k==='left'?'-'+d+'*(1-u)':'0',k==='left'?'0':k==='drop'?'-'+d+'*Math.pow(1-u,2)*Math.cos(u*8)':d+'*(1-u)'));}catch(e){op.expression=old;if(old)op.expressionEnabled=en;throw e;}return;
        }
        if(k==='sine-x'||k==='sine-y')put(p,r,wave+pos(k==='sine-x'?a+'*w':'0',k==='sine-y'?a+'*w':'0'));
        else if(k==='sine-scale')put(p,r,wave+scale('1+'+(a/100)+'*w'));
        else if(k==='sine-r')put(p,r,wave+'value+'+a+'*w;');
        else if(k==='orbit')put(p,r,'var t=(time-inPoint)*Math.PI*2*'+b+'+'+(i/total*2*Math.PI)+';var x='+center[0]+'+'+a+'*Math.cos(t),y='+center[1]+'+'+a+'*Math.sin(t);value.length===3?[x,y,value[2]]:[x,y];');
        else if(k==='zoom')put(p,r,q+scale('ease(u,0,1,'+(b/100)+',1)'));
        else if(k==='spin')put(p,r,q+'value+ease(u,0,1,'+b+',0);');
        else if(k==='throw')put(p,r,q+pos('ease(u,0,1,0,'+b+')','0'));
        else if(k==='punch')put(p,r,q+impact+scale('1+'+(b/100)+'*w'));
        else if(k==='slam')put(p,r,q+impact+'value+'+b+'*w;');
        else if(k==='whip'||k==='jitter')put(p,r,q+impact+pos(b+'*w',k==='jitter'?b+'*.65*Math.sin(u*86)*Math.pow(1-u,3)':'0'));
        else if(k==='wiggle')put(p,r,'wiggle('+b+','+a+');');
        else if(k==='random')put(p,r,'seedRandom(Math.floor((time-inPoint)*'+b+')+'+d+',true);'+pos('random(-'+a+','+a+')','random(-'+a+','+a+')'));
        else if(k==='flicker')put(p,r,'seedRandom(Math.floor((time-inPoint)*'+b+'),true);value*random('+(a/100)+',1);');
        else throw new Error('Missing preset implementation.');
    }
    function word(l,r,a,b,d,dir){
        var list=l.property('ADBE Text Properties').property('ADBE Text Animators');
        var anim=list.addProperty('ADBE Text Animator'),idx=anim.propertyIndex,i,name='MotionLab - '+r.name;
        try{
            anim.name=name;
            var props=anim.property('ADBE Text Animator Properties');
            props.addProperty('ADBE Text Opacity').setValue(0);
            var dist=b;
            if(r.extra==='word-rise')dist=36;
            if(r.extra==='word-spring'){
                var springScale=props.addProperty('ADBE Text Scale 3D');
                if(springScale.value.length===3)springScale.setValue([b,b,100]);else springScale.setValue([b,b]);
            }else{
                var p=props.addProperty('ADBE Text Position 3D');
                if(p.value.length===3)p.setValue([0,dist,0]);else p.setValue([0,dist]);
            }
            if(r.extra==='word-rise'){
                props.addProperty('ADBE Text Blur').setValue([b,b]);
                var sc=props.addProperty('ADBE Text Scale 3D');
                if(sc.value.length===3)sc.setValue([d,d,100]);else sc.setValue([d,d]);
            }
            var selectors=anim.property('ADBE Text Selectors');
            while(selectors.numProperties)selectors.property(1).remove();
            var sel=selectors.addProperty('ADBE Text Expressible Selector');
            sel.property('ADBE Text Range Type2').setValue(3);
            var curve='100*(1-u*u*(3-2*u));';
            if(r.extra==='word-spring')curve='100*Math.pow(1-u,2)*Math.cos(8*u);';
            var phase='(time-inPoint)/'+a;
            if(r.extra==='word-rise'&&dir===1)phase='(outPoint-time)/'+a;
            put(sel.property('ADBE Text Expressible Amount'),r,'var u=clamp((('+phase+')-.4*(textIndex-1)/Math.max(1,textTotal-1))/.6,0,1);'+curve);
        }catch(e){list.property(idx).remove();throw e;}
        for(i=idx-1;i>=1;i--)if(list.property(i).name===name)list.property(i).remove();
    }
    function packTarget(l,r){
        var k=r.extra,fx=l.property('ADBE Effect Parade');
        if(k==='hairline'||k==='display')return l instanceof TextLayer;
        if(k==='iris')return l.property('ADBE Mask Parade') && l.property('ADBE Mask Parade').numProperties===0;
        if(k==='whip-pan')return fx && fx.canAddProperty('ADBE Motion Blur') && available(tr(l,'ADBE Position'),r) && !tr(l,'ADBE Position').dimensionsSeparated;
        return !!fx;
    }
    function pack(c,l,r,a,b,d){
        var k=r.extra,t=Math.max(c.time,l.inPoint),name='MotionLab - '+r.name;
        if(k==='hairline'||k==='display'){
            var p=l.property('ADBE Text Properties').property('ADBE Text Document');
            if(p.numKeys || p.expression)throw new Error('Use an unanimated Source Text property.');
            var doc=p.value;
            if(k==='hairline'){doc.applyStroke=true;doc.strokeColor=[.8,.9,1];doc.strokeWidth=a;doc.strokeOverFill=true;}
            else {doc.tracking=a;}
            p.setValue(doc);return;
        }
        if(k==='iris'){
            var box=l.sourceRectAtTime(t,true),cx=box.left+box.width/2,cy=box.top+box.height/2;
            var radius=Math.sqrt(box.width*box.width+box.height*box.height)/2+b+2;
            var masks=l.property('ADBE Mask Parade'),mask=masks.addProperty('ADBE Mask Atom');
            try {
                mask.name=name;
                var s=new Shape(),h=radius*.55228475;
                s.vertices=[[cx+radius,cy],[cx,cy+radius],[cx-radius,cy],[cx,cy-radius]];
                s.inTangents=[[0,-h],[h,0],[0,h],[-h,0]];s.outTangents=[[0,h],[-h,0],[0,-h],[h,0]];s.closed=true;
                mask.property('ADBE Mask Shape').setValue(s);
                mask.property('ADBE Mask Feather').setValue([b,b]);
                var expansion=mask.property('ADBE Mask Offset');
                expansion.setValueAtTime(t,-radius-b);expansion.setValueAtTime(t+a,0);
            }catch(e){mask.remove();throw e;}return;
        }
        if(k==='whip-pan'){
            var q='var u=clamp((time-'+t+')/'+a+',0,1);';
            var x=tr(l,'ADBE Position'),prev=x.expression,enabled=x.expressionEnabled;
            put(x,r,q+pos('-'+b+'*Math.pow(1-u,3)','0'));
            try{effect(l,'ADBE Motion Blur',r,function(g){set(g,1,90);put(g.property(2),r,q+d+'*Math.pow(1-u,3);');});}
            catch(e){x.expression=prev;if(prev)x.expressionEnabled=enabled;throw e;}return;
        }
        if(k==='glass-object'){
            effect(l,'ADBE Gaussian Blur 2',r,function(g){set(g,1,a);});
            effect(l,'ADBE Bevel Alpha',r,function(g){set(g,1,b);});return;
        }
        if(k==='inner'){effect(l,'ADBE Bevel Alpha',r,function(g){set(g,1,a);});return;}
        if(k==='sweep'){
            var rect=l.sourceRectAtTime(t,true),y=rect.top+rect.height/2;
            effect(l,'CC Light Sweep',r,function(g){
                set(g,4,b);
                var p=g.property(1);
                p.setValueAtTime(t,[rect.left-b,y]);p.setValueAtTime(t+a,[rect.left+rect.width+b,y]);
            });return;
        }
        if(k==='chrome'||k==='liquid-color'){
            var rct=l.sourceRectAtTime(t,true),x0=rct.left+rct.width/2,y0=rct.top;
            effect(l,'ADBE Ramp',r,function(g){
                set(g,1,[x0,y0]);set(g,2,k==='chrome'?[.94,.97,1]:[.25,.25,.95]);
                set(g,3,[x0,y0+Math.max(1,rct.height)]);set(g,4,k==='chrome'?[.13,.19,.28]:[1,.26,.56]);
                if(k==='liquid-color')put(g.property(1),r,'var z=time*Math.PI*2*'+a+'; [value[0]+'+Math.max(1,rct.width*.4)+'*Math.sin(z),value[1]];');
            });
            if(k==='chrome')effect(l,'ADBE Bevel Alpha',r,function(g){set(g,1,a);});return;
        }
        if(k==='streak'){
            effect(l,'ADBE Glo2',r,function(g){set(g,3,a);set(g,4,b);});
            effect(l,'ADBE Motion Blur',r,function(g){set(g,1,90);set(g,2,a);});return;
        }
        throw new Error('Missing preset implementation.');
    }
    function popSingleTarget(l){
        var s=tr(l,'ADBE Scale'),o=tr(l,'ADBE Opacity');
        return !!(s && o && !s.numKeys && !o.numKeys && !s.expression && !o.expression);
    }
    // Pop In timing: outgoing handle (0.25, 0.10), incoming (0.40, 1).
    function popTiming(p){
        for(var i=1;i<=p.numKeys;i++){
            var value=p.keyValue(i), next=i<p.numKeys?p.keyValue(i+1):value;
            var span=i<p.numKeys?p.keyTime(i+1)-p.keyTime(i):1;
            if(typeof value==='number'){value=[value];next=[next];}
            var arrive=[],depart=[];
            for(var j=0;j<value.length;j++){
                arrive.push(new KeyframeEase(0,60));
                depart.push(new KeyframeEase(.4*(next[j]-value[j])/span,25));
            }
            p.setInterpolationTypeAtKey(i,KeyframeInterpolationType.BEZIER,KeyframeInterpolationType.BEZIER);
            p.setTemporalAutoBezierAtKey(i,false);
            p.setTemporalContinuousAtKey(i,false);
            p.setTemporalEaseAtKey(i,arrive,depart);
        }
    }
    function popSingle(c,d,apply){
        var a=c.selectedLayers,n=0,i,l,s,o,t=c.time,v,peak,zero,j,opacity,err=[];
        if(apply && (typeof d!=='number'||!isFinite(d)||d<.05||d>2))return 'Invalid duration.';
        if(apply)app.beginUndoGroup('MotionLab: Pop In');
        try{for(i=0;i<a.length;i++){
            l=a[i];if(l.locked||t<l.inPoint||t>=l.outPoint||!popSingleTarget(l))continue;
            if(!apply){n++;continue;}
            if(t+d>l.outPoint+1e-7){err.push('Not enough time after the playhead.');continue;}
            s=tr(l,'ADBE Scale');o=tr(l,'ADBE Opacity');v=s.value;opacity=o.value;peak=[];zero=[];
            for(j=0;j<v.length;j++){zero.push(0);peak.push(1.08*v[j]);}
            try{
                s.setValueAtTime(t,zero);s.setValueAtTime(t+d*.6,peak);s.setValueAtTime(t+d,v);
                o.setValueAtTime(t,0);o.setValueAtTime(t+d*.5,opacity);
                popTiming(s);popTiming(o);
                n++;
            }catch(e){while(s.numKeys)s.removeKey(s.numKeys);while(o.numKeys)o.removeKey(o.numKeys);s.setValue(v);o.setValue(opacity);err.push(e.toString());}
        }}finally{if(apply)app.endUndoGroup();}
        if(!apply)return (n?'1|':'0|')+(n?n+' compatible target(s)':'Select layers at the playhead with unanimated Scale and Opacity.');
        return n+' applied'+(err.length?' · '+err.length+' failed: '+err[0]:'');
    }
    $.global.MotionLabCEP={selection:function(id){if(id==='pop-single'){var pc=comp();return pc?popSingle(pc,0,false):'0|Open a composition';}var r=$.global.ML13.get(id);if(!r)return base.selection(id);var c=comp();if(!c)return '0|Open a composition';var n=targets(c,r).length;return (n?'1':'0')+'|'+(n?n+' compatible target(s)':r.mode==='curve'?'Select two adjacent scalar keyframes.':r.mode==='selected'?'Select compatible properties with at least two keyframes.':'Select compatible unlocked layers.');},apply:function(id,a,b,d,dir){
        if(id==='pop-single'){var pc=comp();return pc?popSingle(pc,a,true):'Open a composition';}
        var r=$.global.ML13.get(id),c,list,i,n=0,errors=[],vals=[a,b,d],ctr=[0,0];if(!r)return base.apply(id,a,b,d,dir);c=comp();if(!c)return 'Open a composition';
        for(i=0;i<r.fields.length;i++)if(typeof vals[i]!=='number'||!isFinite(vals[i])||vals[i]<r.fields[i][1]||vals[i]>r.fields[i][2])return 'Invalid settings.';
        list=targets(c,r);if(!list.length)return 'No compatible targets.';
        if(r.extra==='orbit'){
            var parent=list[0].parent;
            for(i=0;i<list.length;i++){if(list[i].parent!==parent)return 'Carousel requires layers in the same parent space.';var v=target(list[i],r).valueAtTime(c.time,true);ctr[0]+=v[0]/list.length;ctr[1]+=v[1]/list.length;}
        }
        app.beginUndoGroup('MotionLab: '+r.name);try{for(i=0;i<list.length;i++)try{applyOne(c,list[i],r,a,b,d,i,list.length,ctr,dir);n++;}catch(e){errors.push(e.toString());}}finally{app.endUndoGroup();}
        return n+' applied'+(errors.length?' · '+errors.length+' failed: '+errors[0]:'');
    }};
}($.global.MotionLabCEP));

/* Liquid Glass: insert a masked adjustment layer and an editable shape rim. */
(function (api) {
    var select=api.selection;
    api.selection=function(id){
        if(id!=='ml-liquid-glass')return select(id);
        var c=app.project&&app.project.activeItem;
        return c instanceof CompItem?'1|'+c.name+' · '+c.width+' × '+c.height:'0|Open a composition';
    };
    api.insertLiquid=function(v,hex){
        var c=app.project&&app.project.activeItem;
        if(!(c instanceof CompItem))return 'Open a composition.';
        var limits=[[120,1200],[80,800],[0,400],[0,100],[0,100]],i;
        if(!v||v.length!==5||!/^#[0-9a-f]{6}$/i.test(hex))return 'Invalid glass settings.';
        for(i=0;i<5;i++)if(typeof v[i]!=='number'||!isFinite(v[i])||v[i]<limits[i][0]||v[i]>limits[i][1])return 'Invalid glass settings.';
        var w=v[0],h=v[1],r=Math.min(v[2],w/2,h/2),k=.55228475*r,x=c.width/2,y=c.height/2;
        var tint=[],glass=null,rim=null,source=null,shape=new Shape();
        for(i=1;i<6;i+=2)tint.push(parseInt(hex.substr(i,2),16)/255);
        shape.vertices=[[x-w/2+r,y-h/2],[x+w/2-r,y-h/2],[x+w/2,y-h/2+r],[x+w/2,y+h/2-r],[x+w/2-r,y+h/2],[x-w/2+r,y+h/2],[x-w/2,y+h/2-r],[x-w/2,y-h/2+r]];
        shape.closed=true;shape.inTangents=[[ -k,0],[0,0],[0,-k],[0,0],[k,0],[0,0],[0,k],[0,0]];shape.outTangents=[[0,0],[k,0],[0,0],[0,k],[0,0],[-k,0],[0,0],[0,-k]];
        app.beginUndoGroup('MotionLab: Insert Liquid Glass');
        try{
            glass=c.layers.addSolid([1,1,1],'MotionLab - Frost Blur',c.width,c.height,c.pixelAspect,c.duration);source=glass.source;
            glass.adjustmentLayer=true;
            var mask=glass.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');
            mask.name='Glass bounds';mask.property('ADBE Mask Shape').setValue(shape);
            var blur=glass.property('ADBE Effect Parade').addProperty('ADBE Gaussian Blur 2');blur.property(1).setValue(v[3]);blur.property(3).setValue(1);
            rim=c.layers.addShape();rim.name='MotionLab - Liquid Glass rim';
            var path=rim.property('ADBE Root Vectors Group').addProperty('ADBE Vector Shape - Rect');
            path.property('ADBE Vector Rect Size').setValue([w,h]);path.property('ADBE Vector Rect Roundness').setValue(r);
            var g=rim.property('ADBE Root Vectors Group'),fill=g.addProperty('ADBE Vector Graphic - Fill');
            fill.property('ADBE Vector Fill Color').setValue([.84,.92,1]);fill.property('ADBE Vector Fill Opacity').setValue(16);
            var halo=g.addProperty('ADBE Vector Graphic - Stroke');halo.property('ADBE Vector Stroke Color').setValue(tint);halo.property('ADBE Vector Stroke Width').setValue(8);halo.property('ADBE Vector Stroke Opacity').setValue(v[4]*.23);
            var stroke=g.addProperty('ADBE Vector Graphic - Stroke');stroke.property('ADBE Vector Stroke Color').setValue(tint);stroke.property('ADBE Vector Stroke Width').setValue(2);stroke.property('ADBE Vector Stroke Opacity').setValue(v[4]);
            return 'Liquid Glass inserted. Edit the mask, Frost Blur, or rim in the timeline.';
        }catch(e){if(rim)rim.remove();if(glass)glass.remove();if(source&&source.usedIn.length===0)source.remove();return 'Could not insert Liquid Glass: '+e.toString();}
        finally{app.endUndoGroup();}
    };
}($.global.MotionLabCEP));
