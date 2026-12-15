// geotiff starts its decoder workers from a data: URL, which a strict
// worker-src CSP (e.g. notebook.link) blocks. This loader replaces the body of
// geotiff's `dist-module/worker/create.js` so the worker is bundled and served
// as a file instead.
//
// The worker is resolved relative to the `create.js` being replaced, so every
// geotiff copy in the bundle (e.g. ol's nested geotiff 3.x next to our 2.x)
// starts its *own* `decoder.js`. Resolving a single fixed path would hand some
// pools a `decoder.js` from another major version, which in geotiff 2.x is not
// a worker script at all: tiles would then wait for a reply forever.
module.exports = function geotiffWorkerLoader() {
  return `export default function create() {
  return new Worker(new URL('./decoder.js', import.meta.url));
}
`;
};
