import { WebClient } from "@web/webclient/webclient";
import { useService } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";

patch(WebClient.prototype, {
    setup() {
        super.setup();
        this._bhService = useService("bit_homepage");
    },

    _loadDefaultApp() {
        return this._bhService.toggle(true);
    },
});
