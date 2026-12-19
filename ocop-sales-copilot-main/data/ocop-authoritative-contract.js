'use strict';

// Normalized import boundary for an authoritative OCOP product/producer/store feed.
// The current catalog and legacy store directory are not such a feed, so unresolved
// fields remain null and relationships remain fail-closed.
const { PRODUCTS } = require('../data.js');
const legacyStores = require('../ocop-stores.js');

const TARGET_IDS = [524, 525, 526, 527];
const byId = id => PRODUCTS.find(product => product.id === id) || null;
const catalogEvidence = product => `data.js catalogImport=${product.catalogImport}, sourceRow=${product.sourceRow}`;

const PRODUCT_RECORDS = TARGET_IDS.map(productId => {
  const product = byId(productId);
  if (!product) throw new Error(`Missing catalog product ${productId}`);
  const producerName = productId === 524 ? 'Nga Biên' : productId === 525 ? 'Trọng Đức' : null;
  return Object.freeze({
    productId,
    internalCatalogCode: product.productCode,
    officialProductCode: null,
    productName: product.name,
    producerId: producerName ? `unverified-producer-${productId}` : null,
    producerName,
    productProvince: product.region,
    certificationStatus: 'UNVERIFIED',
    certificationDecision: null,
    certificationDecisionDate: null,
    evidenceSource: catalogEvidence(product),
    verifiedAt: null
  });
});

const PRODUCER_RECORDS = PRODUCT_RECORDS.filter(record => record.producerId).map(record => Object.freeze({
  producerId: record.producerId,
  producerName: record.producerName,
  producerProvince: record.productProvince,
  verificationStatus: 'UNVERIFIED',
  evidenceSource: `${record.evidenceSource}; producer label is not an independent official producer registry record`,
  verifiedAt: null
}));

// No independent store identity is available. Do not turn a legacy primaryStore
// name/address into a new storeId or verified Store record.
const STORE_RECORDS = Object.freeze([]);
const LEGACY_REFERENCE_RECORDS = Object.freeze(TARGET_IDS.map(productId => ({
  productId,
  reference: legacyStores.REFERENCE_STORE_MAP[String(productId)] || null
})));

const PRODUCT_STORE_RELATIONSHIPS = Object.freeze(TARGET_IDS.map(productId => {
  const product = byId(productId);
  const reference = legacyStores.REFERENCE_STORE_MAP[String(productId)];
  return Object.freeze({
    productId,
    storeId: null,
    relationshipStatus: 'MISMATCH',
    relationshipEvidence: reference
      ? `Legacy reference productName "${reference.productName}" does not match catalog productName "${product.name}"; approved status does not prove identity.`
      : 'No legacy store reference exists for this product.',
    evidenceSource: reference ? `ocop-stores.js reference key ${productId}` : 'No source record',
    verifiedAt: null
  });
}));

function getProductRecord(productId) {
  return PRODUCT_RECORDS.find(record => String(record.productId) === String(productId)) || null;
}

function getProductStoreRelationship(productId) {
  return PRODUCT_STORE_RELATIONSHIPS.find(record => String(record.productId) === String(productId)) || null;
}

function canVerifyProductStoreRelationship(relationship) {
  return Boolean(relationship && relationship.relationshipStatus === 'VERIFIED' &&
    relationship.storeId && relationship.evidenceSource && relationship.relationshipEvidence && relationship.verifiedAt &&
    relationship.independentEvidence === true);
}

module.exports = Object.freeze({
  PRODUCT_RECORDS: Object.freeze(PRODUCT_RECORDS),
  PRODUCER_RECORDS: Object.freeze(PRODUCER_RECORDS),
  STORE_RECORDS,
  LEGACY_REFERENCE_RECORDS,
  PRODUCT_STORE_RELATIONSHIPS,
  getProductRecord,
  getProductStoreRelationship,
  canVerifyProductStoreRelationship
});
