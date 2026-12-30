{
    "name": "Bit Homepage",
    "summary": "Enterprise-style app launcher homepage for Odoo 19 Community, served at /bitoze.",
    "description": """
Adds the Odoo Enterprise "home menu" app-launcher grid to Community edition:

- Full-screen grid of installed apps, replacing the default "open first app" behaviour.
- Keyboard navigation (arrow keys, Tab), type-to-search (opens the command palette).
- Drag-and-drop app reordering, saved per user.
- Waffle/all-apps button in the navbar toggles the home menu, with back/forward
  angle-bracket affordances matching Enterprise.
- Backend urls use /bitoze instead of /odoo (e.g. /bitoze/sales); old
  /odoo links redirect to their /bitoze equivalent.
- General Settings > Bit Homepage lets you upload a logo, shown in the
  top-left corner behind the app tiles; falls back to a mesh pattern when empty.
- Mobile friendly: on small screens the type-to-search input (which would pop
  up the on-screen keyboard) and the corner logo are hidden.
""",
    "version": "19.0.1.0.0",
    "category": "Extra Tools",
    "author": "Bitoze",
    "license": "LGPL-3",
    "depends": ["web", "base_setup", "website"],
    "data": [
        "data/ir_config_parameter_data.xml",
        "views/res_config_settings_views.xml",
        "views/website_layout_templates.xml",
    ],
    "assets": {
        "web.assets_backend": [
            "bit_homepage/static/src/webclient/router_patch.js",
            "bit_homepage/static/src/home_menu/home_menu.scss",
            "bit_homepage/static/src/home_menu/home_menu.js",
            "bit_homepage/static/src/home_menu/home_menu.xml",
            "bit_homepage/static/src/home_menu/home_menu_service.js",
            "bit_homepage/static/src/webclient/webclient_patch.js",
            "bit_homepage/static/src/navbar/navbar_patch.js",
        ],
    },
    "application": False,
    "installable": True,
}
