from odoo import fields, models


class ResUsersSettings(models.Model):

    _inherit = 'res.users.settings'

    #----------------------------------------------------------
    # Fields
    #----------------------------------------------------------

    # JSON-encoded list of app menu xmlids, written by the home menu when the
    # user drag-and-drops apps (set_res_users_settings ignores unknown keys,
    # so the field must exist for the custom order to be saved).
    homemenu_config = fields.Char(
        string='Home Menu Configuration',
        readonly=True,
    )
