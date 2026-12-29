import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Starts every landing-page effect. Returns a cleanup function. */
export function initLanding() {
window.gsap = gsap;
window.ScrollTrigger = ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const undo = [];
const addEventListener = (type, fn, options) => {
  window.addEventListener(type, fn, options);
  undo.push(() => window.removeEventListener(type, fn, options));
};
const media = () => { const mm = gsap.matchMedia(); undo.push(() => mm.revert()); return mm; };
const tick = (fn) => { gsap.ticker.add(fn); undo.push(() => gsap.ticker.remove(fn)); };
const head = (el) => { document.head.appendChild(el); undo.push(() => el.remove()); };

const BIRDS = { pip: '/talkingbirds/pip.webp',rio: '/talkingbirds/rio.webp',sunny: '/talkingbirds/sunny.webp',ruby: '/talkingbirds/ruby.webp',ollie: '/talkingbirds/ollie.webp' };


    (function () {
      var birds = [
        {
          name: 'Pip • Friendly',
          badge: 'Expressive Warmth',
          img: BIRDS.pip,
          alt: 'Pip cartoon parrot voice mascot',
          duration: '0:08',
          quote: '"Hey there! Paste your notes or story here—I\'ll read it aloud with natural warmth and rhythm."'
        },
        {
          name: 'Rio • Upbeat',
          badge: 'Crisp & Energetic',
          img: BIRDS.rio,
          alt: 'Rio cartoon macaw voice mascot',
          duration: '0:07',
          quote: '"Good morning! Let\'s turn your blog post into a crisp, energetic podcast in one click."'
        },
        {
          name: 'Sunny • Bright',
          badge: 'Playful Storyteller',
          img: BIRDS.sunny,
          alt: 'Sunny cartoon cockatoo voice mascot',
          duration: '0:08',
          quote: '"Ready to bring your characters to life? Every word lands with clear emotion and timing."'
        },
        {
          name: 'Ruby • Bold',
          badge: 'Studio Narrator',
          img: BIRDS.ruby,
          alt: 'Ruby cartoon red bird voice mascot',
          duration: '0:07',
          quote: '"Sharp, confident, and easy to follow—ideal for product demos, explainers, and reels."'
        },
        {
          name: 'Ollie • Calm',
          badge: 'Focused Narration',
          img: BIRDS.ollie,
          alt: 'Ollie cartoon owl voice mascot',
          duration: '0:09',
          quote: '"Take a breath and listen. I\'m built for long articles, bedtime stories, and focused study."'
        }
      ];

      var currentIndex = 0;
      var isPlaying = false;
      var progressInterval = null;
      var elapsedSeconds = 0;
      var speeds = ['1.0x', '1.2x', '1.5x'];
      var speedIndex = 0;

      var activeImg = document.getElementById('active-bird-img');
      var prevPeekImg = document.getElementById('peek-prev-img');
      var nextPeekImg = document.getElementById('peek-next-img');
      var voiceName = document.getElementById('voice-name');
      var transcript = document.getElementById('bird-transcript');
      var playerTime = document.getElementById('player-time');
      var playerToggle = document.getElementById('player-toggle');
      var playerIcon = document.getElementById('player-icon');
      var speedToggle = document.getElementById('speed-toggle');

      function renderBird(index) {
        currentIndex = (index + birds.length) % birds.length;
        var prevIndex = (currentIndex - 1 + birds.length) % birds.length;
        var nextIndex = (currentIndex + 1) % birds.length;
        var bird = birds[currentIndex];

        activeImg.style.opacity = '0.35';
        activeImg.style.transform = 'scale(0.94)';
        setTimeout(function () {
          activeImg.src = bird.img;
          activeImg.alt = bird.alt;
          activeImg.style.opacity = '1';
          activeImg.style.transform = 'scale(1)';
        }, 120);

        prevPeekImg.src = birds[prevIndex].img;
        nextPeekImg.src = birds[nextIndex].img;
        voiceName.textContent = bird.name;
        transcript.textContent = bird.quote;
        elapsedSeconds = 0;
        playerTime.textContent = '0:00 / ' + bird.duration;

        stopPlayback();
      }

      function stopPlayback() {
        isPlaying = false;
        playerIcon.textContent = 'play_arrow';
        playerToggle.setAttribute('aria-label', 'Play voice sample');
        if (progressInterval) {
          clearInterval(progressInterval);
          progressInterval = null;
        }
        try {
          if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
          }
        } catch (e) {}
      }

      function startPlayback() {
        isPlaying = true;
        playerIcon.textContent = 'pause';
        playerToggle.setAttribute('aria-label', 'Pause voice sample');
        var totalSec = parseInt(birds[currentIndex].duration.split(':')[1], 10) || 8;
        progressInterval = setInterval(function () {
          elapsedSeconds++;
          if (elapsedSeconds >= totalSec) {
            elapsedSeconds = 0;
            stopPlayback();
          }
          var formatted = '0:0' + elapsedSeconds + ' / ' + birds[currentIndex].duration;
          playerTime.textContent = formatted;
        }, 1000);

        try {
          if (window.speechSynthesis) {
            var utter = new SpeechSynthesisUtterance(birds[currentIndex].quote.replace(/"/g, ''));
            utter.rate = parseFloat(speeds[speedIndex]);
            window.speechSynthesis.speak(utter);
          }
        } catch (e) {}
      }

      document.getElementById('carousel-prev').addEventListener('click', function () {
        renderBird(currentIndex - 1);
      });
      document.getElementById('carousel-next').addEventListener('click', function () {
        renderBird(currentIndex + 1);
      });
      document.getElementById('peek-prev-btn').addEventListener('click', function () {
        renderBird(currentIndex - 1);
      });
      document.getElementById('peek-next-btn').addEventListener('click', function () {
        renderBird(currentIndex + 1);
      });
      playerToggle.addEventListener('click', function () {
        if (isPlaying) {
          stopPlayback();
        } else {
          startPlayback();
        }
      });
      speedToggle.addEventListener('click', function () {
        speedIndex = (speedIndex + 1) % speeds.length;
        speedToggle.querySelector('span').textContent = speeds[speedIndex];
      });

      // Interactive 4-Card Expanding Showcase
      var showcaseCards = Array.prototype.slice.call(document.querySelectorAll('.showcase-card'));
      var showcaseCounter = document.getElementById('showcase-counter');
      var showcaseIndex = 0;

      function setShowcase(index) {
        showcaseIndex = (index + showcaseCards.length) % showcaseCards.length;
        showcaseCounter.textContent = '0' + (showcaseIndex + 1);
        showcaseCards.forEach(function (card, idx) {
          var expanded = card.querySelector('.showcase-expanded');
          var collapsed = card.querySelector('.showcase-collapsed');
          if (idx === showcaseIndex) {
            card.classList.remove('flex-1');
            card.classList.add('flex-[4]');
            expanded.classList.remove('hidden');
            expanded.classList.add('flex');
            collapsed.classList.add('hidden');
            collapsed.classList.remove('flex');
          } else {
            card.classList.remove('flex-[4]');
            card.classList.add('flex-1');
            expanded.classList.add('hidden');
            expanded.classList.remove('flex');
            collapsed.classList.remove('hidden');
            collapsed.classList.add('flex');
          }
        });
      }

      showcaseCards.forEach(function (card, idx) {
        card.addEventListener('click', function () {
          setShowcase(idx);
        });
      });

      document.getElementById('showcase-prev').addEventListener('click', function () {
        setShowcase(showcaseIndex - 1);
      });
      document.getElementById('showcase-next').addEventListener('click', function () {
        setShowcase(showcaseIndex + 1);
      });

      // Live WebGL GLSL Liquid Glass Silk Shader
      (function initShader() {
        var canvas = document.getElementById('statement-shader');
        if (!canvas) return;
        var gl = canvas.getContext('webgl', { alpha: true, antialias: true });
        if (!gl) return;

        var vsSource = [
          'attribute vec2 a_pos;',
          'void main() {',
          '  gl_Position = vec4(a_pos, 0.0, 1.0);',
          '}'
        ].join('\n');

        var fsSource = [
          'precision mediump float;',
          'uniform vec2 u_res;',
          'uniform float u_time;',
          'void main() {',
          '  vec2 uv = gl_FragCoord.xy / u_res.xy;',
          '  float t = u_time * 0.35;',
          '  float w1 = sin(uv.x * 4.2 + t + cos(uv.y * 3.1 - t * 0.7));',
          '  float w2 = cos(uv.y * 5.0 - t * 0.8 + sin(uv.x * 2.8 + t * 0.5));',
          '  float w3 = sin((uv.x + uv.y) * 3.6 + t * 0.6);',
          '  float wave = (w1 + w2 + w3) / 3.0;',
          '  vec3 base = vec3(0.96, 0.96, 0.975);',
          '  vec3 pearl = vec3(0.99, 0.99, 1.0);',
          '  vec3 cool = vec3(0.89, 0.905, 0.935);',
          '  vec3 col = mix(base, pearl, smoothstep(-0.3, 0.7, wave));',
          '  col = mix(col, cool, smoothstep(0.35, 0.95, sin(wave * 2.4 + uv.x * 2.0)) * 0.55);',
          '  gl_FragColor = vec4(col, 1.0);',
          '}'
        ].join('\n');

        function compile(type, src) {
          var s = gl.createShader(type);
          gl.shaderSource(s, src);
          gl.compileShader(s);
          return s;
        }

        var prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSource));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSource));
        gl.linkProgram(prog);
        gl.useProgram(prog);

        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'a_pos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        var uRes = gl.getUniformLocation(prog, 'u_res');
        var uTime = gl.getUniformLocation(prog, 'u_time');

        function resize() {
          var dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
          canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
          gl.viewport(0, 0, canvas.width, canvas.height);
        }
        resize();
        window.addEventListener('resize', resize);

        var start = performance.now();
        function frame(now) {
          gl.uniform2f(uRes, canvas.width, canvas.height);
          gl.uniform1f(uTime, (now - start) * 0.001);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      })();
    })();
  

