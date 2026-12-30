from odoo import http
from odoo.http import request


class BBDChController(http.Controller):

    @http.route('/diet-plan', type='http', auth='public', website=True)
    def diet_plan(self, **kwargs):
        return request.render("bbd_health.bbd_health_diet_plan")

    @http.route('/contact_us', type='http', auth='public', website=True)
    def contact_us(self, **kwargs):
        return request.render("bbd_health.tch_bbd_contact")

    @http.route('/about_us', type='http', auth='public', website=True)
    def about_us(self, **kwargs):
        return request.render("bbd_health.tch_bbd_about")

    @http.route('/contact_me', type='json', auth='public', website=True, methods=['POST'])
    def contact_me(self):
        try:
            data = request.httprequest.json
            name = data.get('name')
            email = data.get('email')
            phone = data.get('phone')
            inquiry_type = data.get('inquiry_type')
            message = data.get('message')

            medium = request.env['utm.medium'].sudo().search([('name', '=', 'Website')], limit=1)
            inquiry = request.env['crm.tag'].sudo().search([('name', '=', inquiry_type)], limit=1)
            if not inquiry:
                inquiry = request.env['crm.tag'].sudo().create({'name': inquiry_type})

            if not medium:
                medium = request.env['utm.medium'].sudo().create({'name': 'Website'})

            lead = request.env['crm.lead'].sudo().search(['|', ('email_from', '=', email), ('phone', '=', phone)]).filtered(lambda l: not l.stage_id.is_won)
            if lead:
                return {'status': 'success', 'message': 'We found an existing inquiry from you. Our team will get back to you shortly.'}
            else:
                lead = request.env['crm.lead'].sudo().create({'name': f'{name} {inquiry_type}', 'medium_id': medium.id,
                                                          'contact_name': name, 'description': message,
                                                          'email_from': email, 'phone': phone})
                lead.write({'tag_ids': [(4, inquiry.id)]})
                return {'status': 'success',
                        'message': 'We have received your message. Our team will get back to you shortly.'}
        except Exception as e:
            return {'status': 'error', 'message': 'There was an error sending your message. Please try again later.'}

