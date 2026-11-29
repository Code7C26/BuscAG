import {schedule} from '../server/model.mjs';
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Maximize,
  Layers,
  Hand,
  Search,
  MapPin,
  Clock3,
  Volume2,
  RotateCcw,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import {
  api,
  control,
  fmt,
  original,
  Project,
  Scene,
  Live,
  Poll,
} from "./store";
import { Studio } from "./studio";
import {CinemaVisual} from "./cinema";
import {voteUrl,safeLink} from "../server/public-links.mjs";
import {VotingSettings} from "./voting-settings";
function useLive() {
  const [live, setLive] = useState<Live | null>(null),
    [online, setOnline] = useState(false),
    [project, setProject] = useState<Project>(original());
  useEffect(() => {
    let active = true;
    let revision:number|undefined;
    api<Project>("/api/project")
      .then((p) => active && setProject(p))
      .catch(() => {});
    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      setOnline(true);
      const next=JSON.parse(e.data);
      if(next.projectRevision!==revision){revision=next.projectRevision;api<Project>("/api/project").then(p=>active&&setProject(p)).catch(()=>{});}
      setLive(next);
      if(["/presenter","/studio","/admin"].includes(location.pathname))api<Live>("/api/admin/state").then(setLive).catch(()=>{});
    };
    es.onerror = () => setOnline(false);
    const timer = setInterval(
      () =>
        api<Project>("/api/project")
          .then((p) => active && setProject(p))
          .catch(() => {}),
      10000,
    );
    return () => {
      active = false;
      es.close();
      clearInterval(timer);
    };
  }, []);
  return { live, online, project, setProject };
}
export function QR({ value, label }: { value: string; label?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const url = useMemo(() => {
    if (!safeLink(value)) return "";
    try {
      const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
      const margin = 4;
      const side = modules.size + margin * 2;
      const squares = [];
      for (let row = 0; row < modules.size; row++) {
        for (let col = 0; col < modules.size; col++) {
          if (modules.get(row, col)) squares.push(`M${col + margin},${row + margin}h1v1h-1z`);
        }
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0H${side}V${side}H0z"/><path fill="#000" d="${squares.join("")}"/></svg>`;
      return "data:image/svg+xml," + encodeURIComponent(svg);
    } catch {
      return "";
    }
  }, [value]);
  return (
    <div className="qr">
      {url ? (
        <>
          <button type="button" className="qr-expand" aria-haspopup="dialog"
            aria-label={"Ampliar QR: " + (label || value)}
            onClick={() => dialog.current?.showModal()}>
            <img src={url} alt={"QR: " + (label || value)} />
            <Maximize aria-hidden="true" />
          </button>
          <dialog ref={dialog} className="qr-screen"
            aria-label={"QR ampliado: " + (label || value)}
            onKeyDown={e => {
              if (e.key !== "Escape") return;
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.close();
            }}>
            <button type="button" className="qr-close" aria-label="Cerrar QR ampliado"
              onClick={() => dialog.current?.close()} autoFocus><X aria-hidden="true" /></button>
            <img className="qr-full-image" src={url} alt={"QR: " + (label || value)} />
          </dialog>
        </>
      ) : <div className="pending">Enlace pendiente</div>}
      {label && <span>{label}</span>}
    </div>
  );
}
function Brand({ logo, cinema = false }: { logo?: string; cinema?: boolean }) {
  return (
    <div className={cinema && !logo ? "brand film-brand" : "brand"}>
      <img
        src={logo ? "/media/" + logo : cinema ? "/brand/compass.svg" : "/brand/icon.svg"}
        alt="Símbolo original BuscAG"
      />
      <span>
        Busc<span className="accent">AG</span>
      </span>
    </div>
  );
}
function VoteBars({
  poll,
  rehearsal,
  samples,
}: {
  poll?: Poll;
  rehearsal: boolean;
  samples?: number[];
}) {
  if (!poll) return <p>Conectando encuesta…</p>;
  const manual = poll.source === "hands";
  const counts = rehearsal && !manual
      ? poll.options.map((_, i) => samples?.[i] || 0)
      : poll.counts,
    total = rehearsal && !manual ? counts!.reduce((a, b) => a + b, 0) : poll.total;
  return (
    <div className="vote-bars">
      <div className="poll-status">
        <span className={poll.open ? "live-dot" : ""} />
        {manual ? "CONTEO MANUAL · MANOS LEVANTADAS" : rehearsal
          ? "ENSAYO · DATOS FICTICIOS"
          : poll.open
            ? "VOTACIÓN ABIERTA"
            : "VOTACIÓN CERRADA"}
        {counts && <b>{manual ? total + " manos contadas" : rehearsal ? total + " ficticios" : total + " votos"}</b>}
      </div>
      {poll.options.map((o, i) => {
        const pct = counts && total ? Math.round((counts[i] / total) * 100) : 0;
        return (
          <div className="bar-row" key={i}>
            <div>
              <strong>{o}</strong>
              {counts && <b>{pct}%</b>}
            </div>
            {counts && <div className="bar-track">
              <motion.div initial={{ width: 0 }} animate={{ width: pct + "%" }} transition={{ duration: 0.6 }} />
            </div>}
          </div>
        );
      })}
      {!rehearsal && poll.reveal && (
        <p className="winner">
          {poll.winners.length === 1
            ? "Elegido: " + poll.options[poll.winners[0]]
            : poll.winners.length > 1
              ? "Empate · decidirlo en sala"
              : "Todavía no hay votos."}
        </p>
      )}
    </div>
  );
}
function Video({ scene, p }: { scene: Scene; p: Project }) {
  const ref = useRef<HTMLVideoElement>(null),
    [error, setError] = useState(""),
    [duration, setDuration] = useState(0);
  const url = scene.media ? "/media/" + scene.media : "";
  return (
    <div className="video-wrap">
      {url ? (
        <>
          <video
            key={url}
            ref={ref}
            src={url}
            controls
            preload="metadata"
            playsInline
            onLoadedMetadata={() => {
              const d = ref.current?.duration || 0;
              setDuration(d);
              if (scene.kind === "video" && Math.abs(d - 60) > 0.25)
                setError(
                  "Duración " +
                    d.toFixed(2) +
                    " s: se requiere el original de 60 s.",
                );
            }}
            onError={() =>
              setError("No se pudo reproducir. Revisar archivo y códec.")
            }
          />
          <div className="media-actions">
            <button
              onClick={() =>
                ref.current
                  ?.play()
                  .catch(() =>
                    setError(
                      "El navegador requiere una interacción para reproducir.",
                    ),
                  )
              }
            >
              <Play size={16} />
              Reproducir
            </button>
            <button onClick={() => ref.current?.pause()}>
              <Pause size={16} />
              Pausar
            </button>
            <button
              onClick={() => {
                if (ref.current) ref.current.currentTime = 0;
              }}
            >
              <RotateCcw size={16} />
              Reiniciar
            </button>
            <label>
              <Volume2 size={16} />
              <input
                aria-label="Volumen"
                type="range"
                min="0"
                max="1"
                step=".05"
                defaultValue="1"
                onChange={(e) => {
                  if (ref.current) ref.current.volume = Number(e.target.value);
                }}
              />
            </label>
          </div>
          {error && <p className="warning">{error}</p>}
          <small>
            {scene.kind === "video"
              ? "ORIGINAL EN INGLÉS · AUDIO SIN MODIFICAR"
              : p.assets.find((a) => a.id === scene.media)?.name}{" "}
            · {duration.toFixed(1)} s
          </small>
        </>
      ) : (
        <div className="video-placeholder">
          <Play size={62} />
          <p>
            {scene.kind === "video"
              ? "Video original pendiente"
              : "Grabación real de respaldo — pendiente"}
          </p>
          {scene.kind === "video" && <small>60 segundos · audio original</small>}
        </div>
      )}
    </div>
  );
}
const defaultSceneCopy = new Map(original().scenes.map(scene => [scene.id,scene]));

export function Slide({
  scene: s,
  p,
  live,
  preview = false,
  started = true,
}: {
  scene: Scene;
  p: Project;
  live: Live | null;
  preview?: boolean;
  started?: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const play = () => {
      if ((window as any).buscagAudio) audioRef.current?.play().catch(() => {});
    };
    play();
    window.addEventListener("buscag-start", play);
    return () => window.removeEventListener("buscag-start", play);
  }, [s.id, s.sound]);
  const reduced = p.reducedMotion || p.performanceMode === "low" || s.animation === "none";
  const scanning = ["poll", "invite", "marketing"].includes(s.kind);
  const wide = s.layout === "wide";
  const cinematic = s.animation === "cinematic" && wide && !preview;
  const pollId =
    (s as any).pollId || (s.id === "scene-03" ? "search" : "object");
  const poll = live?.polls.find((x) => x.id === pollId);
  const votingUrl = voteUrl(live?.voting?.origin || "",pollId);
  const hasVoteQr = !!votingUrl && !live?.rehearsal && live?.inputSource !== "hands";
  const media = p.assets.find((a) => a.id === s.media);
  const image =
    s.media && media?.type.startsWith("image/") ? "/media/" + s.media : "";
  const defaults = defaultSceneCopy.get(s.id);
  const customBullets = !defaults || s.bullets.join("\n") !== defaults.bullets.join("\n");
  const showBullets = s.kind === "reveal" || (customBullets && ["demo","invite","marketing"].includes(s.kind));
  const text = (
    <div
      className="slide-copy"
      style={
        {
          "--type-scale": s.fontSize,
          transform: `translate(${s.x}%,${s.y}%)`,
        } as React.CSSProperties
      }
    >
      {s.kicker && defaults?.kicker !== s.kicker && s.kind !== "signal" &&
        <p className="eyebrow">{s.kicker}</p>}
      <h1>{s.kind === "poll" ? poll?.question || s.title : s.kind === "closing" && s.title === "BuscAG" ? <>Busc<span>AG</span></> : s.title}</h1>
      {s.subtitle && <p className="subtitle">{s.subtitle}</p>}
      {s.kind === "invite" && (
        <nav className="reference-links" aria-label="Recursos de BuscAG">
          <a href={p.links.web} target="_blank" rel="noreferrer">Web de BuscAG ↗</a>
          <a href={p.links.readme} target="_blank" rel="noreferrer">README técnico ↗</a>
          <a href={p.links.manual} target="_blank" rel="noreferrer">Manual de usuario ↗</a>
          <a href="/docs/Informe.pdf" target="_blank" rel="noreferrer">Informe completo ↗</a>
        </nav>
      )}
      {showBullets && s.bullets.length > 0 && (
        <div className="bullets">
          {s.bullets.map((b, i) => (
            <motion.div
              key={b}
              initial={reduced ? false : { opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.13 }}
            >
              <p>{b}</p>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
  let visual: React.ReactNode;
  if (s.kind === "poll") {
    visual = (
      <div className="poll-visual">
        <div className="poll-results">
          {hasVoteQr && !live?.voting?.connected && <p className="poll-offline-warning">Sin conexión con las encuestas</p>}
          <VoteBars poll={poll} rehearsal={live?.rehearsal ?? true} samples={live?.rehearsalCounts?.[pollId]} />
        </div>
        <div className="poll-join">
          {hasVoteQr ? <QR value={votingUrl} label="Escaneá para votar" /> :
            live?.inputSource === "hands" || !live?.rehearsal
              ? <div className="hands-cue"><Hand aria-hidden="true"/><strong>Votemos a mano alzada</strong></div>
              : null}
        </div>
      </div>
    );
  }
  else if (s.kind === "reveal")
    visual = (
      <div className="mockups">
        <div className="browser-mock">
          <div className="browser-bar">
            <i />
            <i />
            <i />
          </div>
          <img
            src={image || "/captures/home-desktop.png"}
            alt="Captura de la interfaz BuscAG"
          />
        </div>
        <div className="phone-mock">
          <img
            src="/captures/home-phone.png"
            alt="Captura de interfaz móvil BuscAG"
          />
        </div>
        <small className="capture-label">
          Captura · datos ficticios
        </small>
      </div>
    );
  else if (s.kind === "scatter")
    visual = (
      <div className="scatter-art">
        {s.bullets.map((v, i) => (
          <div className={"scattered card-" + i} key={i}>
            <div aria-hidden="true">{[<Search/>, <Layers/>, <Clock3/>, <MapPin/>][i % 4]}</div>
            <p>{v}</p>
          </div>
        ))}
        <div className="central-mark">
          <img src="/brand/compass.svg" alt="BuscAG centraliza" />
        </div>
      </div>
    );
  else if (s.kind === "video" || (s.kind === "demo" && s.media))
    visual = <Video scene={s} p={p} />;
  else if (s.kind === "invite")
    visual = <QR value={p.links.github} label="GitHub · requiere acceso" />;
  else if (s.kind === "marketing")
    visual = <QR value={p.links.web} label="Abrí BuscAG" />;
  if (
    s.media &&
    media?.type.startsWith("video/") &&
    !["video", "demo", "poll", "marketing", "invite"].includes(s.kind)
  )
    visual = <Video scene={s} p={p} />;
  if (image && !["reveal", "video", "demo", "poll", "marketing", "invite"].includes(s.kind))
    visual = (
      <img
        className="custom-visual"
        src={image}
        alt={media?.name || "Imagen de escena"}
      />
    );
  visual = <CinemaVisual scene={s} p={p} live={live} fallback={visual} customMedia={!!(image || media?.type.startsWith("video/"))}/>;
  return (
    <MotionConfig reducedMotion={p.reducedMotion || p.performanceMode === "low" ? "always" : "user"}>
      <section
        data-scene-id={s.id}
        className={`slide cinema-slide act-${s.act} kind-${s.kind} layout-${s.layout} ${preview ? "is-preview" : ""} ${reduced ? "no-motion" : ""} ${cinematic ? "film-motion" : ""} ${scanning ? "scan-stage" : ""} ${hasVoteQr ? "has-vote-qr" : ""} ${started ? "stage-started" : ""}`}
        style={
          {
            background: s.background,
            "--accent": p.theme.accent,
            "--ink": p.theme.text,
            fontFamily: p.theme.font,
          } as React.CSSProperties
        }
      >
        {s.sound && (
          <audio
            ref={audioRef}
            className={preview ? "scene-audio" : "scene-audio hidden-audio"}
            src={
              s.sound === "builtin-connection"
                ? "/sounds/connection.wav"
                : "/media/" + s.sound
            }
            controls={preview}
            preload="auto"
          />
        )}
        <div className="grid-bg" />
        <div className="ambient ambient-a" />
        <div className="ambient ambient-b" />
        <div className="film-light" aria-hidden="true"><i/><i/><i/></div>
        <motion.div
          key={s.id}
          className="slide-body"
          initial={
            reduced || scanning || !started
              ? false
              : {
                  opacity: 0,
                  y: s.animation === "rise" ? 40 : 0,
                  scale: s.animation === "cinematic" ? 0.97 : 1,
                }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced || scanning ? undefined : { opacity: 0, scale: cinematic ? 1.014 : 1 }}
          transition={{ duration: 0.46 / s.speed, ease: [0.22, 1, 0.36, 1] }}
        >
          {text}
          <div className="visual">{visual}</div>
        </motion.div>
      </section>
    </MotionConfig>
  );
}
function VotePage({
  live,
  online,
  p,
}: {
  live: Live | null;
  online: boolean;
  p: Project;
}) {
  const id = new URLSearchParams(location.search).get("poll") || "search",
    poll = live?.polls.find((v) => v.id === id);
  const [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false),
    [voted, setVoted] = useState(false);
  return (
    <main className="vote-page">
      <Brand />
      <p className="eyebrow">EL EXPERIMENTO · TU VOZ</p>
      <h1>{poll?.question || "Conectando con la presentación…"}</h1>
      <p>
        {!online
          ? "Sin conexión. Esperá a que vuelva la red."
          : live?.rehearsal
            ? "Ensayo: la votación real está desactivada."
            : poll?.open
              ? "Elegí una opción."
              : "La encuesta todavía no está abierta."}
      </p>
      <div className="mobile-options">
        {poll?.options.map((o, i) => (
          <button
            key={o}
            disabled={!online || !poll.open || live?.rehearsal || busy || voted}
            onClick={async () => {
              setBusy(true);
              try {
                await api("/api/vote", "POST", { poll: id, choice: i });
                setMsg("Tu voto quedó registrado.");
                setVoted(true);
              } catch (e) {
                setMsg((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <span>0{i + 1}</span>
            {o}
            <ArrowRight />
          </button>
        ))}
      </div>
      <p role="status">{msg}</p>
      <small>
        Un voto por encuesta y sesión del navegador. Sin nombre ni correo.
        Borrar cookies o usar otro navegador permite repetir; esta mitigación no
        identifica personas.
      </small>
      <a href={p.links.github}>
        Conocé el proyecto <ArrowUpRight size={16} />
      </a>
    </main>
  );
}
function Auth({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState(""),
    [msg, setMsg] = useState("");
  return (
    <main className="auth">
      <Brand />
      <div className="auth-box">
        <p className="eyebrow">ACCESO PRIVADO</p>
        <h1>Detrás del experimento.</h1>
        <p>Presentador y BuscAG Studio</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api("/api/login", "POST", { password });
              setPassword("");
              onSuccess();
            } catch (err) {
              setMsg((err as Error).message);
            }
          }}
        >
          <label>
            Contraseña
            <input
              autoFocus
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <button className="primary">
            Ingresar <ArrowRight size={18} />
          </button>
        </form>
        <p role="status" className="warning">
          {msg}
        </p>
        <small>
          Primera vez: ejecutar npm run setup en la PC que sirve la
          presentación.
        </small>
      </div>
    </main>
  );
}
function Presenter({
  live,
  online,
  p,
}: {
  live: Live;
  online: boolean;
  p: Project;
}) {
  const [privateP, setP] = useState<Project>(p),
    [msg, setMsg] = useState(""),
    [now, setNow] = useState(Date.now());
  const scenes = privateP.scenes.filter((s) => !s.hidden),
    index = Math.max(
      0,
      scenes.findIndex((s) => s.id === live.sceneId),
    ),
    scene = scenes[index],
    next = scenes[index + 1];
  useEffect(() => {
    api<Project>("/api/admin/project")
      .then(setP)
      .catch((e) => setMsg(e.message));
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const elapsed = live.elapsed + (live.running ? (now - live.at) / 1000 : 0),
    start = scenes.slice(0, index).reduce((a, b) => a + b.duration, 0),
    late = elapsed > start + scene.duration;
  async function act(body: unknown) {
    try {
      await control(body);
      setMsg("");
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector(".qr-screen[open]")) return;
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement).tagName,
        )
      )
        return;
      if (e.key === "ArrowRight" && next) act({ action: "scene", id: next.id });
      if (e.key === "ArrowLeft" && index > 0)
        act({ action: "scene", id: scenes[index - 1].id });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [index, live.sceneId]);
  const modeChange = () => act({ action: "rehearsal", value: !live.rehearsal });
  return (
    <main className="presenter">
      <header className="control-header">
        <Brand />
        <span>
          <span className={online ? "status-good" : "warning"}>
            {online ? <Wifi size={16} /> : <WifiOff size={16} />}{" "}
            {online ? "Conectado" : "Sin conexión"}
          </span>
        </span>
        <a href="/studio">
          BuscAG Studio <ArrowUpRight size={16} />
        </a>
        <a href="/" target="buscag-public">
          Abrir proyector <Maximize size={16} />
        </a>
        <button
          onClick={() =>
            api("/api/logout", "POST").then(() => location.reload())
          }
        >
          Salir
        </button>
      </header>
      {live.legacyProject&&<p className="warning panel">Proyecto anterior preservado. Exportalo desde Studio y restaurá la plantilla nueva para usar las 24 escenas en 25 minutos; no se sobreescribió tu guion.</p>}<div className="presenter-grid">
        <div>
          <div className="preview-frame">
            <Slide scene={scene} p={privateP} live={live} preview />
          </div>
          <div className="presenter-nav">
            <button
              disabled={index === 0}
              onClick={() => act({ action: "scene", id: scenes[index - 1].id })}
            >
              <ChevronLeft />
              Anterior
            </button>
            <span>
              {index + 1} / {scenes.length}
            </span>
            <button
              disabled={!next}
              onClick={() => act({ action: "scene", id: next.id })}
            >
              Siguiente
              <ChevronRight />
            </button>
          </div>
          <div className="notes">
            <p className="eyebrow">
              GUION PRIVADO / {scene.speaker} / {fmt(start)}–
              {fmt(start + scene.duration)}
            </p>
            <h2>{scene.title}</h2>
            <p>{scene.script}</p>
            <blockquote>{scene.actions}</blockquote>
          </div>
        </div>
        <aside>
          <div className={"clock-panel " + (late ? "over-time" : "")}>
            <p className="eyebrow">TIEMPO TOTAL</p>
            <strong>{fmt(elapsed)}</strong>
            <p>
              Objetivo {fmt(schedule(privateP).target)} ·{" "}
              {late
                ? "Revisar ritmo de esta escena"
                : "Escena hasta " + fmt(start + scene.duration)}
            </p>
            <div className="button-row">
              <button
                onClick={() => act({ action: "timer", running: !live.running })}
              >
                {live.running ? <Pause /> : <Play />}
                {live.running ? "Pausar" : "Iniciar"}
              </button>
              <button
                onClick={() => {
                  if (
                    confirm(
                      "¿Reiniciar sólo el cronómetro? Los votos se conservan.",
                    )
                  )
                    act({ action: "timer", running: false, reset: true });
                }}
              >
                <RotateCcw />
                Reiniciar
              </button>
            </div>
          </div>
          <div className="panel">
            <p className="eyebrow">PRÓXIMA ESCENA</p>
            <h3>{next?.title || "Cierre"}</h3>
            <p>{next ? fmt(next.duration) : "Sostener la escena final"}</p>
          </div>
          <div className="panel">
            <p className="eyebrow">VOTACIONES</p>
            <div className="vote-source-controls"><button onClick={()=>act({action:'input-source',value:'online',real:true})}>HTTPS</button><button onClick={()=>act({action:'input-source',value:'hands'})}>Manos levantadas</button></div>
            {live.rehearsal&&live.inputSource!=='hands'&&<div className="warning" role="status"><strong>ENSAYO: los celulares no pueden votar.</strong><p>Abrir una encuesta aquí sólo inicia la simulación local.</p>{live.voting?.connected&&<button onClick={()=>act({action:'input-source',value:'online',real:true})}>Usar votos reales en celulares</button>}</div>}
            <p>{live.inputSource==='hands'?'Contando en sala · fuente separada de los votos online':live.voting?.connected?'HTTPS conectado · sincronización en vivo':'HTTPS pendiente o sin conexión'}</p>
            {live.remoteCloseUnconfirmed&&<p className="warning">El servicio no confirmó el cierre online. No mezclar esos votos con las manos.</p>}
            <button
              className={live.rehearsal ? "rehearsal-tag" : "live-tag"}
              onClick={modeChange}
            >
              {live.rehearsal
                ? "ENSAYO · pasar a real"
                : "REAL · pasar a ensayo"}
            </button>
            {live.polls.map((poll) => (
              <div className="poll-control" key={poll.id}>
                <b>{poll.question}</b>
                <p>{poll.total} {poll.source==='hands'?'manos contadas':poll.source==='rehearsal'?'votos ficticios · sólo ensayo':'votos recibidos'}</p><p>{poll.source==='rehearsal'?(poll.open?'Abierta sólo en ensayo · celulares cerrados':'Ensayo local · celulares cerrados'):poll.source==='https'?(poll.open?'ABIERTA EN CELULARES':'CERRADA EN CELULARES'):''}</p>
                {live.inputSource==='hands'&&poll.options.map((option,i)=><label key={option}>{option}<input type="number" min="0" max="5000" value={live.handCounts?.[poll.id]?.[i]||0} onChange={e=>act({action:'hands-count',id:poll.id,choice:i,count:Number(e.target.value)})}/></label>)}
                <button
                  onClick={() =>
                    act({ action: "poll", id: poll.id, open: !poll.open })
                  }
                >
                  {poll.open ? "Cerrar" : "Abrir"}
                </button>
                <button
                  onClick={() =>
                    act({ action: "poll", id: poll.id, reveal: !poll.reveal })
                  }
                >
                  {poll.reveal ? "Ocultar" : "Revelar"}
                </button>
                {live.rehearsal && (
                  <div className="sample-buttons">
                    {poll.options.map((o, i) => (
                      <button
                        key={o}
                        onClick={() =>
                          act({ action: "sample-vote", id: poll.id, choice: i })
                        }
                      >
                        +1 ficticio · {o}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <button
              onClick={() => {
                act({ action: "reset-rehearsal" });
                setMsg(
                  "Ensayo restablecido a cero. No se tocaron votos reales.",
                );
              }}
            >
              Restablecer sólo ensayo
            </button>
          </div>
          <VotingSettings live={live}/>
          <div className="panel">
            <button
              onClick={() => {
                if (
                  !live.connection &&
                  !confirm(
                    "¿Verificaron una conexión confirmada en el sistema real?",
                  )
                )
                  return;
                act({ action: "connection", value: !live.connection });
              }}
            >
              {live.connection
                ? "Ocultar transición"
                : "Confirmar conexión observada"}
            </button>
            <small>La transición nunca cambia el MVP.</small>
          </div>
          {!live.timing.valid && (
            <p className="warning">
              Duración fuera del plan. Corregir en Studio antes de iniciar el
              reloj.
            </p>
          )}
          <p role="status" className="warning">
            {msg}
          </p>
          <details>
            <summary>Ir a una escena</summary>
            {scenes.map((s, i) => (
              <button
                className="scene-jump"
                key={s.id}
                onClick={() => act({ action: "scene", id: s.id })}
              >
                {i + 1}. {s.title}
              </button>
            ))}
          </details>
        </aside>
      </div>
    </main>
  );
}
export function App() {
  const { live, online, project } = useLive(),
    [admin, setAdmin] = useState<boolean | null>(null),
    [started, setStarted] = useState(false),
    [localScene, setLocalScene] = useState<string | null>(null);
  const path = location.pathname,
    privateRoute =
      path === "/presenter" || path === "/studio" || path === "/admin";
  useEffect(() => {
    if (privateRoute)
      api("/api/session")
        .then((v) => setAdmin(v.admin))
        .catch(() => setAdmin(false));
  }, [privateRoute]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector(".qr-screen[open]")) return;
      if (e.altKey && e.key.toLowerCase() === "e") location.href = "/studio";
      if (e.altKey && e.key.toLowerCase() === "p") location.href = "/presenter";
      if (e.key.toLowerCase() === "f" && !privateRoute)
        document.documentElement.requestFullscreen?.().catch(() => {});
      if (
        !privateRoute &&
        path !== "/vote" &&
        !online &&
        ["ArrowLeft", "ArrowRight"].includes(e.key)
      ) {
        const list = project.scenes.filter((s) => !s.hidden),
          i = Math.max(
            0,
            list.findIndex((s) => s.id === (localScene || live?.sceneId)),
          );
        setLocalScene(
          list[
            Math.max(
              0,
              Math.min(list.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)),
            )
          ].id,
        );
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [privateRoute, online, project, localScene, live]);
  useEffect(() => {
    for (const path of [
      "/brand/icon.svg",
      "/captures/home-desktop.png",
      "/captures/home-phone.png",
    ]) {
      const img = new Image();
      img.src = path;
    }
  }, []);
  if (path === "/vote")
    return <VotePage live={live} online={online} p={project} />;
  if (privateRoute) {
    if (admin === null)
      return <div className="loading">Comprobando acceso…</div>;
    if (!admin) return <Auth onSuccess={() => setAdmin(true)} />;
    if (path === "/studio") return <Studio live={live} />;
    if (!live) return <div className="loading">Conectando…</div>;
    return <Presenter live={live} online={online} p={project} />;
  }
  const scene =
    project.scenes.find(
      (s) => s.id === (online ? live?.sceneId : localScene || live?.sceneId),
    ) || project.scenes.find((s) => !s.hidden)!;
  return (
    <div className="projector">
      <AnimatePresence mode="wait">
        <Slide key={scene.id} scene={scene} p={project} live={live} started={started} />
      </AnimatePresence>
      {!started && (
        <div className="launch-overlay">
          <Brand cinema />
          <p className="eyebrow">EL EXPERIMENTO / BUSCAG</p>
          <h1>
            Todo empieza
            <br />
            con una conexión.
          </h1>
          <button
            className="primary"
            onClick={() => {
              setStarted(true);
              window.dispatchEvent(new Event("buscag-start"));
              document.documentElement.requestFullscreen?.().catch(() => {});
            }}
          >
            Entrar en presentación <ArrowRight size={20} />
          </button>
          <label className="checkbox">
            <input
              type="checkbox"
              onChange={(e) => {
                (window as any).buscagAudio = e.target.checked;
              }}
            />
            Habilitar ambiente y sonidos
          </label>
          <small>
            F: pantalla completa · Alt+P: presentador · Alt+E: Studio
          </small>
        </div>
      )}
      {!online && (
        <div className="offline-tag">
          SIN CONEXIÓN · resultados no disponibles · flechas: avance local
        </div>
      )}
    </div>
  );
}
