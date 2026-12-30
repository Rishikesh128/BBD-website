#!/usr/bin/env python3
"""
build_preview.py  -  preview your Odoo website templates WITHOUT installing Odoo.
Put this file in your project folder and run:   py build_preview.py
It writes plain HTML files into  <module>/preview/ . Open them with VS Code "Live Server".
Only the Python standard library is used.
"""
import re
import sys
import html as htmllib
from urllib.parse import quote
import xml.etree.ElementTree as ET
from pathlib import Path

HERE = Path(__file__).resolve().parent
# find the Odoo module (folder that contains __manifest__.py), wherever this script is placed
_manifests = sorted(HERE.rglob("__manifest__.py"), key=lambda p: len(p.parts))
_manifests = [m for m in _manifests if "venv" not in m.parts and "site-packages" not in m.parts]
if not _manifests:
    sys.exit("Could not find __manifest__.py. Put build_preview.py inside your project folder.")
ROOT = _manifests[0].parent          # the module folder
OUT = ROOT / "preview"
MODULE_NAME = ROOT.name

# template id -> (output file, url path used for the "active" menu link)
PAGE_MAP = {
    "bbd_home": ("index.html", "/"),
    "tch_bbd_about": ("about_us.html", "/about_us"),
    "tch_bbd_contact": ("contact_us.html", "/contact_us"),
    "bbd_health_diet_plan": ("diet-plan.html", "/diet-plan"),
}
# odoo url -> preview file (so menu links work between preview pages)
ROUTES = {
    "/": "index.html",
    "/diet-plan": "diet-plan.html",
    "/about_us": "about_us.html",
    "/contact_us": "contact_us.html",
}

VOID = {"img", "input", "br", "hr", "meta", "link", "source", "area", "base", "col", "embed", "track", "wbr"}
RAW_TEXT = {"script", "style"}


# ---------------- Fake Odoo objects ----------------
class Obj:
    def __init__(self, **kw):
        self.__dict__.update(kw)

    def __getattr__(self, name):
        return ""


def placeholder_img(*_a, **_k):
    svg = ("<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512'>"
           "<rect width='100%' height='100%' fill='#d9d4c2'/>"
           "<text x='50%' y='50%' font-size='34' text-anchor='middle' fill='#6b6650' "
           "font-family='sans-serif'>Product image</text></svg>")
    return "data:image/svg+xml;utf8," + quote(svg)


def make_products(n=4):
    names = ["Crunchy Peanut Butter", "Natural Wild Honey", "Whey Water", "Multi Grain Aata",
             "Organic Tofu", "Chyawanprash"]
    return [Obj(id=i + 1, name=names[i % len(names)], list_price=299 + 50 * i,
                description_sale="Sample description shown only in the local preview.",
                website_ribbon_id=Obj(name="Best Seller"), image_512=None)
            for i in range(n)]


class FakeModel:
    def sudo(self, *a, **k): return self
    def search(self, *a, **k): return make_products()
    def browse(self, *a, **k): return make_products()
    def __iter__(self): return iter([])


class FakeEnv:
    def __getitem__(self, name): return FakeModel()


class FakeUser:
    def _is_public(self): return True        # change to False to see the "logged in" menu


def make_request(path):
    return Obj(
        httprequest=Obj(path=path),
        params={},
        session={},
        cart=Obj(cart_quantity=0),
        env=FakeEnv(),
    )


def base_context(path):
    return {
        "request": make_request(path),
        "user_id": FakeUser(),
        "slug": lambda rec: "product-%s" % getattr(rec, "id", 0),
        "image_data_uri": placeholder_img,
        "website": Obj(name="BBD Preview"),
    }


SAFE_BUILTINS = {k: __builtins__[k] if isinstance(__builtins__, dict) else getattr(__builtins__, k)
                 for k in ("len", "str", "int", "float", "min", "max", "enumerate", "range", "sorted",
                           "list", "dict", "tuple", "set", "bool", "abs", "round", "any", "all", "zip",
                           "isinstance")}


