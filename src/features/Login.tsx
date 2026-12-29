import { HelpButton } from "./Help";
import { useEffect, useRef, useState } from "react";
import { back, usePop } from "../lib/router";
import { sendCode, verifyCode } from "../sync/auth";
import { Seal } from "../ui/bits";
import { installMode, isStandalone, useInstall } from "../lib/install";
import { InstallGuide } from "./InstallPrompt";
import "./login.css";

const LAST = "kimgane-last-email";

export default function Login() {
  const [email, setEmail] = useState(() => localStorage.getItem(LAST) ?? "");
  const [step, setStep] = useState<"email" | "code">("email");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [wait, setWait] = useState(0); // 다시 보내기까지 남은 초
  const codeRef = useRef<HTMLInputElement>(null);
  const { evt, installed } = useInstall();
  const mode = installMode(evt, installed);
  const guide = usePop("install");

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send() {
    const e = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(e)) { setErr("이메일 주소를 확인해 주세요."); return; }
    setBusy(true); setErr(null);
    try {
      await sendCode(e);
      localStorage.setItem(LAST, e);
      setEmail(e);
      setStep("code");
      setWait(60);
      setTimeout(() => codeRef.current?.focus(), 50);
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }

  async function verify(c = code) {
    if (c.length < 6) return;
    setBusy(true); setErr(null);
    try { await verifyCode(email, c); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  }

  return (
    <main className="login paper">
      <div className="login-card card">
        <Seal size={64} />
        <h1 className="serif">김가네 대동여지도</h1>
        <p className="muted">{localStorage.getItem("kimgane-invite") ? "초대받으셨어요! 이메일로 로그인하면 가족 지도에 들어가요." : "우리 가족만 보는 여행 지도예요."}</p>

        {step === "email" ? (
          <form onSubmit={(e) => { e.preventDefault(); void send(); }}>
            <label className="field">
              <span>이메일</span>
              <input
                className="input"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <button className="btn btn-primary" disabled={busy} style={{ width: "100%", marginTop: 14 }}>
              {busy ? "보내는 중…" : "로그인 코드 받기"}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); void verify(); }}>
            <p className="login-sent"><b>{email}</b>으로 보낸 숫자 8자리를 넣어 주세요.<br /><span className="muted">메일이 안 보이면 스팸함도 확인해 주세요.</span></p>
            <label className="field">
              <span>코드</span>
              <input
                ref={codeRef}
                className="input login-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={10}
                value={code}
                onChange={(e) => {
                  const c = e.target.value.replace(/\D/g, "").slice(0, 8);
                  setCode(c);
                  if (c.length === 8) void verify(c);
                }}
                placeholder="12345678"
              />
            </label>
            <button className="btn btn-primary" disabled={busy || code.length < 8} style={{ width: "100%", marginTop: 14 }}>
              {busy ? "확인 중…" : "들어가기"}
            </button>
            <div className="login-row">
              <button type="button" className="link-btn" onClick={() => { setStep("email"); setCode(""); setErr(null); }}>이메일 바꾸기</button>
              <button type="button" className="link-btn" disabled={wait > 0 || busy} onClick={() => void send()}>
                {wait > 0 ? `다시 보내기 (${wait}초)` : "코드 다시 보내기"}
              </button>
            </div>
          </form>
        )}
        {err && <p className="hint" role="alert">{err}</p>}
      </div>
      {mode && !isStandalone() && (
        <p className="login-install muted">
          {mode === "inapp"
            ? "카카오톡 안에서 열었다면 먼저 Safari·Chrome으로 열어 주세요."
            : mode === "ios"
              ? "아이폰은 홈 화면에 먼저 추가한 뒤 그 아이콘에서 로그인하면 한 번으로 끝나요."
              : "홈 화면에 설치해 두면 앱처럼 열려요."}{" "}
          <button className="link-btn" onClick={() => guide.open()}>방법 보기</button>
        </p>
      )}
      <HelpButton bottom="calc(var(--safe-bottom) + 16px)" />
      {guide.on && mode && <InstallGuide mode={mode} onClose={back} />}
    </main>
  );
}
