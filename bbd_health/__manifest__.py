# Part of Odoo. See LICENSE file for full copyright and licensing details.

{
    'name': 'BBD Health',
    'category': 'Theme',
    'sequence': 20,
    'summary': 'BBD Health Website Theme',
    'version': '1.2',
    'depends': ['base', 'web', 'website'],
    'installable': True,
    'data': [
        'views/header.xml',
        'views/footer.xml',
        'views/home.xml',
        'views/diet_plan.xml',
        'views/contact_us.xml',
        'views/about_us.xml',
        'views/page_loader.xml',
    ],
    'images': [
        'static/description/logo.png',
        'static/description/tech-chromosome web.jpg',
    ],
    'demo': [],
    'application': True,
    'assets': {
        'web.assets_frontend': [
        ],
    },
    'license': 'LGPL-3',
}