(function(){
if(!window.gsap||!window.ScrollTrigger)return;
gsap.registerPlugin(ScrollTrigger);
var mm=media();
mm.add('(prefers-reduced-motion: no-preference)',function(){
  var q=function(s){return document.querySelector(s)};
  var h1=q('#home h1'),bird=q('#active-bird-img'),target=q('#products'),old=h1.innerHTML;
  h1.innerHTML=old.split(/<br\s*\/?>/).map(function(l){return '<span style="display:block;overflow:hidden;padding-bottom:.08em"><span class="ln" style="display:block">'+l+'</span></span>'}).join('');
  gsap.timeline({defaults:{ease:'expo.out',duration:1.1}})
    .from('header nav',{y:-80,autoAlpha:0})
    .from('#home h1 .ln',{yPercent:110,stagger:.12},'-=.8')
    .from('#home h1 + p',{y:24,autoAlpha:0},'-=.85')
    .from(bird.closest('section'),{y:60,autoAlpha:0,clearProps:'all'},'-=.9');

  var fly=document.createElement('div'),img=new Image(),bubble=document.createElement('div');
  fly.style.cssText='position:fixed;left:0;top:0;z-index:25;pointer-events:none;visibility:hidden';
  img.alt='';img.style.cssText='width:100%;height:100%;object-fit:contain';
  bubble.textContent='Hey! Ready to choose your voice?';
  bubble.style.cssText='position:absolute;right:80%;top:0;width:190px;padding:10px 14px;border-radius:18px 18px 4px 18px;background:#1D1D1F;color:#fff;font:500 14px/1.35 Rubik,sans-serif';
  fly.append(img,bubble);document.body.appendChild(fly);
  gsap.set(bubble,{autoAlpha:0,scale:.6,transformOrigin:'100% 100%'});
  var say=gsap.to(bubble,{autoAlpha:1,scale:1,duration:.45,ease:'back.out(2)',paused:true});
  var st={p:0};
  gsap.to(st,{p:1,ease:'none',scrollTrigger:{trigger:target,start:'top 90%',end:'top 45%',scrub:.8}});
  function draw(){
    var p=st.p,on=p>.001;
    fly.style.visibility=on?'visible':'hidden';
    bird.style.visibility=on?'hidden':'';
    if(!on){say.reverse();return}
    if(img.src!==bird.src)img.src=bird.src;
    var a=bird.getBoundingClientRect(),t=target.getBoundingClientRect(),
        size=innerWidth<768?96:170,e=gsap.parseEase('power2.inOut')(p),arc=Math.sin(Math.PI*p),
        w=a.width+(size-a.width)*e,
        x=a.left+(t.right-size-24-a.left)*e+arc*60,
        y=a.top+(t.top-size*.88-a.top)*e-arc*110+Math.sin(p*Math.PI*10)*10*arc;
    fly.style.width=fly.style.height=w+'px';
    fly.style.transform='translate3d('+x+'px,'+y+'px,0)';
    img.style.transform='rotate('+(-14*arc+Math.sin(p*Math.PI*14)*5*arc)+'deg)';
    p>.98?say.play():say.reverse();
  }
  tick(draw);

  gsap.utils.toArray('#about > *, #pricing > *').forEach(function(el){
    gsap.from(el,{y:56,autoAlpha:0,duration:1,ease:'expo.out',clearProps:'all',scrollTrigger:{trigger:el,start:'top 88%'}});
  });
  gsap.from('.showcase-card',{clipPath:'inset(100% 0 0 0 round 24px)',duration:1.1,stagger:.1,ease:'expo.out',clearProps:'clipPath',scrollTrigger:{trigger:target,start:'top 80%'}});
  var big=q('[aria-label="Voice quality statement"] h2');
  if(big)gsap.fromTo(big,{scale:.82,autoAlpha:.15},{scale:1,autoAlpha:1,ease:'none',scrollTrigger:{trigger:big,start:'top 90%',end:'center 55%',scrub:true}});

  var offs=[];
  if(matchMedia('(pointer:fine)').matches)gsap.utils.toArray('.apple-pill-btn').forEach(function(b){
    function mv(ev){var r=b.getBoundingClientRect();gsap.to(b,{x:(ev.clientX-r.left-r.width/2)*.25,y:(ev.clientY-r.top-r.height/2)*.35,duration:.4})}
    function out(){gsap.to(b,{x:0,y:0,duration:.6,ease:'elastic.out(1,.4)'})}
    b.addEventListener('mousemove',mv);b.addEventListener('mouseleave',out);
    offs.push(function(){b.removeEventListener('mousemove',mv);b.removeEventListener('mouseleave',out)});
  });
  return function(){gsap.ticker.remove(draw);fly.remove();bird.style.visibility='';h1.innerHTML=old;offs.forEach(function(f){f()})};
});
})();


