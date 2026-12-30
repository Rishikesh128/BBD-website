import { router, startRouter } from "@web/core/browser/router";

// The backend webclient lives under /bitoze instead of /odoo
// (e.g. /bitoze/sales). Core's router only knows "/odoo", so we translate at
// its two patchable entry points (stateToUrl / urlToState) and keep /odoo
// urls working as input, since core and other modules still generate them.
// The server side counterpart is in controllers/main.py.

export const BITOZE_PREFIX = "/bitoze";
const ODOO_PREFIX = "/odoo";

function hasPrefix(pathname, prefix) {
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * /odoo/... → /bitoze/... ; any other url is returned as is.
 *
 * @param {string} url absolute path (with optional query string)
 */
export function toBitozeUrl(url) {
    if (typeof url === "string" && hasPrefix(url.split("?")[0], ODOO_PREFIX)) {
        return BITOZE_PREFIX + url.slice(ODOO_PREFIX.length);
    }
    return url;
}

const originalStateToUrl = router.stateToUrl;
const originalUrlToState = router.urlToState;

router.stateToUrl = (state) => toBitozeUrl(originalStateToUrl(state));

router.urlToState = (urlObj) => {
    if (!hasPrefix(urlObj.pathname, BITOZE_PREFIX)) {
        return originalUrlToState(urlObj);
    }
    const odooUrl = new URL(urlObj.href);
    odooUrl.pathname = ODOO_PREFIX + urlObj.pathname.slice(BITOZE_PREFIX.length);
    return originalUrlToState(odooUrl);
};

// Core's router parses the current url as soon as its module is evaluated,
// i.e. before this patch existed, so a /bitoze url was not understood. Parse
// it again now that the router knows about /bitoze.
startRouter();

// Core intercepts clicks on internal /odoo links (to load them in place
// instead of reloading the page) only while the current page is itself under
// /odoo. Do the same for /bitoze. Registered after core's listener, so a link
// core already handled is skipped through defaultPrevented.
window.addEventListener("click", (ev) => {
    if (
        ev.defaultPrevented ||
        ev.button !== 0 ||
        ev.ctrlKey ||
        ev.metaKey ||
        ev.shiftKey ||
        ev.altKey ||
        ev.target.closest("[contenteditable]") ||
        !hasPrefix(window.location.pathname, BITOZE_PREFIX)
    ) {
        return;
    }
    const a = ev.target.closest("a");
    const href = a?.getAttribute("href");
    if (!href || href.startsWith("#") || a.target === "_blank") {
        return;
    }
    let url;
    try {
        url = new URL(a.href);
    } catch {
        return;
    }
    if (
        url.host !== window.location.host ||
        !(
            url.pathname === "/web" ||
            hasPrefix(url.pathname, ODOO_PREFIX) ||
            hasPrefix(url.pathname, BITOZE_PREFIX)
        )
    ) {
        return;
    }
    ev.preventDefault();
    // Same effect as core's handler: adopt the link's state, then trigger
    // ROUTE_CHANGE (the action service then pushes the history entry).
    // Core's state variable is private to its module, so go through its
    // popstate listener, which does exactly that with the given nextState.
    const nextState = router.urlToState(url);
    window.dispatchEvent(new PopStateEvent("popstate", { state: { nextState } }));
});
