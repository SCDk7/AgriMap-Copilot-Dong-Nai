'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { PRODUCTS } = require('./data');
const nationwide = require('./nationwide-config');
const productSearch = require('./product-search');
const { filterProducts } = require('./catalog-filters');

test('nationwide filters preserve the complete catalog and apply province, region, category, stars, price and query together', () => {
    assert.equal(filterProducts(PRODUCTS).length, 252);

    const hanoi = nationwide.resolveProvince('Hà Nội');
    const matches = filterProducts(PRODUCTS, {
        provinceId: hanoi.provinceId,
        regionId: 'red_river_delta',
        category: 'tea',
        stars: 5,
        minPrice: 1800000,
        maxPrice: 2100000,
        query: 'TD00336'
    }, nationwide, productSearch);

    assert.deepEqual(matches.map(product => product.id), [336]);
});

test('province and region filters intersect without silently clearing either selection', () => {
    const hanoi = nationwide.resolveProvince('Hà Nội');
    const inconsistent = filterProducts(PRODUCTS, {
        provinceId: hanoi.provinceId,
        regionId: 'mekong_delta'
    }, nationwide);
    assert.deepEqual(inconsistent, []);

    const invalidProvince = filterProducts(PRODUCTS, { provinceId: 'unknown-id' }, nationwide);
    assert.deepEqual(invalidProvince, []);
});

test('price bounds and unavailable star grades fail closed', () => {
    assert.deepEqual(filterProducts(PRODUCTS, { minPrice: 200000, maxPrice: 100000 }, nationwide), []);
    assert.deepEqual(filterProducts(PRODUCTS, { stars: 3 }, nationwide), []);
    assert.deepEqual(filterProducts(PRODUCTS, { minPrice: 'not-a-price' }, nationwide), []);
});
