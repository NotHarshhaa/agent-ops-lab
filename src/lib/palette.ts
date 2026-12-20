/** Runs before the first paint, so a saved color scheme never flashes. The key is the one in store.ts. */
export const PALETTE_SCRIPT =
  "try{document.documentElement.dataset.palette=JSON.parse(localStorage.getItem('agent-ops-lab:palette')).name}catch{}"
