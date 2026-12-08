// A program file here is stored gzipped, because GitHub refuses files over 100 MB. It is unpacked as it is asked for.
;(() => {
  const packed = new Set(["solidcraft-web-689e8a48ff676e83_bg.wasm"].map((name) => new URL(name, globalThis.location.href).pathname));
  const real = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, globalThis.location.href);
    if (url.origin !== globalThis.location.origin || !packed.has(url.pathname)) return real.call(globalThis, input, init);
    return real.call(globalThis, url.pathname + '.gz', init).then((r) => (r.ok
      ? new Response(r.body.pipeThrough(new DecompressionStream('gzip')), { headers: { 'Content-Type': 'application/wasm' } })
      : r));
  };
})();
// The Forms compute worker (src/compute_worker.rs): the app's own wasm, started in a worker.
//
// The page (src/form_check_worker.rs) sends the app's wasm-bindgen script and its compiled wasm,
// or the wasm's URL where a browser can't send a compiled module. Both are the files the page
// itself runs, so nothing is downloaded or compiled twice; the service worker answers this worker
// from the page's own build. The app's `main` sees it runs in a worker and answers Form CAD
// requests instead of starting the window. A start that fails is reported to the page as the
// worker's error.
const fail = (error) => setTimeout(() => { throw error; });
const appFile = (value, pattern) => {
  const url = new URL(String(value), self.location.href);
  const here = new URL("./", self.location.href).href;
  if (url.origin !== self.location.origin || !url.href.startsWith(here) || !pattern.test(url.href.slice(here.length))) {
    throw new Error("the Form CAD worker was sent a file that isn't the app's");
  }
  return url.href;
};
self.addEventListener(
  "message",
  async (event) => {
    try {
      const { glue, wasm, module } = event.data || {};
      const script = appFile(glue, /^solidcraft-web(?:-[0-9a-f]+)?\.js$/);
      const compiled = module instanceof WebAssembly.Module ? module : appFile(wasm, /^solidcraft-web(?:-[0-9a-f]+)?_bg\.wasm$/);
      const { default: init } = await import(script);
      await init({ module_or_path: compiled });
    } catch (error) {
      fail(error);
    }
  },
  { once: true },
);
