# -*- coding: utf-8 -*-
from odoo import http
from odoo.http import request
from odoo.addons.web.controllers.home import Home as WebHome

# The backend webclient is served under /bitoze instead of /odoo
# (e.g. /bitoze/sales). See static/src/webclient/router_patch.js for the
# client-side half that builds and parses these urls.
BITOZE_PREFIX = '/bitoze'
ODOO_PREFIX = '/odoo'


class Home(WebHome):

    @http.route([
        '/web',
        '/odoo',
        '/odoo/<path:subpath>',
        '/scoped_app/<path:subpath>',
        BITOZE_PREFIX,
        BITOZE_PREFIX + '/<path:subpath>',
    ])
    def web_client(self, s_action=None, **kw):
        # Plenty of places still produce /odoo urls (emails, chatter links,
        # core redirects after login, ...). Send them to the /bitoze
        # equivalent, keeping the subpath and query string.
        path = request.httprequest.path
        if path == ODOO_PREFIX or path.startswith(ODOO_PREFIX + '/'):
            url = BITOZE_PREFIX + path[len(ODOO_PREFIX):]
            query = request.httprequest.query_string.decode()
            if query:
                url = f'{url}?{query}'
            # 303, not 301: a cached permanent redirect would outlive the
            # module if it were ever uninstalled.
            return request.redirect(url, 303)
        return super().web_client(s_action, **kw)
