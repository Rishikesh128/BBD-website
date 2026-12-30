/* BBD page loader: three horizontal dots */
(function () {
    var style = document.createElement('style');
    style.textContent =
        '.lg-loader{display:none!important}' +
        '.bbd-loader{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#202820;transition:opacity .4s,visibility .4s}' +
        '.bbd-loader.done{opacity:0;visibility:hidden;pointer-events:none}' +
        '.bbd-loader b{font:600 2rem Marcellus,Georgia,serif;letter-spacing:.35em;padding-left:.35em;color:#e0cfaa}' +
        '.bbd-dots{display:flex;gap:10px}' +
        '.bbd-dots i{width:12px;height:12px;border-radius:50%;background:#b49a6a;animation:bbdDot 1s infinite ease-in-out}' +
        '.bbd-dots i:nth-child(2){animation-delay:.15s}' +
        '.bbd-dots i:nth-child(3){animation-delay:.3s}' +
        '@keyframes bbdDot{0%,80%,100%{opacity:.3;transform:scale(.7)}40%{opacity:1;transform:scale(1.15)}}' +
        '@media(prefers-reduced-motion:reduce){.bbd-dots i{animation:none}}';

    var loader = document.createElement('div');
    loader.className = 'bbd-loader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-label', 'Loading');
    loader.innerHTML = '<b>BBD</b><div class="bbd-dots"><i></i><i></i><i></i></div>';

    (document.head || document.documentElement).appendChild(style);
    (document.body || document.documentElement).appendChild(loader);

    function hide() {
        setTimeout(function () {
            loader.classList.add('done');
            setTimeout(function () { loader.remove(); }, 500);
        }, 400);
    }
    if (document.readyState === 'complete') { hide(); }
    else { window.addEventListener('load', hide); }
    setTimeout(hide, 4000); /* never stay stuck on a slow file */
})();