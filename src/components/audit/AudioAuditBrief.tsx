"use client";
import { useEffect, useState } from "react";
export function AudioAuditBrief({ text }: { text: string }) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  const [rate, setRate] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => setVoice(speechSynthesis.getVoices().find((v) => v.lang.startsWith("id")));
    load(); speechSynthesis.addEventListener("voiceschanged", load);
    return () => { speechSynthesis.removeEventListener("voiceschanged", load); speechSynthesis.cancel(); };
  }, []);
  const play = () => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice ?? null; u.lang = "id-ID"; u.rate = rate; u.onend = u.onerror = () => setSpeaking(false);
    setSpeaking(true); speechSynthesis.speak(u);
  };
  return (<div className="panel space-y-2"><p>{text}</p>{voice ? <div className="flex flex-wrap items-center gap-2"><button className="btn-alt" onClick={play}>Putar ringkasan</button><button className="btn-alt" onClick={() => { speechSynthesis.cancel(); setSpeaking(false); }}>Hentikan</button><label className="text-sm">Kecepatan <select value={rate} onChange={(e) => setRate(Number(e.target.value))}>{[0.9, 1, 1.15].map((r) => <option key={r} value={r}>{r}x</option>)}</select></label>{speaking && <span className="text-sm">Sedang membacakan</span>}</div> : <p className="text-sm text-warn">Suara Bahasa Indonesia tidak tersedia di browser ini. Baca teks di atas.</p>}</div>);
}
