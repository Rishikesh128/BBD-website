from odoo import fields, models


class ResConfigSettings(models.TransientModel):

    _inherit = 'res.config.settings'

    #----------------------------------------------------------
    # Fields
    #----------------------------------------------------------

    bit_home_background = fields.Binary(
        related='company_id.bit_home_background',
        readonly=False,
    )
    bit_home_topbar_color = fields.Char(
        related='company_id.bit_home_topbar_color',
        readonly=False,
    )
    bit_home_primary_color = fields.Char(
        related='company_id.bit_home_primary_color',
        readonly=False,
    )
