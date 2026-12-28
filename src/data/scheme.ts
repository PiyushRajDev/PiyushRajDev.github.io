export const SCHEME_KEY = "color-scheme";

/** Runs before first paint, so a saved choice never flashes the other scheme. */
export const schemeScript = `try{const s=localStorage.getItem("${SCHEME_KEY}");if(s==="light"||s==="dark")document.documentElement.dataset.scheme=s}catch{}`;
