(function exposeCatalogFilters(root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.OCOPCatalogFilters = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function createCatalogFilters() {
    'use strict';

    function filterProducts(products, filters = {}, registry, productSearch) {
        if (!Array.isArray(products)) return [];
        let matches = products.slice();

        if (filters.provinceId) {
            if (!registry || typeof registry.productBelongsToProvince !== 'function' ||
                registry.resolveProvince({ provinceId: filters.provinceId }).status !== 'MATCHED') return [];
            matches = matches.filter(product =>
                registry.productBelongsToProvince(product, { provinceId: filters.provinceId }));
        }

        if (filters.regionId) {
            const regionExists = registry?.regions?.some(region => region.regionId === filters.regionId);
            if (!regionExists || typeof registry.productBelongsToRegion !== 'function') return [];
            matches = matches.filter(product => registry.productBelongsToRegion(product, filters.regionId));
        }

        if (filters.category && filters.category !== 'all') {
            if (filters.category === '4star' || filters.category === '5star') {
                matches = matches.filter(product => product.stars === Number(filters.category[0]));
            } else {
                matches = matches.filter(product => product.category === filters.category);
            }
        }

        if (filters.stars !== undefined && filters.stars !== null && filters.stars !== 'all') {
            const stars = Number(filters.stars);
            if (![3, 4, 5].includes(stars)) return [];
            matches = matches.filter(product => product.stars === stars);
        }

        const minPrice = filters.minPrice === '' || filters.minPrice === null || filters.minPrice === undefined
            ? null
            : Number(filters.minPrice);
        const maxPrice = filters.maxPrice === '' || filters.maxPrice === null || filters.maxPrice === undefined
            ? null
            : Number(filters.maxPrice);
        if ((minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0)) ||
            (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0)) ||
            (minPrice !== null && maxPrice !== null && minPrice > maxPrice)) return [];
        if (minPrice !== null) {
            matches = matches.filter(product => Number.isFinite(product.price) && product.price >= minPrice);
        }
        if (maxPrice !== null) {
            matches = matches.filter(product => Number.isFinite(product.price) && product.price <= maxPrice);
        }

        const query = String(filters.query || '').trim();
        if (query && productSearch && typeof productSearch.search === 'function') {
            matches = productSearch.search(matches, query);
        }
        return matches;
    }

    return Object.freeze({ filterProducts });
}));
