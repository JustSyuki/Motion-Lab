/* Shared catalog of MotionLab presets. ES3-compatible for ExtendScript. */
var ML13 = (function () {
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
