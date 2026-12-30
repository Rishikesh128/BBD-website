from odoo.tests import HttpCase, tagged


@tagged('post_install', '-at_install')
class TestHomeMenu(HttpCase):

    def test_home_menu_loads(self):
        """/bitoze boots the webclient on the home menu, apps are listed and
        clicking the first one leaves the home menu (no JS errors)."""
        code = """
            const app = document.querySelector('.o_bh_app');
            if (!app) { throw new Error('no app tile rendered'); }
            if (!document.body.classList.contains('o_bh_background')) {
                throw new Error('home menu background class missing');
            }
            app.click();
            const start = Date.now();
            const wait = () => {
                if (!document.querySelector('.o_bh_home_menu') && window.location.pathname !== '/bitoze') {
                    if (!window.location.pathname.startsWith('/bitoze/')) {
                        throw new Error('unexpected url ' + window.location.pathname);
                    }
                    console.log('test successful');
                } else if (Date.now() - start > 10000) {
                    throw new Error('app did not open');
                } else {
                    setTimeout(wait, 100);
                }
            };
            wait();
        """
        self.browser_js('/bitoze', code, ready="!!document.querySelector('.o_bh_home_menu .o_bh_app')", login='admin')

    def test_odoo_url_redirects(self):
        self.authenticate('admin', 'admin')
        response = self.url_open('/odoo/settings?debug=1', allow_redirects=False)
        self.assertEqual(response.status_code, 303)
        self.assertTrue(response.headers['Location'].endswith('/bitoze/settings?debug=1'))
