/** Scale applied to the whole landing page (see components/page-scale.tsx). */
export const pageZoom = (w: number) => (w < 1024 ? 1 : Math.max(0.72, Math.min(0.9, (w / 1440) * 0.97)));

/** Same formula as `pageZoom`, as a string for the inline boot script so the first paint is already scaled. */
export const BOOT_SCRIPT = `(function(){var w=window.innerWidth;var z=w<1024?1:Math.max(.72,Math.min(.9,w/1440*.97));document.documentElement.style.setProperty('--page-zoom',String(z));})();`;
