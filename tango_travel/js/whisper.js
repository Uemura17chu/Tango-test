/* =========================================================
   TTWhisper（2026-12-18）：ホーム画面のアイコンから開いた iPad 用の「声 → 英語の文字」
   ・アイコンから開くと Safari の音声認識（webkitSpeechRecognition）が動かない（Apple の制限）。
   ・そこで、マイクで録音し、iPad の中で Whisper（tiny.en）を使って英語の文字にする。
   ・道具とモデルは、まず同じサイトの /eigo-media/whisper/ から読む。なければ CDN・huggingface から。
   ・記録（tangoTravel_v1 など）には何も書かない。
   ========================================================= */
window.TTWhisper = (function () {
  const HOME = "/eigo-media/whisper/";
  const standalone = (() => { try { return navigator.standalone === true || matchMedia("(display-mode: standalone)").matches; } catch (e) { return false; } })();
  let asr = null, loading = null, mr = null, chunks = [], stream = null;
  async function lib() {
    try {
      const m = await import(HOME + "transformers.min.js");
      m.env.allowLocalModels = true; m.env.localModelPath = HOME + "models/"; m.env.allowRemoteModels = true;
      m.env.backends.onnx.wasm.wasmPaths = HOME;
      return m;
    } catch (e) { return import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1"); }
  }
  function load(onPct) {
    if (asr) return Promise.resolve(asr);
    if (loading) return loading;
    const seen = {};
    loading = lib().then(m => m.pipeline("automatic-speech-recognition", "Xenova/whisper-tiny.en", {dtype: "q8", device: "wasm",
      progress_callback: p => { if (p.status === "progress" && p.file) { seen[p.file] = [p.loaded || 0, p.total || 0];
        const v = Object.values(seen), a = v.reduce((x, y) => x + y[0], 0), b = v.reduce((x, y) => x + y[1], 0);
        if (b && onPct) onPct(Math.min(99, Math.round(a / b * 100))); } }}))
      .then(p => { asr = p; return p; })
      .catch(e => { loading = null; throw e; });
    return loading;
  }
  // マイクを全部止める（録音中でも、許可を待っていても）
  function cancel() {
    const m = mr, st = stream; mr = null; stream = null; chunks = [];
    try { if (m && m.state !== "inactive") { m.onstop = null; m.stop(); } } catch (e) {}
    try { if (st) st.getTracks().forEach(t => t.stop()); } catch (e) {}
  }
  // isLive()：許可を待っているあいだに、スキップ・画面の移動などで不要になっていないか。不要なら、許可されても録音しない
  async function start(isLive) {
    cancel();
    const st = await navigator.mediaDevices.getUserMedia({audio: true});
    if (isLive && !isLive()) { try { st.getTracks().forEach(t => t.stop()); } catch (e) {} throw new Error("gone"); }
    stream = st; chunks = [];
    // 12/19 dot さんの指摘：録音機の用意・開始に失敗したら、その場でマイクを全部止めてから知らせる
    try { mr = new MediaRecorder(stream); mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; mr.start(); }
    catch (e) { cancel(); throw e; }
  }
  function stop() {
    return new Promise(res => {
      const m = mr, st = stream;
      if (!m) { cancel(); return res(null); }
      m.onstop = () => { try { st.getTracks().forEach(t => t.stop()); } catch (e) {} res(new Blob(chunks, {type: m.mimeType})); };
      mr = null; stream = null;
      try { m.stop(); } catch (e) { try { st.getTracks().forEach(t => t.stop()); } catch (e2) {} res(null); }
    });
  }
  async function to16k(blob) {
    const buf = await blob.arrayBuffer(); const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const ab = await new Promise((r, j) => ctx.decodeAudioData(buf, r, j)); try { ctx.close(); } catch (e) {}
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(ab.duration * 16000)), 16000);
    const s = off.createBufferSource(); s.buffer = ab; s.connect(off.destination); s.start();
    return (await off.startRendering()).getChannelData(0);
  }
  async function stopAndRead() {
    const blob = await stop(); if (!blob) return "";
    const o = await (await load())(await to16k(blob));
    return (o && o.text || "").trim();
  }
  return {standalone, load, ready: () => !!asr, start, stop, cancel, stopAndRead};
})();
