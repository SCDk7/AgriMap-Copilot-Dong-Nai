const test = require('node:test');
const assert = require('node:assert/strict');
const stores = require('./ocop-stores.js');

const product = { id: 9001, name: 'Trà sen Nhơn Trạch', region: 'Đồng Nai' };
const approvedReference = {
  id: 9001,
  productName: 'Trà sen Nhơn Trạch',
  region: 'Đồng Nai',
  approved: true,
  approvalStatus: 'approved'
};

test('accepts an exact product-name and province match with approval', () => {
  assert.equal(stores.isStoreReferenceMatch(product, approvedReference), true);
});

test('rejects mismatched product names and provinces', () => {
  assert.equal(stores.isStoreReferenceMatch(product, { ...approvedReference, productName: 'Hạt điều Vinahe' }), false);
  assert.equal(stores.isStoreReferenceMatch(product, { ...approvedReference, region: 'Bình Dương' }), false);
});

test('rejects references without an approved status, unknown IDs, and flagship bypasses', () => {
  assert.equal(stores.isStoreReferenceMatch(product, { ...approvedReference, approved: false, approvalStatus: undefined }), false);
  assert.equal(stores.isStoreReferenceMatch({ ...product, id: 999999 }, approvedReference), false);
  for (const id of [524, 525, 526, 527]) assert.equal(stores.getApprovedStoreForProduct(id), null);
});

test('does not mutate reference product names or claim four valid mappings', () => {
  const before = stores.REFERENCE_STORE_MAP[524].productName;
  assert.equal(stores.getApprovedStoreForProduct(524), null);
  assert.equal(stores.REFERENCE_STORE_MAP[524].productName, before);
  assert.equal(stores.referenceRecordCount, 4);
  assert.equal(stores.matchedMappingCount, 0);
});

test('authoritative import contract separates internal and official product codes', () => {
  const contract = require('./data/ocop-authoritative-contract.js');
  for (const product of contract.PRODUCT_RECORDS) {
    assert.match(product.internalCatalogCode, /^[A-Z]{2}\d{5}$/);
    assert.equal(product.officialProductCode, null);
  }
});

test('authoritative import contract does not confuse producers with stores', () => {
  const contract = require('./data/ocop-authoritative-contract.js');
  assert.deepEqual(contract.STORE_RECORDS, []);
  assert.deepEqual(contract.PRODUCER_RECORDS.map(record => record.producerId), [
    'unverified-producer-524',
    'unverified-producer-525'
  ]);
  assert.equal(contract.getProductRecord(526).producerId, null);
  assert.equal(contract.getProductRecord(527).producerId, null);
});

test('OCOP certification does not automatically verify ProductStore', () => {
  const contract = require('./data/ocop-authoritative-contract.js');
  for (const product of contract.PRODUCT_RECORDS) {
    assert.equal(product.certificationStatus, 'UNVERIFIED');
    const relationship = contract.getProductStoreRelationship(product.productId);
    assert.equal(relationship.relationshipStatus, 'MISMATCH');
    assert.equal(relationship.storeId, null);
    assert.equal(contract.canVerifyProductStoreRelationship(relationship), false);
  }
  assert.equal(contract.canVerifyProductStoreRelationship({
    relationshipStatus: 'VERIFIED',
    storeId: 'store-1',
    evidenceSource: 'catalog text',
    relationshipEvidence: 'same province',
    verifiedAt: '2026-12-19T00:00:00.000Z'
  }), false);
});

test('import contract preserves current catalog products and filter behavior', () => {
  const contract = require('./data/ocop-authoritative-contract.js');
  const { PRODUCTS } = require('./data.js');
  assert.equal(PRODUCTS.filter(product => [524, 525, 526, 527].includes(product.id)).length, 4);
  assert.equal(contract.PRODUCT_STORE_RELATIONSHIPS.length, 4);
  assert.equal(contract.PRODUCT_STORE_RELATIONSHIPS.every(record => record.verifiedAt === null), true);
  assert.ok(PRODUCTS.filter(product => product.region === 'Đồng Nai').some(product => product.id === 524));
});
