'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nationwide = require('./nationwide-config');
const { PRODUCTS } = require('./data');

test('province registry preserves the legacy 63 provinces and six regions', () => {
  assert.equal(Nationwide.provinces.length, 63);
  assert.equal(new Set(Nationwide.provinces.map(province => province.provinceId)).size, 63);
  assert.equal(Nationwide.regions.length, 6);
  assert.equal(Nationwide.regions.reduce((total, region) => total + region.provinceIds.length, 0), 63);
  assert.deepEqual(Nationwide.aliasConflicts, []);

  const dongNai = Nationwide.resolveProvince('Đồng Nai');
  assert.equal(dongNai.status, 'MATCHED');
  assert.equal(dongNai.province.regionId, 'southeast');
  assert.equal(dongNai.province.geoJsonFeatureId, dongNai.province.provinceId);
  assert.equal(dongNai.province.verificationStatus, 'geojson_source');
  assert(Number.isFinite(dongNai.province.centerCoordinates.latitude));
  assert(Number.isFinite(dongNai.province.centerCoordinates.longitude));
});

test('province resolution normalizes Vietnamese names and only uses explicit aliases', () => {
  const variants = [
    'Bà Rịa–Vũng Tàu',
    'Bà Rịa - Vũng Tàu',
    'ba ria vung tau',
    'BÀ RỊA—VŨNG TÀU'
  ].map(name => Nationwide.resolveProvince(name));
  assert(variants.every(result => result.status === 'MATCHED'));
  assert.equal(new Set(variants.map(result => result.provinceId)).size, 1);

  const hoChiMinh = [
    'Hồ Chí Minh',
    'Thành phố Hồ Chí Minh',
    'TP. Hồ Chí Minh',
    'TP Hồ Chí Minh',
    'TP.HCM',
    'TPHCM'
  ].map(name => Nationwide.resolveProvince(name));
  assert(hoChiMinh.every(result => result.status === 'MATCHED'));
  assert.equal(new Set(hoChiMinh.map(result => result.provinceId)).size, 1);
  assert.equal(Nationwide.resolveProvince('Tỉnh Đồng Nai').provinceId, Nationwide.resolveProvince('Đồng Nai').provinceId);
  assert.equal(Nationwide.resolveProvince('Đồng Nai, Bình Dương').status, 'UNKNOWN');
  assert.equal(Nationwide.resolveProvince('một tỉnh gần Đồng Nai').status, 'UNKNOWN');
  assert.equal(Nationwide.resolveProvince('Địa danh không có trong registry').status, 'UNKNOWN');
});

test('province aliases with collisions return AMBIGUOUS instead of selecting a province', () => {
  const geoJsonPath = path.join(__dirname, 'data', 'vietnam-provinces.geojson');
  const geoJson = JSON.parse(fs.readFileSync(geoJsonPath, 'utf8'));
  const duplicatedName = geoJson.features.find(feature => feature.properties.id !== 'VN-SG');
  duplicatedName.properties.name = 'Hồ Chí Minh';
  const registry = Nationwide.createRegistry(geoJson);

  assert.equal(registry.aliasConflicts.some(conflict => conflict.alias === 'ho chi minh'), true);
  const result = registry.resolveProvince('Hồ Chí Minh');
  assert.equal(result.status, 'AMBIGUOUS');
  assert.equal(result.provinceId, null);
  assert.equal(result.candidates.length, 2);
});

test('region queries resolve to their complete documented province scopes', () => {
  const north = Nationwide.resolveRegionQuery('Miền Bắc');
  const central = Nationwide.resolveRegionQuery('Miền Trung');
  const south = Nationwide.resolveRegionQuery('Miền Nam');
  const southeast = Nationwide.resolveRegionQuery('Đông Nam Bộ');
  const mekong = Nationwide.resolveRegionQuery('Tây Nam Bộ');
  const nationwide = Nationwide.resolveRegionQuery('Toàn quốc');

  assert.deepEqual(north.regionIds, ['northern_midlands', 'red_river_delta']);
  assert.equal(north.provinceIds.length, 25);
  assert.deepEqual(central.regionIds, ['north_central_central_coast']);
  assert.equal(central.provinceIds.length, 14);
  assert.deepEqual(south.regionIds, ['southeast', 'mekong_delta']);
  assert.equal(south.provinceIds.length, 19);
  assert.deepEqual(southeast.regionIds, ['southeast']);
  assert.equal(southeast.provinceIds.length, 6);
  assert.deepEqual(mekong.regionIds, ['mekong_delta']);
  assert.equal(mekong.provinceIds.length, 13);
  assert.deepEqual(nationwide.regionIds, Nationwide.regions.map(region => region.regionId));
  assert.equal(nationwide.provinceIds.length, 63);

  assert.deepEqual(new Set(Nationwide.getMacroProvinceIds('nam')), new Set(south.provinceIds));
  assert.equal(Nationwide.findRegionMentions('Tìm đặc sản miền Nam').regionIds.length, 2);
});

test('catalog province IDs are resolved only from explicit province fields', () => {
  const dongNaiProduct = PRODUCTS.find(product => product.region === 'Đồng Nai');
  const dongNaiId = Nationwide.resolveProvince('Đồng Nai').provinceId;
  assert.equal(Nationwide.resolveProductProvince(dongNaiProduct).status, 'MATCHED');
  assert.equal(Nationwide.productBelongsToProvince(dongNaiProduct, 'Dong Nai'), true);
  assert.equal(Nationwide.productBelongsToRegion(dongNaiProduct, 'southeast'), true);
  assert.equal(Nationwide.productBelongsToRegion(dongNaiProduct, 'mekong_delta'), false);

  const unresolved = { name: 'Đặc sản Đồng Nai', description: 'Sản phẩm nổi tiếng tại Đồng Nai' };
  assert.equal(Nationwide.resolveProductProvince(unresolved).status, 'UNKNOWN');
  assert.equal(Nationwide.resolveProductProvince({ region: 'Đồng Nai', provinceName: 'Bình Dương' }).status, 'UNKNOWN');
  assert.equal(Nationwide.resolveProductProvince({ provinceId: 'VN-UNKNOWN', region: 'Đồng Nai' }).status, 'UNKNOWN');
  assert.equal(Nationwide.resolveProductProvince({ provinceId: dongNaiId, region: 'Bình Dương' }).status, 'UNKNOWN');
});
