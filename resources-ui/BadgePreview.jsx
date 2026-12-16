import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
// Keep the renderer's base styles before the badge positioning overrides.
import "./vendor/Lanyard.css";
import "./badge.css";

const Lanyard = lazy(() => import("./vendor/Lanyard.jsx"));

class BadgeBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** A single retained 3D scene with an accessible, useful static fallback. */
export default function BadgePreview({ resource, assetBase, firstSelectionRequested = false }) {
  const stage = useRef(null);
  const api = useRef(null);
  const entryConsumed = useRef(false);
  const [enabled, setEnabled] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [readyFor, setReadyFor] = useState("");
  const [failedFor, setFailedFor] = useState("");
  const [modelBack, setModelBack] = useState(false);
  const [staticBack, setStaticBack] = useState(false);
  const [fallbackImageFailed, setFallbackImageFailed] = useState(false);
  const base = assetBase.replace(/\/$/, "");
  const face = `${base}/faces/${resource.id}`;
  const front = `${face}-front.svg`;
  const showModel = enabled && !unavailable;
  // Don't replace a reverse side the visitor is reading while the model loads.
  const ready = showModel && readyFor === front && !staticBack;
  const back = ready ? modelBack : staticBack;
  const fallback = !showModel || failedFor === front || staticBack;

  useEffect(() => {
    if (!window.IntersectionObserver || !window.ResizeObserver || !window.WebGL2RenderingContext) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = navigator.connection;
    // After the first intersection the renderer handles its own visibility.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || motion.matches || connection?.saveData) return;
      observer.disconnect();
      setEnabled(true);
    });
    const updatePreference = () => {
      if (motion.matches || connection?.saveData) {
        observer.disconnect();
        setEnabled(false);
        setReadyFor("");
      } else {
        observer.observe(stage.current);
      }
    };
    updatePreference();
    motion.addEventListener?.("change", updatePreference);
    connection?.addEventListener?.("change", updatePreference);
    return () => {
      observer.disconnect();
      motion.removeEventListener?.("change", updatePreference);
      connection?.removeEventListener?.("change", updatePreference);
    };
  }, []);

  useEffect(() => {
    setStaticBack(false);
    setFallbackImageFailed(false);
  }, [resource.id]);

  useEffect(() => {
    // Wait for the currently selected print, including rapid switches. Clicking
    // the already-selected card also requests the one-time entry animation.
    if (firstSelectionRequested && ready && !entryConsumed.current && api.current?.drop()) {
      entryConsumed.current = true;
    }
  }, [firstSelectionRequested, ready, front]);

  const onLoadState = (status, path) => {
    if (status === "unavailable") setUnavailable(true);
    if (status === "loading") setReadyFor("");
    if (status === "ready") {
      setReadyFor(path);
      setFailedFor("");
    }
    if (status === "error") setFailedFor(path);
  };

  const flip = () => {
    if (ready && api.current) api.current.flip();
    else setStaticBack((value) => !value);
  };

  return (
    <div className="rp-badge-preview" data-resource={resource.id} data-ready={ready}>
      <div ref={stage} className="rp-badge-stage" role="group" aria-label={`${resource.name} resource pass`}>
        <div className="rp-badge-aura" aria-hidden="true" />
        {showModel && (
          <BadgeBoundary onError={() => setUnavailable(true)}>
            <Suspense fallback={null}>
              <Lanyard
                apiRef={api}
                onLoadState={onLoadState}
                onFaceChange={setModelBack}
                frontImage={front}
                backImage={`${face}-back.svg`}
                strapImage={`${face}-strap.svg`}
                strapColor="#8e44ad"
                cardColor="#faf8fc"
                crispFront
                finish="glossy"
                size={0.69}
                strapLength={0.32}
                strapWidth={0.7}
                damping={0.66}
                elasticity={0.3}
                breeze={0}
                intro={false}
                className={ready ? "rp-badge-model rp-badge-model--ready" : "rp-badge-model"}
              />
            </Suspense>
          </BadgeBoundary>
        )}
        {!ready && (
          <div className="rp-badge-static" data-fallback={fallback}>
            <span className="rp-badge-static-strap" aria-hidden="true" />
            <span className="rp-badge-static-clip" aria-hidden="true" />
            {!fallbackImageFailed ? (
              <img
                src={`${face}-${back ? "back" : "front"}.svg`}
                alt={`${resource.name} pass, ${back ? "back" : "front"}`}
                onError={() => setFallbackImageFailed(true)}
              />
            ) : (
              <div className="rp-badge-text-fallback">
                <span>RESEARCH TOOLKIT</span>
                <strong>{resource.name}</strong>
                <p>{back ? resource.note : resource.description}</p>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="rp-badge-caption">
        <p className="rp-sr-only" aria-live="polite">
          {back ? `Back of ${resource.name} pass. ${resource.note}` : `Front of ${resource.name} pass. ${resource.description}`}
        </p>
        <p aria-live="polite" className="rp-badge-hint">
          {fallback ? "Static preview · All links remain available" : ready ? "Drag to swing · Click to flip" : "Preparing your pass…"}
        </p>
        <button
          className="rp-flip-button"
          type="button"
          onClick={flip}
          aria-label={`Show ${back ? "front" : "back"} of ${resource.name} pass`}
          aria-pressed={back}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M15 6a6 6 0 1 0 1 7M15 2v4h-4" />
          </svg>
          {back ? "Front of pass" : "Flip pass"}
        </button>
      </div>
    </div>
  );
}