def ev(expr, ctx):
    try:
        return eval(expr, {"__builtins__": SAFE_BUILTINS}, ctx)
    except Exception as e:
        print("   ! could not evaluate  %r  (%s)" % (expr, e))
        return ""


# ---------------- Tiny QWeb renderer ----------------
def esc_text(s):
    return htmllib.escape(s, quote=False)


def esc_attr(s):
    return htmllib.escape(str(s), quote=True)


def attf(template, ctx):
    def sub(m):
        v = ev(m.group(1) or m.group(2), ctx)
        return "" if (v is None or v is False) else str(v)
    return re.sub(r"#\{(.*?)\}|\{\{(.*?)\}\}", sub, template)


def search_box():
    return ('<form action="#" class="d-flex" onsubmit="return false">'
            '<input type="search" class="form-control" placeholder="Search products..."/></form>')


def render_children(el, ctx):
    out = []
    if el.text and el.tag not in RAW_TEXT:
        out.append(esc_text(el.text))
    chain = [None]
    for child in el:
        out.append(render_node(child, ctx, chain))
        if child.tail:
            out.append(esc_text(child.tail))
    return "".join(out)


def render_node(el, ctx, chain):
    a = el.attrib
    if "t-if" in a:
        ok = bool(ev(a["t-if"], ctx))
        chain[0] = ok
        if not ok:
            return ""
    elif "t-elif" in a:
        if chain[0]:
            return ""
        ok = bool(ev(a["t-elif"], ctx))
        chain[0] = ok
        if not ok:
            return ""
    elif "t-else" in a:
        if chain[0]:
            return ""
        chain[0] = True
    else:
        chain[0] = None

    if "t-foreach" in a:
        items = ev(a["t-foreach"], ctx) or []
        name = a.get("t-as", "item")
        items = list(items)
        out = []
        for i, item in enumerate(items):
            sub = dict(ctx)
            sub[name] = item
            sub[name + "_index"] = i
            sub[name + "_first"] = i == 0
            sub[name + "_last"] = i == len(items) - 1
            sub[name + "_size"] = len(items)
            out.append(render_core(el, sub))
        return "".join(out)
    return render_core(el, ctx)


def render_core(el, ctx):
    a = el.attrib

    if "t-set" in a:
        if "t-value" in a:
            ctx[a["t-set"]] = ev(a["t-value"], ctx)
        else:
            ctx[a["t-set"]] = render_children(el, ctx)
        return ""

    if "t-call" in a:
        target = a["t-call"]
        if target == "website.layout":
            return render_children(el, ctx)
        if "search_box" in target:
            return search_box()
        return "<!-- t-call %s not available in preview -->" % target

    tag = el.tag
    is_t = tag == "t"

    value_html = None
    for key in ("t-esc", "t-out"):
        if key in a:
            v = ev(a[key], ctx)
            value_html = "" if (v is None or v is False) else esc_text(str(v))
            break

    if is_t:
        return value_html if value_html is not None else render_children(el, ctx)

    attrs = []
    for k, v in a.items():
        if k.startswith("t-attf-"):
            name, val = k[7:], attf(v, ctx)
        elif k.startswith("t-att-"):
            name, val = k[6:], ev(v, ctx)
            if val is None or val is False:
                continue
        elif k.startswith("t-"):
            continue
        else:
            name, val = k, v
        attrs.append([name, val])
    merged, idx = [], {}
    for name, val in attrs:
        if name == "class" and "class" in idx:
            merged[idx["class"]][1] = (str(merged[idx["class"]][1]) + " " + str(val)).strip()
        else:
            idx[name] = len(merged)
            merged.append([name, val])
    attr_str = "".join(' %s="%s"' % (n, esc_attr(v)) for n, v in merged)

    if tag in VOID:
        return "<%s%s>" % (tag, attr_str)
    if tag in RAW_TEXT:
        return "<%s%s>%s</%s>" % (tag, attr_str, el.text or "", tag)
    inner = value_html if value_html is not None else render_children(el, ctx)
    return "<%s%s>%s</%s>" % (tag, attr_str, inner, tag)


