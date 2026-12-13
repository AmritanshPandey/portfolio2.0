/**
 * The first-visit intro: the page-wipe's ink, played once on arrival. The
 * head script in app/layout.tsx decides before first paint whether it plays
 * (html.intro for the ink, html.intro-hero for the hero's delays), and
 * globals.css draws it.
 *
 * The script below runs as the page is read, before the app wakes up, so a
 * slow phone behaves like a fast one. It drives the running animations:
 *
 * - a click, key or wheel before the lift jumps the ink and everything
 *   landing under it forward to the lift, played a little faster. Once the
 *   ink is lifting it just carries on, so it never drops back;
 * - when the lift ends the ink's class goes. The hero's goes only once it
 *   has landed, because clearing a delay mid-flight snaps an animation to
 *   its end.
 *
 * It sits in the layout, outside <main>: main's transform would pin a fixed
 * layer to the page instead of the screen. A server component: no React.
 */

/** When the ink starts to lift (ms into the intro), and how long it takes (globals.css). */
const LIFT_AT = 1000
const LIFT_MS = 420
/** A skip lifts the ink over this long instead. */
const SKIP_MS = 300
/** What lands under the ink and waits for it: the nav and the hero's entrance. */
const LANDING = ".navbar-enter,[data-hero-atmosphere],[data-hero-rule],[data-hero-line],[data-hero-fade],[data-hero-card]"

const SCRIPT = `(function(){
var d=document.documentElement,el=document.querySelector("[data-intro]");
if(!el||!d.classList.contains("intro"))return;
var done=false,EV=["pointerdown","keydown","wheel"];
function anims(s){var o=[];document.querySelectorAll(s).forEach(function(e){o.push.apply(o,e.getAnimations())});return o}
function lift(){return el.getAnimations().filter(function(a){return a.animationName==="intro-lift"})[0]}
function off(){EV.forEach(function(t){removeEventListener(t,skip)})}
function end(){if(done)return;done=true;off();d.classList.remove("intro");
Promise.all(anims(${JSON.stringify(LANDING)}).map(function(a){return a.finished.catch(function(){})})).then(function(){d.classList.remove("intro-hero")})}
function skip(){off();if(!el.getAnimations)return end();var a=lift();if(!a)return end();
var ahead=${LIFT_AT}-(a.currentTime||0);if(ahead<=0)return;
a.currentTime=${LIFT_AT};a.updatePlaybackRate(${LIFT_MS / SKIP_MS});
anims(${JSON.stringify(LANDING)}).forEach(function(x){x.currentTime=(x.currentTime||0)+ahead})}
EV.forEach(function(t){addEventListener(t,skip,{passive:true})});
el.addEventListener("animationend",function(e){if(e.target===el&&e.animationName==="intro-lift")end()});
})()`

export function FirstVisitIntro() {
  return (
    <>
      <div data-intro aria-hidden="true" className="first-intro">
        <p className="first-intro-name">Amritansh Pandey</p>
        <p className="first-intro-role">Senior UX Designer</p>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
    </>
  )
}
