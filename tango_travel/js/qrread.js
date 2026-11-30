/* QRの写真を読む（冬休みミッションと同じ読み方：大きさと切り取りを変えて何回も試す） */
function loadImage(file) {
  return new Promise((res, rej) => {
    if (window.createImageBitmap) {
      createImageBitmap(file, {imageOrientation: "from-image"}).then(res).catch(() => fallback());
    } else fallback();
    function fallback() {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = () => { URL.revokeObjectURL(url); rej("img"); };
      img.src = url;
    }
  });
}
function enhance(id) {
  const d = id.data; let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; d[i] = y; if (y < lo) lo = y; if (y > hi) hi = y; }
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(255, (d[i] - lo) * 255 / span)); d[i] = d[i + 1] = d[i + 2] = v; }
  return id;
}
async function readQR(file, progress) {
  if (!window.jsQR) return {err: "noqr"};
  let img;
  try { img = await loadImage(file); } catch (e) { return {err: "img"}; }
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || !ih) return {err: "img"};
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", {willReadFrequently: true});
  const crops = [[0, 0, 1, 1], [0.1, 0.1, 0.8, 0.8], [0.05, 0.15, 0.9, 0.6]];
  const sizes = [800, 1100, 600, 1500, 450];
  let n = 0; const total = crops.length * sizes.length * 2;
  for (const c of crops) {
    const sx = Math.round(iw * c[0]), sy = Math.round(ih * c[1]), sw = Math.round(iw * c[2]), sh = Math.round(ih * c[3]);
    for (const size of sizes) {
      const sc = Math.min(1, size / Math.max(sw, sh));
      canvas.width = Math.max(1, Math.round(sw * sc)); canvas.height = Math.max(1, Math.round(sh * sc));
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      for (const mode of [0, 1]) {
        n++;
        if (n % 3 === 1) { progress && progress(Math.round(n * 100 / total) + "%"); await new Promise(r => setTimeout(r, 0)); }
        try {
          let id = ctx.getImageData(0, 0, canvas.width, canvas.height);
          if (mode) id = enhance(id);
          const r = jsQR(id.data, id.width, id.height, {inversionAttempts: mode ? "attemptBoth" : "dontInvert"});
          if (r && r.data) { if (img.close) img.close(); return {data: r.data}; }
        } catch (e) {}
      }
    }
  }
  if (img.close) img.close();
  return {err: "noqr"};
}
