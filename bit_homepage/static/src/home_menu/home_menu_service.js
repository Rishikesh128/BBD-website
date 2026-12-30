import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { session } from "@web/session";
import { user } from "@web/core/user";
import { url } from "@web/core/utils/urls";
import { Mutex } from "@web/core/utils/concurrency";
import { useBus, useService } from "@web/core/utils/hooks";
import { computeAppsAndMenuItems, reorderApps } from "@web/webclient/menus/menu_helpers";
import {
    ControllerNotFoundError,
    standardActionServiceProps,
} from "@web/webclient/actions/action_service";
import { HomeMenu } from "./home_menu";
import { toBitozeUrl } from "../webclient/router_patch";

import { Component, onMounted, onWillUnmount, reactive, xml } from "@odoo/owl";

function hexToRgbTriplet(hex) {
    const clean = (hex || "").replace("#", "");
    const full = clean.length === 3
        ? clean.split("").map((c) => c + c).join("")
        : clean;
    const int = parseInt(full, 16);
    if (full.length !== 6 || Number.isNaN(int)) {
        return [63, 81, 181];
    }
    return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

function rgbToHex([r, g, b]) {
    return "#" + [r, g, b]
        .map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0"))
        .join("");
}

// Mixing a color with black by `weight` (mix(black, color, weight) with
// black's channels all 0) — same formula Bootstrap's own shade-color() uses
// to derive .btn-primary's hover/active shades at Sass-compile time.
function shadeRgb([r, g, b], weight) {
    const factor = 1 - weight;
    return [r * factor, g * factor, b * factor];
}

export const bitHomeMenuService = {
    dependencies: ["action"],
    start(env, { action }) {
        const state = reactive({
            hasHomeMenu: false,
            hasBackgroundAction: false,
            toggle,
        });

        const mutex = new Mutex();

        const backgroundImageUrl = user.activeCompany?.has_bit_home_background
            ? url("/web/image", {
                  model: "res.company",
                  field: "bit_home_background",
                  id: user.activeCompany.id,
              })
            : null;
        if (backgroundImageUrl) {
            document.body.style.setProperty("--o-bh-custom-bg-url", `url('${backgroundImageUrl}')`);
        }

        const topbarColor = user.activeCompany?.bit_home_topbar_color || "#9900ff";
        const primaryColor = user.activeCompany?.bit_home_primary_color || "#9900ff";
        const primaryRgb = hexToRgbTriplet(primaryColor);
        // Same shade amounts as Bootstrap's own $btn-hover-bg-shade-amount (15%)
        // and $btn-active-bg-shade-amount (20%), so .btn-primary's hover/active
        // states keep the same relative darkening as stock Odoo buttons.
        const primaryHoverColor = rgbToHex(shadeRgb(primaryRgb, 0.15));
        const primaryActiveColor = rgbToHex(shadeRgb(primaryRgb, 0.20));

        document.body.style.setProperty("--o-bh-topbar-color", topbarColor);
        document.body.style.setProperty("--o-bh-primary-color", primaryColor);
        document.body.style.setProperty("--o-bh-primary-color-rgb", primaryRgb.join(", "));
        document.body.style.setProperty("--o-bh-primary-color-soft", `rgba(${primaryRgb.join(", ")}, 0.1)`);
        document.body.style.setProperty("--o-bh-primary-hover-color", primaryHoverColor);
        document.body.style.setProperty("--o-bh-primary-active-color", primaryActiveColor);

        const expirationInfo = session.bit_home_expiration || {};
        const expirationEnabled = Boolean(expirationInfo.enabled);
        const expirationDate = expirationInfo.date || null;
        const expirationDbName = expirationInfo.db_name || "";
        const expirationContactNumber = expirationInfo.contact_number || "";
        const expirationContactName = expirationInfo.contact_name || "";
        // Valid through the whole expiration day; expired starting the day after.
        const today = new Date();
        const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const isExpired = Boolean(
            expirationEnabled && expirationDate && todayLocal > new Date(`${expirationDate}T00:00:00`)
        );

        class HomeMenuAction extends Component {
            static components = { HomeMenu };
            static target = "current";
            static props = { ...standardActionServiceProps };
            static displayName = _t("Home");
            static template = xml`<HomeMenu t-props="homeMenuProps"/>`;

            setup() {
                this.menus = useService("menu");
                onMounted(() => this.onMounted());
                onWillUnmount(this.onWillUnmount.bind(this));
                useBus(this.env.bus, "MENUS:APP-CHANGED", () => this.render());
            }

            get homeMenuProps() {
                const homemenuConfig = JSON.parse(user.settings?.homemenu_config || "null");
                const rawApps = computeAppsAndMenuItems(this.menus.getMenuAsTree("root")).apps;
                for (const app of rawApps) {
                    app.href = toBitozeUrl(app.href);
                }
                // Sort before wrapping, so the initial ordering doesn't write
                // into a reactive object while rendering.
                if (homemenuConfig) {
                    reorderApps(rawApps, homemenuConfig);
                }
                const apps = reactive(rawApps);
                return {
                    apps,
                    reorderApps: (order) => reorderApps(apps, order),
                    expirationEnabled,
                    expirationDate,
                    expirationDbName,
                    expirationContactNumber,
                    expirationContactName,
                    isExpired,
                };
            }

            onMounted() {
                const { breadcrumbs } = this.env.config;
                state.hasHomeMenu = true;
                state.hasBackgroundAction = breadcrumbs.length > 0;
                this.env.bus.trigger("BH:TOGGLED");
            }

            onWillUnmount() {
                state.hasHomeMenu = false;
                state.hasBackgroundAction = false;
                this.env.bus.trigger("BH:TOGGLED");
            }
        }

        // "menu" is the tag core reserves for the (Enterprise) home menu: the router
        // leaves it out of the url, so the home screen is just /bitoze, and it is
        // kept out of breadcrumbs.
        registry.category("actions").add("menu", HomeMenuAction);

        env.bus.addEventListener("BH:TOGGLED", () => {
            // Mesh is always the base background; the custom image (if any)
            // is layered faded on top of it, inset, so the mesh stays
            // visible around/through it.
            document.body.classList.toggle("o_bh_background", state.hasHomeMenu);
            document.body.classList.toggle("o_bh_custom_background", state.hasHomeMenu && !!backgroundImageUrl);
        });

        async function toggle(show) {
            return mutex.exec(async () => {
                show = show === undefined ? !state.hasHomeMenu : Boolean(show);
                if (show !== state.hasHomeMenu) {
                    if (show) {
                        await action.doAction("menu");
                    } else {
                        try {
                            await action.restore();
                        } catch (err) {
                            if (!(err instanceof ControllerNotFoundError)) {
                                throw err;
                            }
                        }
                    }
                }
                return new Promise((r) => setTimeout(r));
            });
        }

        return state;
    },
};

registry.category("services").add("bit_homepage", bitHomeMenuService);
