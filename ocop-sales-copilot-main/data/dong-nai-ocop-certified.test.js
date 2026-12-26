'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const certifiedOcop = require('./dong-nai-ocop-certified');

test('official Dong Nai OCOP registry contains only the 25 three-star records', () => {
    assert.equal(certifiedOcop.records.length, 25);
    assert.ok(certifiedOcop.records.every(record => record.stars === 3));
    assert.ok(certifiedOcop.records.every(record => record.province === 'Đồng Nai'));
    assert.ok(certifiedOcop.records.every(record => record.coordinates === null));
    assert.equal(certifiedOcop.source.decisionNumber, '125/QĐ-UBND');
    assert.match(certifiedOcop.source.url, /^https:\/\/dongnai\.gov\.vn\//);
});

test('official registry search matches Vietnamese names without diacritics', () => {
    const matches = certifiedOcop.filterRecords('banh sua long thanh');
    assert.equal(matches.length, 5);
    assert.ok(matches.every(record => record.stars === 3));
    assert.equal(certifiedOcop.filterRecords('Đồng Nai').length, 25);
});

test('public registry output includes the official star rating and score', () => {
    const html = certifiedOcop.renderPublicList('Rau Nhíp');
    assert.match(html, /product-card/);
    assert.match(html, /certified-ocop-card-image/);
    assert.match(html, /Rau Nhíp/);
    assert.match(html, /3★ SAO OCOP/);
    assert.match(html, /62 điểm/);
    assert.doesNotMatch(html, /Giá:|Mua ngay|Thêm vào giỏ/);
});

test('verifyProduct returns VERIFIED only when name, province, producer and stars match official record', () => {
    const verified = certifiedOcop.verifyProduct({
        name: 'Trà Phú Hội',
        region: 'Đồng Nai',
        producer: 'Hộ kinh doanh Phúc Bảo',
        stars: 3
    });
    assert.equal(verified.status, 'VERIFIED');
    assert.equal(verified.decisionNumber, '125/QĐ-UBND');
    assert.equal(verified.issuingAuthority, 'UBND tỉnh Đồng Nai');
    assert.equal(verified.decisionDate, '14/01/2026');
    assert.match(verified.sourceUrl, /^https:\/\/dongnai\.gov\.vn\//);
    assert.equal(verified.record.sourceItemNumber, 5);
});

test('verifyProduct returns INSUFFICIENT_DATA when producer is missing or stars mismatch an official name', () => {
    const missingProducer = certifiedOcop.verifyProduct({
        name: 'Trà Phú Hội',
        region: 'Đồng Nai',
        stars: 3
    });
    assert.equal(missingProducer.status, 'INSUFFICIENT_DATA');
    assert.equal(missingProducer.record, null);

    const wrongStars = certifiedOcop.verifyProduct({
        name: 'Trà Phú Hội',
        region: 'Đồng Nai',
        producer: 'Hộ kinh doanh Phúc Bảo',
        stars: 4
    });
    assert.equal(wrongStars.status, 'INSUFFICIENT_DATA');
    assert.equal(wrongStars.record, null);
});

test('verifyProduct returns NOT_FOUND without a fake source URL for other provinces or unlisted products', () => {
    const otherProvince = certifiedOcop.verifyProduct({
        name: 'Trà xanh cổ thụ Phìn Hồ hộp 100g',
        region: 'Hà Giang',
        stars: 5
    });
    assert.equal(otherProvince.status, 'NOT_FOUND');
    assert.equal(otherProvince.sourceUrl, null);

    const unlistedDongNai = certifiedOcop.verifyProduct({
        name: 'Bưởi đường lá cam Tân Triều',
        region: 'Đồng Nai',
        stars: 4
    });
    assert.equal(unlistedDongNai.status, 'NOT_FOUND');
    assert.equal(unlistedDongNai.sourceUrl, null);
});
