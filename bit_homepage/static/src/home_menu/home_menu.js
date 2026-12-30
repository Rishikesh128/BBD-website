import { useHotkey } from "@web/core/hotkeys/hotkey_hook";
import { useService } from "@web/core/utils/hooks";
import { useSortable } from "@web/core/utils/sortable_owl";
import { user } from "@web/core/user";
import { deserializeDate, formatDate } from "@web/core/l10n/dates";

import {
    Component,
    onMounted,
    onPatched,
    onWillUpdateProps,
    useExternalListener,
    useRef,
    useState,
} from "@odoo/owl";

export class HomeMenu extends Component {
    static template = "bit_homepage.HomeMenu";

    static props = {
        apps: { type: Array },
        reorderApps: { type: Function },
        expirationEnabled: { type: Boolean, optional: true },
        expirationDate: { type: [String, { value: null }], optional: true },
        expirationDbName: { type: String, optional: true },
        expirationContactNumber: { type: String, optional: true },
        expirationContactName: { type: String, optional: true },
        isExpired: { type: Boolean, optional: true },
    };

    setup() {
        this.menus = useService("menu");
        this.homeMenuService = useService("bit_homepage");
        this.command = useService("command");
        this.ui = useService("ui");
        this.state = useState({ focusedIndex: null });
        this.rootRef = useRef("root");
        this.searchInputRef = useRef("searchInput");
        this.compositionStart = false;

        this._registerHotkeys();

        useSortable({
            ref: this.rootRef,
            elements: ".o_bh_draggable",
            cursor: "move",
            delay: 500,
            tolerance: 10,
            onWillStartDrag: ({ element }) => {
                element.children[0]?.classList.add("o_bh_dragged_app");
            },
            onDrop: ({ element, previous }) => this._sortAppDrop({ element, previous }),
        });

        onWillUpdateProps(() => {
            this.state.focusedIndex = null;
        });

        useExternalListener(window, "keydown", this._onKeydownFocusInput.bind(this));

        onMounted(() => {
            this._focusSearchInput();
        });

        onPatched(() => {
            if (this.state.focusedIndex !== null) {
                const el = this.rootRef.el?.querySelector(".o_bh_app.o_focused");
                if (el) {
                    el.scrollIntoView({ block: "center" });
                }
            }
        });
    }

    get displayedApps() {
        return this.props.apps;
    }

    // On small screens the type-to-search input is not rendered at all:
    // keeping it focused would pop up the on-screen keyboard on every visit.
    get isSearchEnabled() {
        return !this.ui.isSmall;
    }

    get formattedExpirationDate() {
        return this.props.expirationDate
            ? formatDate(deserializeDate(this.props.expirationDate))
            : "";
    }

    get expirationStatusText() {
        return this.props.isExpired ? "is expired on" : "will expire on";
    }

    get whatsappContactUrl() {
        const message =
            `${this.props.expirationDbName} database ${this.expirationStatusText} ` +
            `${this.formattedExpirationDate}, need to fix this`;
        return `https://wa.me/${this.props.expirationContactNumber}?text=${encodeURIComponent(message)}`;
    }

    get maxIconNumber() {
        const w = window.innerWidth;
        if (w < 576) return 3;
        if (w < 768) return 4;
        return 6;
    }

    _updateFocusedIndex(cmd) {
        const apps = this.displayedApps;
        const last = apps.length - 1;
        if (last < 0) return;
        let idx = this.state.focusedIndex;
        if (idx === null) {
            this.state.focusedIndex = 0;
            return;
        }
        const cols = this.maxIconNumber;
        const lines = Math.ceil(apps.length / cols);
        const currentLine = Math.ceil((idx + 1) / cols);
        let next;
        switch (cmd) {
            case "prev":   next = idx - 1; break;
            case "next":   next = idx + 1; break;
            case "left":
                next = idx % cols ? idx - 1 : idx + Math.min(last - idx, cols - 1);
                break;
            case "right":
                next = (idx === last || (idx + 1) % cols === 0) ? (currentLine - 1) * cols : idx + 1;
                break;
            case "up":
                next = currentLine === 1
                    ? Math.min(idx + (lines - 1) * cols, last)
                    : idx - cols;
                break;
            case "down":
                next = currentLine === lines ? idx % cols : Math.min(idx + cols, last);
                break;
        }
        if (next < 0) next = last;
        else if (next > last) next = 0;
        this.state.focusedIndex = next;
    }

    _registerHotkeys() {
        [
            ["ArrowDown",  () => this._updateFocusedIndex("down")],
            ["ArrowUp",    () => this._updateFocusedIndex("up")],
            ["ArrowRight", () => this._updateFocusedIndex("right")],
            ["ArrowLeft",  () => this._updateFocusedIndex("left")],
            ["Tab",        () => this._updateFocusedIndex("next")],
            ["shift+Tab",  () => this._updateFocusedIndex("prev")],
            ["Enter", () => {
                const app = this.displayedApps[this.state.focusedIndex];
                if (app) this.menus.selectMenu(app);
            }],
            ["Escape", () => this.homeMenuService.toggle(false)],
        ].forEach(([key, fn]) => useHotkey(key, fn, { allowRepeat: true }));
    }

    _sortAppDrop({ element, previous }) {
        const order = this.props.apps.map((a) => a.xmlid);
        const xmlid = element.children[0]?.dataset.menuXmlid;
        const idx = order.indexOf(xmlid);
        order.splice(idx, 1);
        if (previous) {
            const prevIdx = order.indexOf(previous.children[0]?.dataset.menuXmlid);
            order.splice(prevIdx + 1, 0, xmlid);
        } else {
            order.unshift(xmlid);
        }
        this.props.reorderApps(order);
        user.setUserSettings("homemenu_config", JSON.stringify(order));
    }

    _focusSearchInput() {
        if (!this.isSearchEnabled) {
            return;
        }
        this.searchInputRef.el?.focus({ preventScroll: true });
    }

    _onKeydownFocusInput() {
        const active = document.activeElement;
        if (
            this.isSearchEnabled &&
            active !== this.searchInputRef.el &&
            this.ui.activeElement === document &&
            !["TEXTAREA", "INPUT"].includes(active.tagName)
        ) {
            this._focusSearchInput();
        }
    }

    _onInputSearch() {
        const onClose = () => {
            this._focusSearchInput();
            if (this.searchInputRef.el) {
                this.searchInputRef.el.value = "";
            }
        };
        const searchValue = this.compositionStart ? "/" : `/${this.searchInputRef.el.value.trim()}`;
        this.compositionStart = false;
        this.command.openMainPalette({ searchValue }, onClose);
    }

    _onInputBlur() {
        setTimeout(() => {
            if (document.activeElement === document.body && this.ui.activeElement === document) {
                this._focusSearchInput();
            }
        }, 0);
    }

    _onCompositionStart() {
        this.compositionStart = true;
    }

    onAppClick(app) {
        this.menus.selectMenu(app);
    }
}
