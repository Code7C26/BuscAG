import React,{useEffect,useRef} from 'react';
import {Compass, MapPin, MessageCircle, Check, Bell} from 'lucide-react';
import type {Scene,Project,Live} from './store';
import code from './code-evidence.json';
export function ParticleLogo({reduced=false}:{reduced?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);useEffect(()=>{if(typeof CanvasRenderingContext2D==='undefined')return;const motionOff=reduced||(typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);const canvas=ref.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;let frame=0,alive=true;const image=new Image();image.src='/brand/compass.svg';image.onload=()=>{const sample=document.createElement('canvas');sample.width=256;sample.height=256;const s=sample.getContext('2d')!;s.drawImage(image,0,0,256,256);const data=s.getImageData(0,0,256,256).data,points:{x:number;y:number;phase:number}[]=[];for(let y=12;y<244;y+=9)for(let x=12;x<244;x+=9){const i=(y*256+x)*4;if(data[i]+data[i+1]+data[i+2]>350)points.push({x,y,phase:(x*13+y*7)%360});}const started=performance.now();let last=0;const draw=(now:number)=>{if(!alive)return;if(now-last<33&&!motionOff){frame=requestAnimationFrame(draw);return;}last=now;const width=canvas.clientWidth||900,height=canvas.clientHeight||600,dpr=Math.min(devicePixelRatio||1,1.5);if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=width*dpr;canvas.height=height*dpr;}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);const t=(now-started)/1000,blend=motionOff?1:Math.min(1,Math.max(0,(t-1)/4)),scale=Math.min(width,height)/370;ctx.shadowColor='#60c8ff';ctx.shadowBlur=motionOff?0:10;points.forEach((p,i)=>{const a=p.phase*.017453+t*.12;const spread=1-blend;const x=width/2+(p.x-128)*scale+Math.cos(a)*width*.42*spread,y=height/2+(p.y-128)*scale+Math.sin(a)*height*.43*spread;ctx.fillStyle=i%4?'#90ddff':'#f4e9cd';ctx.globalAlpha=.55+.45*blend;ctx.beginPath();ctx.arc(x,y,1.4+blend*.5,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;if(!motionOff&&t<9)frame=requestAnimationFrame(draw);};frame=requestAnimationFrame(draw);};return()=>{alive=false;cancelAnimationFrame(frame);};},[reduced]);return <canvas className="particle-logo" ref={ref} aria-label="Símbolo original de BuscAG formado por partículas"/>;
}
function NodeConnection({reduced}:{reduced:boolean}){return <div className="node-universe"><svg viewBox="0 0 1000 600" role="img" aria-label="Dos nodos que se buscan y se conectan"><defs><filter id="nodeglow"><feGaussianBlur stdDeviation="8"/></filter><linearGradient id="beam"><stop stopColor="#248dff"/><stop offset=".5" stopColor="#d2f3ff"/><stop offset="1" stopColor="#60c8ff"/></linearGradient></defs><ellipse cx="500" cy="300" rx="410" ry="190" fill="none" stroke="#60c8ff" opacity=".15"/><path d="M160 300 Q500 60 840 300" fill="none" stroke="#60c8ff" strokeDasharray="2 13" opacity=".5"/><path className="search-beam" d="M160 300H840" stroke="url(#beam)" strokeWidth="3"/><circle className="node node-left" cx="160" cy="300" r="22" fill="#85dbff"/><circle className="node node-right" cx="840" cy="300" r="22" fill="#f4e9cd"/><circle cx="160" cy="300" r="50" fill="none" stroke="#60c8ff" opacity=".3"/><circle cx="840" cy="300" r="50" fill="none" stroke="#f4e9cd" opacity=".3"/><text x="160" y="415" textAnchor="middle">QUIEN BUSCA</text><text x="840" y="415" textAnchor="middle">QUIEN ENCUENTRA</text></svg><ParticleLogo reduced={reduced}/></div>;}
function DataLayers(){return <div className="cinema-layers"><svg viewBox="0 0 800 700" preserveAspectRatio="none" aria-hidden="true"><path className="data-stream" d="M110 70V630M670 70V630"/><path d="M110 70H670M110 630H670"/></svg>{[['01','INTERFAZ','React · TypeScript · Vite'],['02','LÓGICA','Coincidencias · mensajes'],['03','DATOS','Supabase · PostgreSQL'],['04','SEGURIDAD','Auth · RLS']].map(([n,t,sub],i)=><div className="data-plane" style={{'--layer':i} as React.CSSProperties} key={n}><div><strong>{t}</strong><p>{sub}</p></div><i/></div>)}</div>;}
function Expansion(){return <div className="expansion-map"><svg viewBox="0 0 1000 760" role="img" aria-label="Visión futura: conexiones desde una comunidad hacia Argentina"><defs><radialGradient id="mapLight"><stop stopColor="#248dff" stopOpacity=".38"/><stop offset="1" stopColor="#248dff" stopOpacity="0"/></radialGradient></defs><circle cx="520" cy="390" r="360" fill="url(#mapLight)"/><path d="M510 60 600 102 628 178 690 225 662 270 612 284 590 350 550 405 548 462 515 514 520 570 485 620 470 690 435 725 408 690 400 632 364 578 374 520 355 458 376 400 367 342 394 278 386 220 420 165 425 110 468 80Z" fill="#12365b" stroke="#60c8ff" strokeWidth="2"/>{[[510,170],[564,298],[460,365],[520,440],[445,555],[428,648]].map(([x,y],i)=><g className="growth-node" key={i} style={{animationDelay:i*.35+'s'}}><path className="map-route" d={`M520 440 Q${x+120} ${y-90} ${x} ${y}`} fill="none" stroke="#7ddcff" strokeWidth="2"/><circle cx={x} cy={y} r="9" fill="#c7f1ff"/><circle cx={x} cy={y} r="23" fill="none" stroke="#60c8ff" opacity=".4"/></g>)}</svg><p className="future-label">Visión futura</p></div>;}
const demoShots = [
  { src: "/captures/publish.png", alt: "Formulario real de publicación", icon: Compass },
  { src: "/captures/map.png", alt: "Mapa ilustrativo de publicaciones en la interfaz real", icon: MapPin },
  { src: "/captures/comparison.png", alt: "Comparación de una coincidencia en la interfaz real", icon: MessageCircle },
];

export function CinemaVisual({scene:s,p,live,fallback,customMedia}:{
  scene:Scene; p:Project; live:Live|null; fallback:React.ReactNode; customMedia:boolean;
}) {
  const reduced = p.reducedMotion || p.performanceMode === 'low' || s.animation === 'none';
  if (s.kind === 'signal' || s.kind === 'audience') return <NodeConnection reduced={reduced}/>;
  if (s.kind === 'team') return (
    <div className="cast-reveal">
      <ParticleLogo reduced={reduced}/>
      <div className="cast-names">
        <div><b>Valentino Mamonde</b><span>Desarrollo e investigación</span></div>
        <div><b>Germán Luján</b><span>Marketing y documentación</span></div>
      </div>
    </div>
  );

  if (s.kind === 'demo' && live?.connection) return (
    <div className="match-spectacle">
      <div className="match-shockwave" aria-hidden="true"/>
      <Check aria-hidden="true"/>
      <strong>Conexión encontrada</strong>
      <a className="primary" href={p.links.demo || p.links.web} target="buscag-demo" rel="noreferrer">Abrir MVP ↗</a>
    </div>
  );

  if (customMedia && !['poll','marketing','invite','vision','closing'].includes(s.kind)) return <>{fallback}</>;
  if (s.kind === 'architecture') return <DataLayers/>;
  if (s.kind === 'code') return (
    <div className="code-monolith">
      <p>matcher.ts</p>
      <pre>{code.code.split('\n').slice(-3).join('\n').replace('if (', 'if (\n    ').replace(' || ', ' ||\n    ').replace(') {', '\n  ) {')}</pre>
      <strong>Una sugerencia no prueba propiedad.</strong>
    </div>
  );
  if (s.kind === 'challenge') return (
    <div className="delivery-trace">
      <div><strong>Enviar</strong></div><i/>
      <div className="timeout"><strong>Respuesta incierta</strong></div><i/>
      <div><strong>Reintentar la misma acción</strong><small>Se conserva el identificador del intento.</small></div>
    </div>
  );
  if (s.kind === 'testing') return (
    <div className="test-spectrum">
      {[['Reglas','Datos inválidos y reintentos'],['Navegador','Controles con datos de prueba'],['Dispositivos','Cuentas y servicios reales']].map(([title,detail]) => <div key={title}><h3>{title}</h3><p>{detail}</p></div>)}
    </div>
  );
  if (s.kind === 'value') return (
    <div className="value-orbit">
      <div className="value-core"><span>Publicar y buscar</span><strong>GRATIS</strong></div>

      <div className="business-ring" aria-hidden="true"/>
    </div>
  );
  if (s.kind === 'costs') return (
    <div className="cost-monument">
      <p>Presupuesto estimado · ARS</p>
      <strong>$1.730.700</strong><span>Desarrollo · 180 horas</span>
      <div>
        <p><b>$39.250</b><span>Por mes</span></p>
        <p><b>$479.500</b><span>Por año · con dominio</span></p>
      </div>
    </div>
  );
  if (s.kind === 'viability') return <Expansion/>;
  if (s.kind === 'management') return (
    <div className="workflow-film">
      <svg viewBox="0 0 1000 76" preserveAspectRatio="none" aria-hidden="true">
        <path d="M125 38H875" stroke="#60c8ff" strokeWidth="2"/>
        {[125,375,625,875].map(x => <circle key={x} cx={x} cy="38" r="8" fill="#061327" stroke="#60c8ff" strokeWidth="3"/>)}
      </svg>
      <div>{['Investigar','Programar','Probar','Documentar'].map(v => <span key={v}>{v}</span>)}</div>
      <strong>Git conserva las decisiones.</strong>
    </div>
  );
  if (s.kind === 'vision') return <div className="echo-nodes" aria-hidden="true"><i/><span/><i/></div>;
  if (s.kind === 'closing') return (
    <div className="finale-symbol">
      <div className="finale-orbit" aria-hidden="true"/>
      <div className="finale-orbit" aria-hidden="true"/>
      <div className="finale-orbit" aria-hidden="true"/>
      <ParticleLogo reduced={reduced}/>
      <img className={p.logo ? 'finale-custom-mark' : 'finale-mark'}
        src={p.logo ? "/media/" + p.logo : "/brand/compass.svg"} alt="Brújula de BuscAG"/>
    </div>
  );
  if (s.kind === 'demo' && !s.media) {
    const phase = ['scene-08','scene-09','scene-10','scene-11'].indexOf(s.id);
    const shot = demoShots[phase];
    const Icon = shot?.icon ?? Bell;
    return (
      <div className={`demo-stage demo-phase-${phase}`}>
        {shot ? (
          <figure className="feature-shot">
            <div className="demo-window"><img src={shot.src} alt={shot.alt}/></div>
            <figcaption>Captura · datos ficticios</figcaption>
          </figure>
        ) : (
          <div className="recovery-functional">
            <Icon aria-hidden="true"/>
            <div className="bilateral-scene"><p>Solicitar devolución</p><i/><p>Aceptar o rechazar</p></div>
          </div>
        )}
        <a className="primary" href={p.links.demo || p.links.web} target="buscag-demo" rel="noreferrer">Abrir MVP ↗</a>
      </div>
    );
  }
  return <>{fallback}</>;
}
