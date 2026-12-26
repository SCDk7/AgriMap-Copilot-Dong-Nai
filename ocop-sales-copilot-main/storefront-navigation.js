(function () {
    'use strict';
    const header = document.querySelector('body > .storefront-header');
    if (!header) return;

    const updateNavHeight = () => {
        document.documentElement.style.setProperty(
            '--storefront-nav-height',
            Math.ceil(header.getBoundingClientRect().height) + 'px'
        );
    };

    const drawer = document.getElementById('mobile-storefront-nav');
    const toggleBtn = document.getElementById('mobile-menu-toggle-btn');
    const closeBtn = document.getElementById('mobile-menu-close-btn');
    const backdrop = document.getElementById('mobile-nav-backdrop');
    const supportBtn = document.getElementById('nav-support-btn');
    const supportMenu = document.getElementById('nav-support-menu');

    function setSupportOpen(open) {
        if (!supportBtn || !supportMenu) return;
        const shouldOpen = Boolean(open);
        supportMenu.hidden = !shouldOpen;
        supportMenu.classList.toggle('hidden', !shouldOpen);
        supportBtn.setAttribute('aria-expanded', String(shouldOpen));
    }

    function setDrawerOpen(open, restoreFocus) {
        if (!drawer || !toggleBtn) return;
        const shouldOpen = Boolean(open);
        drawer.hidden = !shouldOpen;
        drawer.classList.toggle('is-open', shouldOpen);
        if (backdrop) backdrop.hidden = !shouldOpen;
        toggleBtn.setAttribute('aria-expanded', String(shouldOpen));
        const icon = toggleBtn.querySelector('i');
        if (icon) icon.className = shouldOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
        document.body.classList.toggle('mobile-nav-open', shouldOpen);
        if (shouldOpen) {
            window.closeAllLanguageDropdowns?.();
            setSupportOpen(false);
            const firstItem = drawer.querySelector('a, button');
            if (firstItem) setTimeout(() => firstItem.focus({ preventScroll: true }), 40);
        } else if (restoreFocus) {
            toggleBtn.focus({ preventScroll: true });
        }
    }

    window.toggleMobileNavDrawer = function (force) {
        if (!drawer) return;
        const next = typeof force === 'boolean' ? force : drawer.hidden;
        setDrawerOpen(next, !next);
    };

    if (toggleBtn) {
        toggleBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.toggleMobileNavDrawer();
        });
    }
    if (closeBtn) {
        closeBtn.addEventListener('click', () => setDrawerOpen(false, true));
    }
    if (backdrop) {
        backdrop.addEventListener('click', () => setDrawerOpen(false, true));
    }

    // Close drawer automatically after selecting any navigation item inside it
    if (drawer) {
        drawer.addEventListener('click', (event) => {
            const item = event.target.closest('a, button');
            if (!item || item.id === 'mobile-menu-close-btn') return;
            setDrawerOpen(false, false);
        });
    }

    // Desktop Support dropdown
    if (supportBtn && supportMenu) {
        supportBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            setSupportOpen(supportMenu.hidden);
        });
        supportMenu.addEventListener('click', () => setSupportOpen(false));
    }

    // Close menus on outside click & Escape key
    document.addEventListener('click', (event) => {
        if (supportMenu && !supportMenu.hidden && !event.target.closest('.ocop-nav-dropdown')) {
            setSupportOpen(false);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        if (supportMenu && !supportMenu.hidden) {
            setSupportOpen(false);
            supportBtn?.focus({ preventScroll: true });
        }
        if (drawer && !drawer.hidden) {
            setDrawerOpen(false, true);
        }
    });

    // Close mobile drawer when resizing up to desktop
    const desktopMq = window.matchMedia('(min-width: 1024px)');
    const handleDesktopChange = () => {
        if (desktopMq.matches && drawer && !drawer.hidden) setDrawerOpen(false, false);
        updateNavHeight();
    };
    if (desktopMq.addEventListener) desktopMq.addEventListener('change', handleDesktopChange);
    else if (desktopMq.addListener) desktopMq.addListener(handleDesktopChange);

    // Active section highlight
    function setActiveNav(key) {
        document.querySelectorAll('[data-nav-key]').forEach((el) => {
            const active = el.dataset.navKey === key;
            el.classList.toggle('is-active', active);
            if (active) el.setAttribute('aria-current', 'page');
            else el.removeAttribute('aria-current');
        });
    }
    window.setActiveNavItem = setActiveNav;

    const observedSections = [
        ['shop-hero', 'home'],
        ['categories-showcase', 'products'],
        ['featured-ocop-section', 'products'],
        ['products-section', 'products'],
        ['explore-province-section', 'map'],
        ['stores-showcase-section', 'stores']
    ];

    if (typeof IntersectionObserver === 'function') {
        const io = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
                if (!visible) return;
                const match = observedSections.find(([id]) => id === visible.target.id);
                if (match) setActiveNav(match[1]);
            },
            { rootMargin: '-20% 0px -60% 0px', threshold: [0.1, 0.35] }
        );
        observedSections.forEach(([id]) => {
            const el = document.getElementById(id);
            if (el) io.observe(el);
        });
    }

    // Intercept intro overlay & scroll-to-top anchor
    header.addEventListener(
        'click',
        (event) => {
            const target = event.target.closest('button, a');
            if (!target) return;
            if (target.closest('.lang-dropdown-container') || target.closest('.ocop-nav-dropdown')) return;
            const intro = document.getElementById('ocop-intro-overlay');
            if (intro && !intro.hidden && !intro.classList.contains('hidden')) {
                event.preventDefault();
                event.stopImmediatePropagation();
                window.enterOcopMarket?.('all', () => target.click());
                return;
            }
            if (target.matches('a[href="#"]')) {
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setActiveNav('home');
            }
        },
        true
    );

    if (typeof ResizeObserver === 'function') new ResizeObserver(updateNavHeight).observe(header);
    window.addEventListener('resize', updateNavHeight, { passive: true });
    updateNavHeight();
})();