(function(){
if(!window.gsap||!window.ScrollTrigger)return;
var $=function(s){return document.querySelector(s)},$$=function(s){return gsap.utils.toArray(s)};
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches,d=calm?0:1;

// drag / swipe helper
function swipe(el,move,end){
  var sx,sy,dx,dy,down=false,moved=false;
  el.style.touchAction='pan-y';el.style.userSelect='none';
  el.addEventListener('dragstart',function(e){e.preventDefault()});
  el.addEventListener('pointerdown',function(e){if(e.button)return;down=true;moved=false;sx=e.clientX;sy=e.clientY;dx=dy=0});
  addEventListener('pointermove',function(e){if(!down)return;dx=e.clientX-sx;dy=e.clientY-sy;if(Math.abs(dx)>8)moved=true;if(moved)move(dx,dy)});
  function up(){if(!down)return;down=false;if(moved)end(dx,dy)}
  addEventListener('pointerup',up);addEventListener('pointercancel',up);
  el.addEventListener('click',function(e){if(moved&&e.isTrusted){e.stopPropagation();e.preventDefault();moved=false}},true);
}

// 1. hero carousel
var bird=$('#active-bird-img'),holder=bird.parentNode,stage=holder.parentNode;
function turn(dir){
  if(!d)return;
  gsap.timeline({overwrite:true})
    .to(holder,{x:-dir*80,rotation:-dir*10,scale:.85,autoAlpha:0,duration:.12,ease:'power2.in'})
    .set(holder,{x:dir*110,rotation:dir*12})
    .to(holder,{x:0,rotation:0,scale:1,autoAlpha:1,duration:.8,ease:'elastic.out(1,.65)'});
  gsap.fromTo('#peek-prev-img,#peek-next-img',{x:dir*34,scale:.7},{x:0,scale:1,duration:.6,ease:'back.out(1.6)',stagger:.05});
  gsap.fromTo(['#voice-name','#bird-transcript'],{y:12,autoAlpha:0},{y:0,autoAlpha:1,duration:.5,delay:.12,stagger:.06});
}
[['#carousel-prev',-1],['#peek-prev-btn',-1],['#carousel-next',1],['#peek-next-btn',1]].forEach(function(a){$(a[0]).addEventListener('click',function(){turn(a[1])})});
holder.style.cursor='grab';
swipe(stage,function(x){gsap.set(holder,{x:x*.6,rotation:x*.06})},function(x){
  if(Math.abs(x)>60)$(x<0?'#carousel-next':'#carousel-prev').click();
  else gsap.to(holder,{x:0,rotation:0,duration:.7,ease:'elastic.out(1,.5)'});
});

// 2. showcase: scroll + drag
var track=$('#showcase-track'),cards=$$('.showcase-card'),cur=0,pin=null;
cards.forEach(function(c,i){c.addEventListener('click',function(){
  if(i===cur)return;cur=i;
  if(d)gsap.fromTo(c.querySelectorAll('h2,p,img'),{y:34,autoAlpha:0},{y:0,autoAlpha:1,duration:.7,delay:.12,stagger:.07,ease:'expo.out',overwrite:true});
})});
function go(i){
  i=Math.max(0,Math.min(cards.length-1,i));
  if(pin&&pin.isActive)scrollTo({top:pin.start+(i+.5)/cards.length*(pin.end-pin.start),behavior:'smooth'});
  else cards[i].click();
}
ScrollTrigger.config({ignoreMobileResize:true});
media().add('(min-height:560px) and (prefers-reduced-motion:no-preference)',function(){
  pin=ScrollTrigger.create({trigger:'#products',start:'center center',end:'+=1600',pin:true,pinSpacing:true,refreshPriority:1,
    onUpdate:function(s){var i=Math.min(cards.length-1,Math.floor(s.progress*cards.length));if(i!==cur)cards[i].click()}});
  return function(){pin=null};
});
track.style.cursor='grab';
swipe(track,function(x){gsap.set(track,{x:x*.25,skewX:x*-.015})},function(x){
  gsap.to(track,{x:0,skewX:0,duration:.8*d,ease:'elastic.out(1,.45)'});
  if(Math.abs(x)>60)go(cur+(x<0?1:-1));
});

// 3. text section: shader + draggable letters
var sec=$('[aria-label="Voice quality statement"]'),h=sec.querySelector('h2'),text=h.textContent.trim();
h.setAttribute('aria-label',text);
h.innerHTML=text.split(/\s+/).map(function(w){return '<span aria-hidden="true" style="display:inline-block;white-space:nowrap">'+w.split('').map(function(c){return '<span class="ch" style="display:inline-block">'+c+'</span>'}).join('')+'</span>'}).join(' ');
var chars=$$('.ch'),m={x:.5,y:.5,f:0};
if(d){
  h.style.cursor='grab';
  swipe(h,function(x,y){chars.forEach(function(c,i){var k=.35+.65*Math.sin((i+.5)/chars.length*Math.PI);gsap.to(c,{x:x*k,y:y*k,rotation:x*.08*k,duration:.3+i*.02,overwrite:true})});m.f=Math.min(1,Math.abs(x)/200)},
    function(){gsap.to(chars,{x:0,y:0,rotation:0,duration:1.4,ease:'elastic.out(1,.35)',stagger:.015,overwrite:true})});
  chars.forEach(function(c){c.addEventListener('pointerenter',function(){gsap.fromTo(c,{y:-18,scaleY:1.15},{y:0,scaleY:1,duration:.8,ease:'elastic.out(1,.4)'})})});
}
sec.addEventListener('pointermove',function(e){var r=sec.getBoundingClientRect();gsap.to(m,{x:(e.clientX-r.left)/r.width,y:1-(e.clientY-r.top)/r.height,duration:.5})});

var cv=$('#statement-fx'),gl=cv&&cv.getContext('webgl');
if(gl){
  var pr=gl.createProgram();
  [[gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],
   [gl.FRAGMENT_SHADER,'precision mediump float;uniform vec2 r,m;uniform float t,f;'+
    'void main(){vec2 uv=gl_FragCoord.xy/r,a=vec2(r.x/r.y,1.),p=uv*a;float dist=length(p-m*a);'+
    'p+=(p-m*a)*exp(-dist*4.)*(.35+f);p+=.035*sin(dist*30.-t*4.)*exp(-dist*5.);'+
    'for(int i=1;i<5;i++){float n=float(i);p+=.45/n*vec2(sin(n*p.y*1.7+t*.3),cos(n*p.x*1.5-t*.25));}'+
    'vec3 c=.5+.5*cos(6.283*(p.x*.22+p.y*.18+vec3(0.,.33,.67)));'+
    'vec3 col=mix(vec3(.965),c,.3+.2*sin(p.x*2.+p.y)+.25*exp(-dist*3.));'+
    'col+=.16*pow(abs(sin(p.x*3.+p.y*2.)),12.);gl_FragColor=vec4(col,1.);}']
  ].forEach(function(s){var o=gl.createShader(s[0]);gl.shaderSource(o,s[1]);gl.compileShader(o);gl.attachShader(pr,o)});
  gl.linkProgram(pr);gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  var U={};['r','m','t','f'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
  var seen=true;new IntersectionObserver(function(e){seen=e[0].isIntersecting}).observe(sec);
  var draw=function(t){
    var w=cv.clientWidth,hh=cv.clientHeight,q=Math.min(devicePixelRatio||1,1.5);
    if(cv.width!==Math.floor(w*q)||cv.height!==Math.floor(hh*q)){cv.width=w*q;cv.height=hh*q;gl.viewport(0,0,cv.width,cv.height)}
    gl.uniform2f(U.r,cv.width,cv.height);gl.uniform2f(U.m,m.x,m.y);gl.uniform1f(U.t,t);gl.uniform1f(U.f,m.f);
    gl.drawArrays(gl.TRIANGLES,0,3);m.f*=.95;
  };
  draw(0);if(d)tick(function(t){if(seen)draw(t)});
}
ScrollTrigger.sort();ScrollTrigger.refresh();
})();


(function(){
if(!window.gsap||!window.ScrollTrigger)return;
media().add({all:'(prefers-reduced-motion:no-preference)',wide:'(min-width:1024px)'},function(ctx){
  if(!ctx.conditions.all)return;
  var wide=ctx.conditions.wide;
  // hero carousel: opens out in layers while scrolling away
  var hero={trigger:'#home',start:'top top',end:'+=550',scrub:.6};
  function move(sel,v){if(document.querySelector(sel)){v.ease='none';v.immediateRender=false;v.scrollTrigger=hero;
    var from={x:0,y:0,rotation:0,scale:1};gsap.fromTo(sel,from,v)}}
  ['#peek-prev-btn','#peek-next-btn'].forEach(function(s){document.querySelector(s).style.transition='opacity .3s'});
  move('#peek-prev-btn',{x:-70,y:50,rotation:-18,scale:.8});
  move('#peek-next-btn',{x:70,y:50,rotation:18,scale:.8});
  move('.liquid-glass-player',{y:-28,scale:1.05});
  move('.liquid-glass-transcript',{y:-48});

  // showcase carousel: cards fly in with the scroll
  gsap.utils.toArray('.showcase-card').forEach(function(c,i){
    gsap.fromTo(c,wide?{y:140+i*50,rotation:6}:{x:i%2?90:-90,rotation:i%2?5:-5,scale:.9,autoAlpha:.2},
      {x:0,y:0,rotation:0,scale:1,autoAlpha:1,ease:'none',immediateRender:true,
       scrollTrigger:{trigger:wide?'#products':c,start:'top 100%',end:wide?'top 55%':'top 65%',scrub:.6}});
  });
});
ScrollTrigger.sort();ScrollTrigger.refresh();
})();


(function(){
var sec=document.querySelector('#pricing');if(!sec)return;
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var cards=[].slice.call(sec.querySelector('.grid').children);
var css=document.createElement('style');
css.textContent='html{overflow-x:clip}#pricing{position:relative;isolation:isolate}'+
'#price-fx{position:absolute;z-index:-1;top:-80px;left:calc(50% - 50vw);width:100vw;height:calc(100% + 160px);pointer-events:none;-webkit-mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent)}'+
'.pfx{position:relative;transition:transform .25s ease-out,box-shadow .25s}'+
'.pfx::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:2px;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(260px circle at var(--x) var(--y),var(--c1),var(--c2) 35%,transparent 70%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}'+
'.pfx.on::after{opacity:1}.pfx.on{box-shadow:0 24px 60px -24px rgba(0,0,0,.28)}';
head(css);
var cv=document.createElement('canvas');cv.id='price-fx';cv.setAttribute('aria-hidden','true');sec.appendChild(cv);
var m={x:.5,y:.5,tx:.5,ty:.5,h:0,th:0},rip={x:0,y:0,t:-9},now=0;
function point(e){var r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width,y:1-(e.clientY-r.top)/r.height}}
sec.addEventListener('pointermove',function(e){var p=point(e);m.tx=p.x;m.ty=p.y});
sec.addEventListener('pointerdown',function(e){var p=point(e);m.tx=p.x;m.ty=p.y;rip={x:p.x,y:p.y,t:now}});
cards.forEach(function(c,i){
  if(!i)return;c.classList.add('pfx');var cc=[,['#d4d4da','#8e8e99'],['#08ed7e','#0a0f0c'],['#ffc23d','#ff6fae']][i];c.style.setProperty('--c1',cc[0]);c.style.setProperty('--c2',cc[1]);
  function off(){c.classList.remove('on');c.style.transform='';m.th=0}
  c.addEventListener('pointermove',function(e){
    var r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    c.classList.add('on');c.style.setProperty('--x',x+'px');c.style.setProperty('--y',y+'px');m.th=(i+1)/cards.length;
    if(!calm&&e.pointerType==='mouse')c.style.transform='perspective(900px) rotateX('+(.5-y/r.height)*7+'deg) rotateY('+(x/r.width-.5)*7+'deg) translateY(-6px)';
  });
  c.addEventListener('pointerleave',off);c.addEventListener('pointercancel',off);
});
var gl=cv.getContext('webgl',{antialias:false});if(!gl){cv.remove();return}
var hp=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision?'highp':'mediump';
var fs='precision '+hp+' float;uniform vec2 r,m;uniform vec3 k;uniform float t,h;'+
'float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}'+
'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}'+
'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}'+
'void main(){vec2 uv=gl_FragCoord.xy/r,s=vec2(r.x/r.y,1.),p=uv*s*1.6;float d=length((uv-m)*s);'+
'float age=t-k.z,rd=length((uv-k.xy)*s),w=sin((rd-age*.7)*28.)*exp(-pow((rd-age*.7)*7.,2.))*exp(-age*1.5)*step(0.,age);'+
'p+=(uv-m)*s*exp(-d*4.)*.9+w*.08;'+
'vec2 g=gl_FragCoord.xy/r*s*14.+vec2(t*.06,t*.04),id=floor(g),f=fract(g);'+
'float n=fbm(id*.16+vec2(t*.035,-t*.025));float glow=exp(-d*4.5);'+
'vec3 a=mix(vec3(.55,.45,1.),vec3(.2,.8,.85),smoothstep(.3,.6,n));a=mix(a,vec3(1.,.6,.72),smoothstep(.55,.75,fbm(id*.11-t*.03+7.)));'+
'vec3 col=mix(vec3(.975),a,smoothstep(.32,.75,n)*.34+glow*.3+w*.2);'+
'float line=max(step(f.x,.035),step(f.y,.035));col=mix(col,mix(vec3(.84,.84,.87),a,glow),line*.7);'+
'col+=(hs(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(col,1.);}';
var pr=gl.createProgram();
[[gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[gl.FRAGMENT_SHADER,fs]].forEach(function(a){var o=gl.createShader(a[0]);gl.shaderSource(o,a[1]);gl.compileShader(o);gl.attachShader(pr,o)});
gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(pr));cv.remove();return}
gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
var loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
var U={};['r','m','k','t','h'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
var seen=false;
function draw(ms){
  now=ms/1000;
  var q=Math.min(devicePixelRatio||1,innerWidth<768?1:1.25),w=Math.floor(cv.clientWidth*q),h=Math.floor(cv.clientHeight*q);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
  m.x+=(m.tx-m.x)*.03;m.y+=(m.ty-m.y)*.03;m.h+=(m.th-m.h)*.05;
  gl.uniform2f(U.r,w,h);gl.uniform2f(U.m,m.x,m.y);gl.uniform3f(U.k,rip.x,rip.y,rip.t);gl.uniform1f(U.t,calm?8:now);gl.uniform1f(U.h,m.h);
  gl.drawArrays(gl.TRIANGLES,0,3);
}
function loop(ms){if(!seen)return;draw(ms);if(!calm)requestAnimationFrame(loop)}
new IntersectionObserver(function(e){var v=e[0].isIntersecting;if(v&&!seen){seen=true;requestAnimationFrame(loop)}else seen=v}).observe(cv);
})();


