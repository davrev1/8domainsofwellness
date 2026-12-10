import { useEffect, useState } from "react";

const KEY = "ou_install_dismissed";

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function isIOS() {
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
}

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null);
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === "1"; } catch {}
    if (dismissed || isStandalone()) return;

    const onPrompt = (e) => { e.preventDefault(); setDeferred(e); setShow(true); };
    window.addEventListener("beforeinstallprompt", onPrompt);

    // iPhone has no install button, so show the Share-menu tip after a short delay.
    let t;
    if (isIOS()) { setIos(true); t = setTimeout(() => setShow(true), 4000); }

    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); clearTimeout(t); };
  }, []);

  const dismiss = () => {
    setShow(false);
    try { localStorage.setItem(KEY, "1"); } catch {}
  };

  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
    dismiss();
  };

  if (!show) return null;

  return (
    <div role="dialog" aria-label="Install Origins Unity" style={{
      position: "fixed", left: 16, right: 16, bottom: "calc(16px + env(safe-area-inset-bottom))",
      maxWidth: 440, margin: "0 auto", zIndex: 1000,
      background: "#1A1510", border: "1px solid rgba(196,120,42,0.45)", borderRadius: 14,
      padding: "14px 16px", display: "flex", alignItems: "center", gap: 12,
      boxShadow: "0 10px 30px rgba(0,0,0,0.5)", color: "#F5ECD7", fontFamily: "'DM Sans', sans-serif",
    }}>
      <img src="/icons/icon-192.png" alt="" width="40" height="40" style={{ borderRadius: 10, flexShrink: 0 }} />
      <div style={{ flex: 1, fontSize: 14, lineHeight: 1.4 }}>
        <div style={{ fontWeight: 600 }}>Put Origins Unity on your home screen</div>
        <div style={{ opacity: 0.7, fontSize: 13 }}>
          {ios ? <>Tap the Share button, then <b>Add to Home Screen</b>.</> : "One tap. Works offline, opens like an app."}
        </div>
      </div>
      {!ios && deferred && (
        <button onClick={install} style={{
          background: "#C4782A", color: "#0E0B08", border: 0, borderRadius: 8,
          padding: "8px 14px", fontWeight: 600, cursor: "pointer", fontSize: 14,
        }}>Install</button>
      )}
      <button onClick={dismiss} aria-label="Dismiss" style={{
        background: "transparent", border: 0, color: "#F5ECD7", opacity: 0.6,
        fontSize: 20, cursor: "pointer", padding: 4, lineHeight: 1,
      }}>×</button>
    </div>
  );
}
