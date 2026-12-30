from datetime import datetime

from odoo import models
from odoo.tools import str2bool

# System Parameters only offers a plain text value, so the expiration date is
# entered as dd-mm-yyyy (matching the "dd-mm-yyyy" placeholder text seeded in
# data/ir_config_parameter_data.xml) and converted to ISO here for the frontend.
EXPIRATION_DATE_FORMAT = '%d-%m-%Y'


class IrHttp(models.AbstractModel):

    _inherit = 'ir.http'

    #----------------------------------------------------------
    # Functions
    #----------------------------------------------------------

    def session_info(self):
        result = super().session_info()
        if self.env.user._is_internal():
            allowed_companies = result.get('user_companies', {}).get('allowed_companies', {})
            for company in self.env.user.company_ids.with_context(bin_size=True):
                if company.id not in allowed_companies:
                    continue
                allowed_companies[company.id].update({
                    'has_bit_home_background': bool(company.bit_home_background),
                    'bit_home_topbar_color': company.bit_home_topbar_color or '#9900ff',
                    'bit_home_primary_color': company.bit_home_primary_color or '#9900ff',
                })
            icp = self.env['ir.config_parameter'].sudo()
            date_str = (icp.get_param('bit-database-expiration-date') or '').strip()
            expiration_date = False
            if date_str:
                try:
                    expiration_date = datetime.strptime(date_str, EXPIRATION_DATE_FORMAT).date().isoformat()
                except ValueError:
                    expiration_date = False
            result['bit_home_expiration'] = {
                'enabled': str2bool(icp.get_param('bit-database-expiration') or 'False', False),
                'date': expiration_date,
                'db_name': self.env.cr.dbname,
                'contact_number': icp.get_param('bit-database-expiration-contact-number') or '',
                'contact_name': icp.get_param('bit-database-expiration-contact-name') or '',
            }
        return result