(function(){
var grid=document.querySelector('#pricing .grid');if(!grid)return;
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var head='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec2 r,m;uniform float t,h,dk;'+
'float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}'+
'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}'+
'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}'+
'void main(){vec2 uv=gl_FragCoord.xy/r,s=vec2(1.,r.y/r.x),p=uv*s;float d=length((uv-m)*s),g=exp(-d*4.)*h,a=0.;vec3 c=vec3(0.);';
var looks={
 1:'p+=(uv-m)*s*exp(-d*3.5)*h*.45;p*=1.5;'+'for(int i=1;i<5;i++){float n=float(i);p+=.45/n*vec2(sin(n*p.y*1.6+t*.11),cos(n*p.x*1.4-t*.09));}'+'float x=.5+.5*sin(p.x*2.+p.y),y=.5+.5*sin(p.y*2.1-p.x*.7),sh=pow(abs(sin(p.x*2.5+p.y*1.6)),10.);'+'vec3 col=mix(vec3(1.),vec3(.83,.84,.87),smoothstep(.2,.9,x));col=mix(col,vec3(.93,.93,.95),y*.5);col+=sh*.1-g*.05;',
 2:'p+=(uv-m)*s*exp(-d*3.5)*h*.45;p*=1.5;'+'for(int i=1;i<5;i++){float n=float(i);p+=.45/n*vec2(sin(n*p.y*1.6+t*.11),cos(n*p.x*1.4-t*.09));}'+'float x=.5+.5*sin(p.x*2.+p.y),y=.5+.5*sin(p.y*2.1-p.x*.7),sh=pow(abs(sin(p.x*2.5+p.y*1.6)),10.);'+'vec3 green=vec3(.031,.929,.494),black=vec3(.015,.025,.02);vec3 col=mix(black,green,smoothstep(.55,1.,x)*.75);col=mix(col,black,smoothstep(.45,.95,y)*.55);col+=green*(sh*.14+g*.16);',
 3:'p+=(uv-m)*s*exp(-d*3.5)*h*.45;p*=1.5;'+'for(int i=1;i<5;i++){float n=float(i);p+=.45/n*vec2(sin(n*p.y*1.6+t*.11),cos(n*p.x*1.4-t*.09));}'+'float x=.5+.5*sin(p.x*2.+p.y),y=.5+.5*sin(p.y*2.1-p.x*.7),sh=pow(abs(sin(p.x*2.5+p.y*1.6)),10.);'+'vec3 col=mix(vec3(1.,.8,.36),vec3(1.,.64,.79),smoothstep(.2,.8,x));col=mix(col,vec3(1.,.92,.76),smoothstep(.55,.95,y)*.7);col+=vec3(1.,.95,.78)*(sh*.18+g*.14);'
};
[].slice.call(grid.children).forEach(function(card,i){
  if(!looks[i])return;
  var seed=Math.random()*200,cv=document.createElement('canvas'),gl=cv.getContext('webgl',{antialias:false});if(!gl)return;
  var pr=gl.createProgram();
  [[gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[gl.FRAGMENT_SHADER,head+looks[i]+'col+=(hs(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(col,1.);}']].forEach(function(x){var o=gl.createShader(x[0]);gl.shaderSource(o,x[1]);gl.compileShader(o);gl.attachShader(pr,o)});
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;
  var rgb=(getComputedStyle(card).backgroundColor.match(/[\d.]+/g)||[255,255,255]).map(Number);
  var dk=rgb[3]!==0&&(rgb[0]+rgb[1]+rgb[2])/3<100?1:0;
  card.style.position='relative';card.style.isolation='isolate';
  cv.setAttribute('aria-hidden','true');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-1;border-radius:inherit;pointer-events:none';
  card.appendChild(cv);if(i===2)[].forEach.call(card.querySelectorAll('h3,li,li span,.font-display,.font-body,.rounded-lg'),function(e){e.style.color='#fff'});if(i===2)card.style.textShadow='0 1px 8px rgba(0,0,0,.85)';
  gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  var U={};['r','m','t','h','dk'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
  var m={x:.5,y:.6,tx:.5,ty:.6,h:0,th:0},seen=false;
  function move(e){var b=card.getBoundingClientRect();m.tx=(e.clientX-b.left)/b.width;m.ty=1-(e.clientY-b.top)/b.height;m.th=1}
  card.addEventListener('pointermove',move);card.addEventListener('pointerdown',move);
  ['pointerleave','pointercancel'].forEach(function(n){card.addEventListener(n,function(){m.th=0})});
  function draw(ms){
    var q=Math.min(devicePixelRatio||1,2),w=Math.floor(cv.clientWidth*q),h=Math.floor(cv.clientHeight*q);
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
    m.x+=(m.tx-m.x)*.08;m.y+=(m.ty-m.y)*.08;m.h+=(m.th-m.h)*.06;
    gl.uniform2f(U.r,w,h);gl.uniform2f(U.m,m.x,m.y);gl.uniform1f(U.t,(calm?6:ms/1000)+seed);gl.uniform1f(U.h,m.h);gl.uniform1f(U.dk,dk);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function loop(ms){if(!seen)return;draw(ms);if(!calm)requestAnimationFrame(loop)}
  new IntersectionObserver(function(e){var v=e[0].isIntersecting;if(v&&!seen){seen=true;requestAnimationFrame(loop)}else seen=v}).observe(card);
});
})();


(function(){
var sec=document.querySelector('#home');if(!sec)return;
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var st=document.createElement('style');
st.textContent='#home h1{font-size:clamp(2.75rem,12vw,4rem);line-height:1.02;letter-spacing:-.04em;font-weight:800;text-wrap:balance}'+
'@media(min-width:1024px){#home h1{font-size:clamp(3rem,5.2vw,4.5rem)}}'+
'#home h1>span:last-child .ln{background:linear-gradient(95deg,#0b7a47,#12a866 55%,#5b9e2d);-webkit-background-clip:text;background-clip:text;color:transparent}'+
'#home h1+p{font-size:clamp(1.0625rem,.98rem + .35vw,1.1875rem);line-height:1.6;max-width:34ch;letter-spacing:-.005em;text-wrap:pretty}';
head(st);
})();


(function(){
var box=document.querySelector('footer>div');if(!box)return;
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var st=document.createElement('style');
st.textContent='footer{padding:0!important}footer>div.ft{box-sizing:border-box;position:relative;isolation:isolate;overflow:hidden;border:0;border-radius:0;margin:0;width:100%;max-width:none;background:#03040a;color:#fff;padding:clamp(40px,6vw,80px) max(36px,calc(50% - 576px)) 0;clip-path:inset(0 16px round 48px);will-change:clip-path}'+
'#foot-fx{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}'+
'.ft a,.ft p,.ft h3,.ft .font-mono,.ft .font-title,.ft .text-light-outline{color:rgba(255,255,255,.78)!important}.ft a:hover{color:#19c8ff!important}'+
'.ft .rounded-full.border{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16)}'+
'.ft-top{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-end;justify-content:space-between;padding-bottom:40px;margin-bottom:40px;border-bottom:1px solid rgba(255,255,255,.14)}'+
'.ft-top strong{font:800 clamp(2.25rem,6vw,4rem)/1.02 Rubik,sans-serif;letter-spacing:-.04em;max-width:11ch}'+
'.ft a.ft-btn{background:#19c8ff;color:#02111c!important;font:600 16px Rubik,sans-serif;padding:14px 26px;border-radius:99px}'+
'.ft-mark{font:800 clamp(2.5rem,14vw,13rem)/1 Rubik,sans-serif;letter-spacing:-.06em;text-align:center;margin-top:32px;padding-bottom:12px;white-space:nowrap;user-select:none;background:linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,.04));-webkit-background-clip:text;background-clip:text;color:transparent}';
head(st);
box.classList.add('ft');
box.insertAdjacentHTML('afterbegin','<div class="ft-top"><strong>Give your words a voice.</strong><a class="ft-btn" href="/sign-up">Start free</a></div>');
box.insertAdjacentHTML('beforeend','<div class="ft-mark" aria-hidden="true">TalkingBirds</div>');
var cv=document.createElement('canvas');cv.id='foot-fx';cv.setAttribute('aria-hidden','true');box.appendChild(cv);
var gl=cv.getContext('webgl',{antialias:false});if(!gl){cv.remove();return}
var fs='precision mediump float;uniform vec2 r,m;uniform float t;'+
'void main(){vec2 uv=gl_FragCoord.xy/r,a=vec2(r.x/r.y,1.),p=uv*a*1.8;float d=length((uv-m)*a);p+=(uv-m)*a*exp(-d*3.5)*.5;'+
'for(int i=1;i<5;i++){float n=float(i);p+=.45/n*vec2(sin(n*p.y*1.5+t*.14),cos(n*p.x*1.3-t*.11));}'+
'float x=.5+.5*sin(p.x*1.8+p.y),y=.5+.5*sin(p.y*2.-p.x*.8);'+
'vec3 blue=vec3(0.,.72,1.),violet=vec3(.62,.1,1.);vec3 col=vec3(.008,.01,.028);col=mix(col,violet,pow(y,4.)*.6);col=mix(col,blue,pow(x,6.)*.55);'+
'col+=blue*(exp(-d*4.)*.14+pow(abs(sin(p.x*2.5+p.y*1.6)),24.)*.16);gl_FragColor=vec4(col,1.);}';
var pr=gl.createProgram();
[[gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[gl.FRAGMENT_SHADER,fs]].forEach(function(x){var o=gl.createShader(x[0]);gl.shaderSource(o,x[1]);gl.compileShader(o);gl.attachShader(pr,o)});
gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(pr));cv.remove();return}
gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
var l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
var U={r:gl.getUniformLocation(pr,'r'),m:gl.getUniformLocation(pr,'m'),t:gl.getUniformLocation(pr,'t')};
var m={x:.6,y:.6,tx:.6,ty:.6},seen=false;
function mv(e){var b=box.getBoundingClientRect();m.tx=(e.clientX-b.left)/b.width;m.ty=1-(e.clientY-b.top)/b.height}
box.addEventListener('pointermove',mv);box.addEventListener('pointerdown',mv);
function draw(ms){
  var q=Math.min(devicePixelRatio||1,1.5),w=Math.floor(cv.clientWidth*q),h=Math.floor(cv.clientHeight*q);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
  m.x+=(m.tx-m.x)*.04;m.y+=(m.ty-m.y)*.04;gl.uniform2f(U.r,w,h);gl.uniform2f(U.m,m.x,m.y);gl.uniform1f(U.t,calm?6:ms/1000);gl.drawArrays(gl.TRIANGLES,0,3);
}
function loop(ms){if(!seen)return;draw(ms);if(!calm)requestAnimationFrame(loop)}
new IntersectionObserver(function(e){var v=e[0].isIntersecting;if(v&&!seen){seen=true;requestAnimationFrame(loop)}else seen=v}).observe(box);
})();

(function(){
var box=document.querySelector('footer>div.ft');if(!box)return;
var wait=false;
function shape(){
  wait=false;var r=box.getBoundingClientRect(),h=innerHeight;
  var p=Math.max(0,Math.min(1,(h-r.top)/Math.max(1,Math.min(r.height,h))));
  var k=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1-p;
  box.style.clipPath='inset(0 '+(16+(innerWidth<768?0:24))*k+'px round '+48*k+'px)';
}
function ask(){if(!wait){wait=true;requestAnimationFrame(shape)}}
addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);shape();
})();


return () => {
  undo.reverse().forEach((fn) => fn());
  ScrollTrigger.getAll().forEach((t) => t.kill());
};
}
