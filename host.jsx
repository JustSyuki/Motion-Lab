/* MotionLab Studio: After Effects side of the CEP panel. */
$.global.MotionLabCEP = (function () {
    var marker = '// MotionLab Studio v1\n';
    var legacy = '// MotionLab Test v1\n';
    function property(layer, id) {
        var tr = layer.property('ADBE Transform Group');
        return tr ? tr.property(id === 'fade' ? 'ADBE Opacity' : id === 'bump' ? 'ADBE Position' : 'ADBE Scale') : null;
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
    function easingApply(comp, influence) {
        var targets=easingTargets(comp), count=0, failed=0, i,t,p,bez=KeyframeInterpolationType.BEZIER;
        if (!targets.length) return 'Sélectionne deux clés voisines sur une propriété scalaire, par exemple Opacité.';
        app.beginUndoGroup('MotionLab : Accélération douce');
        try {
            for (i=0;i<targets.length;i++) {
                t=targets[i]; p=t.prop;
                try {
                    var first=p.keyInTemporalEase(t.a), last=p.keyOutTemporalEase(t.b);
                    p.setInterpolationTypeAtKey(t.a,p.keyInInterpolationType(t.a),bez);
                    p.setInterpolationTypeAtKey(t.b,bez,p.keyOutInterpolationType(t.b));
                    p.setTemporalAutoBezierAtKey(t.a,false); p.setTemporalAutoBezierAtKey(t.b,false);
                    p.setTemporalContinuousAtKey(t.a,false); p.setTemporalContinuousAtKey(t.b,false);
                    p.setTemporalEaseAtKey(t.a,first,[new KeyframeEase(0,influence)]);
                    p.setTemporalEaseAtKey(t.b,[new KeyframeEase(0,influence)],last);
                    count++;
                } catch(e) { failed++; }
            }
        } finally {app.endUndoGroup();}
        return count+' segment(s) ajusté(s)'+(failed?' · '+failed+' en erreur. Annuler pour revenir en arrière.':'.');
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
                if (!prop || !prop.canSetExpression || (id === 'bump' && prop.dimensionsSeparated)) continue;
                current = prop.expression || '';
                if (!current || current.indexOf(marker) === 0 || current.indexOf(legacy) === 0) list.push(layer);
            }
        }
        list.sort(function(a,b) { return a.index-b.index; });
        return { comp: comp, list: list, total: all.length };
    }
    function fade(a,b) {
        return marker + 'var di='+a+',dt='+b+';\n' +
            'var f=di+dt>outPoint-inPoint?(outPoint-inPoint)/(di+dt):1;\n' +
            'var x=di>0?ease(time,inPoint,inPoint+di*f,0,1):1;\n' +
            'var y=dt>0?ease(time,outPoint-dt*f,outPoint,1,0):1;\nvalue*x*y;';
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
            var sel = selectors.numProperties ? selectors.property(1) : selectors.addProperty('ADBE Text Selector');
            sel.property('ADBE Text Percent Start').setValue(0);
            sel.property('ADBE Text Percent End').setValue(100);
            var adv = sel.property('ADBE Text Range Advanced');
            var amount = adv.property('ADBE Text Selector Max Amount');
            if (!amount) throw new Error('Quantité du sélecteur introuvable.');
            var start = out ? layer.outPoint-a : layer.inPoint;
            amount.setValueAtTime(start,out?0:100);
            amount.setValueAtTime(start+a,out?100:0);
            var stop = [new KeyframeEase(0,33.333)];
            amount.setTemporalEaseAtKey(1,stop,stop);
            amount.setTemporalEaseAtKey(2,stop,stop);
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
            else if(id==='slide' && unitOrBounce!==1) throw new Error('Ce sélecteur ne permet pas de choisir cette unité.');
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
                return (count?'1':'0')+'|'+(count?count+' segment(s) sélectionné(s)':'Sélectionne 2 clés voisines sur une propriété scalaire (ex. Opacité).');
            }
            var s=selection(id);
            return s.comp ? (s.list.length?'1':'0')+'|'+s.comp.name+' : '+s.list.length+'/'+s.total+' compatible(s)' : '0|Ouvre une composition';
        },
        apply: function(id,a,b,c,dir) {
            if(id==='ease') {
                var comp=app.project && app.project.activeItem;
                return valid(a,10,49) && comp instanceof CompItem ? easingApply(comp,a) : 'Sélection ou influence invalide.';
            }
            if (id === 'fade' ? !(valid(a,0,2)&&valid(b,0,2)&&a+b>0) :
                id === 'pop' ? !(valid(a,.05,2)&&valid(b,0,.4)&&valid(c,0,100)) :
                id === 'bump' ? !(valid(a,.1,2)&&valid(b,0,160)&&valid(c,1,6)) :
                id === 'reveal' ? !(valid(a,.1,3)&&valid(b,0,40)&&valid(c,10,100)&&(dir===0||dir===1)) :
                id === 'slide' ? !(valid(a,.2,3)&&valid(b,0,200)&&c===1&&(dir===0||dir===1)) :
                id === 'rotate' ? !(valid(a,.2,3)&&valid(b,0,180)&&valid(c,1,5)&&(dir===0||dir===1)) : true) return 'Réglages invalides.';
            var s=selection(id), done=0, tooShort=0, errors=[];
            if (!s.list.length) return 'Aucun calque compatible.';
            app.beginUndoGroup('MotionLab Studio');
            try {
                for (var i=0;i<s.list.length;i++) {
                    var layer=s.list[i], offset=done*b;
                    if (id!=='fade' && a+(id==='pop'?offset:0)>layer.outPoint-layer.inPoint+1e-8) { tooShort++; continue; }
                    try {
                        if (id==='reveal') reveal(layer,a,b,c,dir===1);
                        else if (id==='slide'||id==='rotate') textStagger(layer,id,a,b,c,dir===1);
                        else installExpression(property(layer,id),id==='fade'?fade(a,b):id==='bump'?bump(a,b,c):pop(a,offset,c));
                        done++;
                    } catch (e) { errors.push(layer.name+': '+e.toString()); }
                }
            } finally { app.endUndoGroup(); }
            return done+' appliqué(s) · '+(s.total-s.list.length)+' incompatible(s) · '+tooShort+' trop court(s)'+(errors.length?' · '+errors.length+' erreur(s), dont : '+errors[0]:'');
        }
    };
}());
