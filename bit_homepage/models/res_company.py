from odoo import fields, models


class ResCompany(models.Model):

    _inherit = 'res.company'

    #----------------------------------------------------------
    # Fields
    #----------------------------------------------------------

    bit_home_background = fields.Binary(
        string='Home Screen Background',
        attachment=True,
    )
    bit_home_topbar_color = fields.Char(
        string='Home Topbar Color',
        default='#9900ff',
    )
    bit_home_primary_color = fields.Char(
        string='Home Primary Color',
        default='#9900ff',
    )
