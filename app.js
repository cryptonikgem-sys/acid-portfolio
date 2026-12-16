const host=document.querySelector('.glass-toggle')
let initial='dark'
try {initial=localStorage.theme||initial} catch {}
function theme({value,effective}){
 document.documentElement.classList.toggle('light',effective==='light')
 try {localStorage.theme=value} catch {}
}
const control=SLGlassToggles['glass-toggle-theme'].mount(host,{initial,onChange:theme,assetBase:new URL('./glass/',document.baseURI)})
theme(control.state)
const skin=new CSSStyleSheet()
skin.replaceSync(`
.gt-theme-preview,.gt-status{display:none}
.gt-segment span{position:absolute;clip-path:inset(100%)}
.gt-stage{padding:0!important}
.gt-shell{background:#ffffff17!important;border:1px solid var(--line);box-shadow:none!important;--inv:var(--fg);--inv-ink:var(--bg);--mute:var(--fg)}
.gt-segment{padding:0;gap:0;cursor:pointer}
.gt-segments{min-height:42px;padding:4px}
.gt-selection{top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/3)}
`)
host.shadowRoot.adoptedStyleSheets=[...host.shadowRoot.adoptedStyleSheets,skin]
addEventListener('pagehide',e=>{if(!e.persisted)control.destroy()})
const dot=document.querySelector('#cursor')
addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||e.target===host||e.target.closest('audio,input,dialog')){document.body.classList.remove('custom');return}
 document.body.classList.add('custom')
 dot.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'
 dot.classList.toggle('hover',!!e.target.closest('button,a,summary,canvas'))
})
document.addEventListener('mouseleave',()=>document.body.classList.remove('custom'))
