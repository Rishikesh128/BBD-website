import { NavBar } from "@web/webclient/navbar/navbar";
import { useService, useBus } from "@web/core/utils/hooks";
import { onMounted, onPatched, onWillUnmount } from "@odoo/owl";
import { patch } from "@web/core/utils/patch";
import { toBitozeUrl } from "../webclient/router_patch";

patch(NavBar.prototype, {
    setup() {
        super.setup();
        this._bh = useService("bit_homepage");

        useBus(this.env.bus, "BH:TOGGLED", () => this._bhUpdateNavbar());
        onMounted(() => this._bhUpdateNavbar());
        onPatched(() => this._bhUpdateNavbar());

        // Intercept waffle button click before the Dropdown component handles it
        const onWaffleClick = this._onWaffleClick.bind(this);
        onMounted(() => this.root.el?.addEventListener("click", onWaffleClick, { capture: true }));
        onWillUnmount(() => this.root.el?.removeEventListener("click", onWaffleClick, { capture: true }));
    },

    _onWaffleClick(ev) {
        const btn = ev.target.closest(".o_navbar_apps_menu button");
        if (!btn) return;
        ev.stopPropagation();
        ev.preventDefault();
        if (this._bh.hasHomeMenu) {
            // On home menu with history → go back to the previous app
            this._bh.toggle(false);
        } else {
            // Inside an app → open home menu
            this._bh.toggle(true);
        }
    },

    getMenuItemHref(payload) {
        return toBitozeUrl(super.getMenuItemHref(payload));
    },

    // Mobile "All Apps" button
    onAllAppsBtnClick() {
        this._bh.toggle(true);
        this._closeAppMenuSidebar();
    },

    _bhUpdateNavbar() {
        const navbar = this.root.el;
        if (!navbar) return;
        const inApp = !this._bh.hasHomeMenu;
        const hasHistory = this._bh.hasBackgroundAction;

        const appSubMenus = this.appSubMenus.el;
        if (appSubMenus) {
            appSubMenus.classList.toggle("o_hidden", this._bh.hasHomeMenu);
        }
        const breadcrumb = navbar.querySelector(".o_breadcrumb");
        if (breadcrumb) {
            breadcrumb.classList.toggle("o_hidden", this._bh.hasHomeMenu);
        }
        const menuBrand = navbar.querySelector(".o_menu_brand");
        if (menuBrand) {
            menuBrand.classList.toggle("o_hidden", this._bh.hasHomeMenu);
        }

        const appsMenu = navbar.querySelector(".o_navbar_apps_menu");
        if (appsMenu) {
            // In app → left angle bracket on hover
            appsMenu.classList.toggle("o_bh_in_app", inApp);
            // On home menu with history → show right angle bracket; else hide button
            appsMenu.classList.toggle("o_bh_has_history", !inApp && hasHistory);
            appsMenu.classList.toggle("o_bh_no_history", !inApp && !hasHistory);
        }
    },
});
