/** Where the "sidebar collapsed" choice lives. */
export const RAIL_KEY = "mockme.collapsed";

/**
 * Runs in the <head> before the first paint: marks <html> as collapsed when the person collapsed the rail last time,
 * unless they pinned it open. CSS reads the attribute, so the rail is already
 * the right width on the first frame.
 */
export const RAIL_BOOT_SCRIPT = `(function(){try{var v=localStorage.getItem(${JSON.stringify(RAIL_KEY)});if(v!=="0")document.documentElement.setAttribute("data-collapsed","")}catch(e){}})()`;

export const markRailCollapsed = (collapsed: boolean) => document.documentElement.toggleAttribute("data-collapsed", collapsed);