# ---------------- Page assembly ----------------
HEAD_TOOLS = """
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
<script>
/* --- PREVIEW ONLY: fake Odoo backend so forms don't break --- */
(function () {
  var realFetch = window.fetch.bind(window);
  window.fetch = function (url, opts) {
    var u = String(url);
    if (u.indexOf('/contact_me') !== -1) {
      return Promise.resolve(new Response(JSON.stringify({
        jsonrpc: '2.0', id: null,
        result: { status: 'success', message: 'PREVIEW: message received (nothing was sent).' }
      }), { headers: { 'Content-Type': 'application/json' } }));
    }
    return realFetch(url, opts);
  };
})();
</script>
"""


def fix_links(page):
    # /any_module_name/static/...  ->  ../static/...
    page = re.sub(r'(["\'(])/[A-Za-z0-9_\-]+/static/', r'\1../static/', page)

    def repl(m):
        path, rest = m.group(1), m.group(2) or ""
        if path in ROUTES:
            return 'href="%s%s"' % (ROUTES[path], rest)
        return m.group(0)

    return re.sub(r'href="(/[^"?#]*)(\?[^"]*)?"', repl, page)


def load_templates():
    templates = {}
    for f in sorted(ROOT.rglob("*.xml")):
        if OUT in f.parents:
            continue
        try:
            tree = ET.parse(f)
        except ET.ParseError as e:
            print("skip %s (XML error: %s)" % (f.relative_to(ROOT), e))
            continue
        for t in tree.getroot().iter("template"):
            if t.get("id"):
                templates[t.get("id")] = (t, f)
    return templates


def inherited_part(t, word):
    for xp in t.iter("xpath"):
        if word in (xp.get("expr") or ""):
            return xp
    return None


def main():
    templates = load_templates()
    if not templates:
        sys.exit("No <template> found. Put this script inside your project folder.")

    header_xp = footer_xp = None
    pages = []
    for tid, (t, f) in templates.items():
        inh = t.get("inherit_id")
        if inh == "website.layout":
            if header_xp is None:
                header_xp = inherited_part(t, "header")
            if footer_xp is None:
                footer_xp = inherited_part(t, "footer")
            continue
        layout_el = next((e for e in t.iter() if e.get("t-call") == "website.layout"), None)
        if layout_el is None:
            continue
        if inh == "website.homepage":
            fname, path = PAGE_MAP.get(tid, ("index.html", "/"))
        else:
            fname, path = PAGE_MAP.get(tid, (tid + ".html", "/" + tid))
        pages.append((tid, fname, path, layout_el))

    OUT.mkdir(exist_ok=True)
    print("Module: %s" % MODULE_NAME)
    print("Header template: %s | Footer template: %s" % (header_xp is not None, footer_xp is not None))

    for tid, fname, path, layout_el in pages:
        print("-> %-22s  %s" % (fname, tid))
        ctx = base_context(path)
        header = render_children(header_xp, dict(ctx)) if header_xp is not None else ""
        footer = render_children(footer_xp, dict(ctx)) if footer_xp is not None else ""
        body = render_children(layout_el, ctx)
        title = ctx.get("pageName") or tid
        page = (
            '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            "<title>%s | Preview</title>\n%s</head>\n<body>\n"
            '<div id="wrapwrap">\n%s\n<main><div id="wrap" class="oe_structure">\n%s\n</div></main>\n%s\n</div>\n'
            "</body>\n</html>\n" % (esc_text(str(title)), HEAD_TOOLS, header, body, footer)
        )
        (OUT / fname).write_text(fix_links(page), encoding="utf-8")

    print("\nDone. Open the files in  %s  with Live Server (start with index.html)." % OUT)


if __name__ == "__main__":
    main()