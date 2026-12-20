'use strict';

(function exposeNationwideRegistry(root, createRegistry) {
  const api = {
    createRegistry,
    normalizeName: createRegistry.normalizeName,
    resolveRegionQuery: createRegistry.resolveRegionQuery,
    findRegionMentions: createRegistry.findRegionMentions,
    getMacroProvinceIds: createRegistry.getMacroProvinceIds,
    async loadRegistry(url = './data/vietnam-provinces.geojson', fetchImplementation = root.fetch?.bind(root)) {
      if (typeof fetchImplementation !== 'function') throw new Error('Fetch is unavailable; province registry cannot be loaded.');
      const response = await fetchImplementation(url);
      if (!response.ok) throw new Error(`Province registry request failed with status ${response.status}.`);
      return createRegistry(await response.json());
    },
    regions: createRegistry.regions
  };

  if (typeof module === 'object' && module.exports) {
    const fs = require('node:fs');
    const path = require('node:path');
    const geoJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'vietnam-provinces.geojson'), 'utf8'));
    const registry = createRegistry(geoJson);
    if (registry.aliasConflicts.length) {
      throw new Error('Province registry contains conflicting aliases.');
    }
    module.exports = Object.freeze(Object.assign({}, registry, api));
  } else {
    root.OCOPNationwide = Object.freeze(api);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, (function createRegistryFactory() {
  const REGION_DEFINITIONS = Object.freeze([
    {
      regionId: 'northern_midlands',
      canonicalName: 'Trung du và miền núi phía Bắc',
      aliases: ['Trung du miền núi phía Bắc', 'Northern Midlands and Mountains'],
      provinceIds: ['VN-01', 'VN-02', 'VN-03', 'VN-04', 'VN-05', 'VN-06', 'VN-07', 'VN-09', 'VN-14', 'VN-53', 'VN-54', 'VN-68', 'VN-69', 'VN-71']
    },
    {
      regionId: 'red_river_delta',
      canonicalName: 'Đồng bằng sông Hồng',
      aliases: ['Đồng bằng Bắc Bộ', 'Red River Delta'],
      provinceIds: ['VN-13', 'VN-18', 'VN-20', 'VN-56', 'VN-61', 'VN-63', 'VN-66', 'VN-67', 'VN-70', 'VN-HN', 'VN-HP']
    },
    {
      regionId: 'north_central_central_coast',
      canonicalName: 'Bắc Trung Bộ và Duyên hải miền Trung',
      aliases: ['Bắc Trung Bộ', 'Duyên hải miền Trung', 'North Central and Central Coast'],
      provinceIds: ['VN-21', 'VN-22', 'VN-23', 'VN-24', 'VN-25', 'VN-26', 'VN-27', 'VN-29', 'VN-31', 'VN-32', 'VN-34', 'VN-36', 'VN-40', 'VN-DN']
    },
    {
      regionId: 'central_highlands',
      canonicalName: 'Tây Nguyên',
      aliases: ['Central Highlands'],
      provinceIds: ['VN-28', 'VN-30', 'VN-33', 'VN-35', 'VN-72']
    },
    {
      regionId: 'southeast',
      canonicalName: 'Đông Nam Bộ',
      aliases: ['Southeast'],
      provinceIds: ['VN-37', 'VN-39', 'VN-43', 'VN-57', 'VN-58', 'VN-SG']
    },
    {
      regionId: 'mekong_delta',
      canonicalName: 'Đồng bằng sông Cửu Long',
      aliases: ['Tây Nam Bộ', 'Miền Tây', 'Mekong Delta'],
      provinceIds: ['VN-41', 'VN-44', 'VN-45', 'VN-46', 'VN-47', 'VN-49', 'VN-50', 'VN-51', 'VN-52', 'VN-55', 'VN-59', 'VN-73', 'VN-CT']
    }
  ].map(region => Object.freeze({
    ...region,
    aliases: Object.freeze([...region.aliases]),
    provinceIds: Object.freeze([...region.provinceIds])
  })));

  const ALL_REGION_IDS = Object.freeze(REGION_DEFINITIONS.map(region => region.regionId));
  const PROVINCE_ALIASES_BY_ID = Object.freeze({
    'VN-43': ['Bà Rịa - Vũng Tàu'],
    'VN-SG': ['Thành phố Hồ Chí Minh', 'TP. Hồ Chí Minh', 'TP Hồ Chí Minh', 'TP.HCM', 'TP HCM', 'TPHCM', 'HCMC']
  });
  const CITY_IDS = new Set(['VN-HN', 'VN-HP', 'VN-DN', 'VN-CT', 'VN-SG']);
  const REGION_SCOPES = Object.freeze([
    { scopeId: 'northern_vietnam', canonicalName: 'Miền Bắc', aliases: ['Miền Bắc', 'Northern Vietnam'], regionIds: [ALL_REGION_IDS[0], ALL_REGION_IDS[1]] },
    { scopeId: 'central_vietnam', canonicalName: 'Miền Trung', aliases: ['Miền Trung', 'Central Vietnam'], regionIds: [ALL_REGION_IDS[2]] },
    { scopeId: 'central_and_highlands', canonicalName: 'Miền Trung và Tây Nguyên', aliases: ['Miền Trung và Tây Nguyên', 'Trung Bộ và Tây Nguyên'], regionIds: [ALL_REGION_IDS[2], ALL_REGION_IDS[3]] },
    { scopeId: 'southern_vietnam', canonicalName: 'Miền Nam', aliases: ['Miền Nam', 'Southern Vietnam'], regionIds: [ALL_REGION_IDS[4], ALL_REGION_IDS[5]] },
    { scopeId: 'northwest', canonicalName: 'Tây Bắc', aliases: ['Tây Bắc', 'Northwest Vietnam'], provinceIds: ['VN-01', 'VN-02', 'VN-03', 'VN-05', 'VN-06', 'VN-14', 'VN-71'] },
    { scopeId: 'nationwide', canonicalName: 'Toàn quốc', aliases: ['Toàn quốc', 'Cả nước', 'Toàn Việt Nam', '63 tỉnh thành', 'Nationwide'], regionIds: [...ALL_REGION_IDS] }
  ].map(scope => Object.freeze({
    ...scope,
    aliases: Object.freeze([...scope.aliases]),
    regionIds: Object.freeze([...(scope.regionIds || [])]),
    provinceIds: Object.freeze([...(scope.provinceIds || [])])
  })));

  function normalizeName(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function uniqueByNormalizedValue(values) {
    const unique = new Map();
    for (const value of values) {
      const key = normalizeName(value);
      if (key && !unique.has(key)) unique.set(key, String(value).trim());
    }
    return [...unique.values()];
  }

  function buildScopeIndex() {
    const index = new Map();
    const add = (alias, scope) => {
      const key = normalizeName(alias);
      if (!key) return;
      const scopes = index.get(key) || [];
      const signature = `${scope.scopeId}:${scope.regionIds.join(',')}:${scope.provinceIds.join(',')}`;
      if (!scopes.some(item => item.signature === signature)) scopes.push({ ...scope, signature });
      index.set(key, scopes);
    };

    for (const region of REGION_DEFINITIONS) {
      add(region.canonicalName, {
        scopeId: region.regionId,
        canonicalName: region.canonicalName,
        regionIds: [region.regionId],
        provinceIds: [...region.provinceIds]
      });
      for (const alias of region.aliases) {
        add(alias, {
          scopeId: region.regionId,
          canonicalName: region.canonicalName,
          regionIds: [region.regionId],
          provinceIds: [...region.provinceIds]
        });
      }
    }
    for (const scope of REGION_SCOPES) {
      const provinceIds = scope.provinceIds.length
        ? [...scope.provinceIds]
        : REGION_DEFINITIONS.filter(region => scope.regionIds.includes(region.regionId)).flatMap(region => region.provinceIds);
      const entry = { ...scope, provinceIds: uniqueByNormalizedValue(provinceIds) };
      for (const alias of scope.aliases) add(alias, entry);
    }
    return index;
  }

  const SCOPE_INDEX = buildScopeIndex();

  function resolveIndexedPhrase(index, input) {
    const key = normalizeName(input);
    if (!key) return { status: 'UNKNOWN', candidates: [] };
    const matches = index.get(key) || [];
    if (!matches.length) return { status: 'UNKNOWN', candidates: [] };
    if (matches.length > 1) return { status: 'AMBIGUOUS', candidates: matches };
    return { status: 'MATCHED', match: matches[0], candidates: matches };
  }

  function scanPhrases(text, index) {
    const tokens = normalizeName(text).split(' ').filter(Boolean);
    const found = [];
    const collisions = [];
    for (let start = 0; start < tokens.length; start++) {
      for (let end = start + 1; end <= tokens.length; end++) {
        const key = tokens.slice(start, end).join(' ');
        const indexed = index.get(key);
        if (!indexed) continue;
        const matches = indexed instanceof Set ? [...indexed] : indexed;
        if (matches.length > 1) collisions.push({ start, end, candidates: matches });
        else found.push({ start, end, match: matches[0] });
      }
    }
    if (collisions.length) return { status: 'AMBIGUOUS', candidates: collisions.flatMap(item => item.candidates) };

    const uniqueMatches = [];
    for (const item of found.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start)) {
      if (uniqueMatches.some(existing => item.start < existing.end && existing.start < item.end)) continue;
      uniqueMatches.push(item);
    }
    return { status: uniqueMatches.length ? 'MATCHED' : 'UNKNOWN', matches: uniqueMatches };
  }

  function resolveRegionQuery(value) {
    const resolved = resolveIndexedPhrase(SCOPE_INDEX, value);
    if (resolved.status !== 'MATCHED') {
      return { status: resolved.status, regionIds: [], provinceIds: [], candidates: resolved.candidates };
    }
    const match = resolved.match;
    return {
      status: 'MATCHED',
      scopeId: match.scopeId,
      canonicalName: match.canonicalName,
      regionIds: [...match.regionIds],
      provinceIds: [...match.provinceIds],
      candidates: []
    };
  }

  function findRegionMentions(text) {
    const scanned = scanPhrases(text, SCOPE_INDEX);
    if (scanned.status !== 'MATCHED') return { status: scanned.status, regionIds: [], provinceIds: [], candidates: scanned.candidates || [] };
    const regionIds = [...new Set(scanned.matches.flatMap(item => item.match.regionIds))];
    const provinceIds = [...new Set(scanned.matches.flatMap(item => item.match.provinceIds))];
    const names = [...new Set(scanned.matches.map(item => item.match.canonicalName))];
    return { status: 'MATCHED', scopeId: names.length === 1 ? scanned.matches[0].match.scopeId : 'multiple_scopes', canonicalName: names.join(' / '), regionIds, provinceIds, candidates: [] };
  }

  function getMacroProvinceIds(macro) {
    const regionIds = {
      bac: [ALL_REGION_IDS[0], ALL_REGION_IDS[1]],
      trung: [ALL_REGION_IDS[2], ALL_REGION_IDS[3]],
      nam: [ALL_REGION_IDS[4], ALL_REGION_IDS[5]]
    }[macro];
    if (!regionIds) return [];
    return REGION_DEFINITIONS.filter(region => regionIds.includes(region.regionId)).flatMap(region => region.provinceIds);
  }

  function ringAreaAndCentroid(ring) {
    let twiceArea = 0;
    let x = 0;
    let y = 0;
    for (let index = 0; index < ring.length - 1; index++) {
      const [x1, y1] = ring[index];
      const [x2, y2] = ring[index + 1];
      const cross = x1 * y2 - x2 * y1;
      twiceArea += cross;
      x += (x1 + x2) * cross;
      y += (y1 + y2) * cross;
    }
    if (!twiceArea) return { area: 0, center: null };
    return { area: Math.abs(twiceArea / 2), center: [x / (3 * twiceArea), y / (3 * twiceArea)] };
  }

  function centerCoordinatesForGeometry(geometry) {
    const polygons = geometry?.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
    const largestOuterRing = polygons
      .map(polygon => polygon?.[0])
      .filter(ring => Array.isArray(ring) && ring.length >= 4)
      .map(ring => ({ ring, ...ringAreaAndCentroid(ring) }))
      .sort((a, b) => b.area - a.area)[0];
    if (!largestOuterRing) return null;
    let [longitude, latitude] = largestOuterRing.center || [NaN, NaN];
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      const points = largestOuterRing.ring.slice(0, -1);
      longitude = points.reduce((sum, point) => sum + point[0], 0) / points.length;
      latitude = points.reduce((sum, point) => sum + point[1], 0) / points.length;
    }
    return { latitude, longitude };
  }

  function createProvinceRegistry(geoJson, options = {}) {
    const features = geoJson?.features;
    if (!Array.isArray(features) || features.length !== 63) {
      throw new Error('Province registry requires the legacy 63-province GeoJSON feature collection.');
    }

    const ids = features.map(feature => String(feature?.properties?.id || '').trim());
    if (ids.some(id => !id) || new Set(ids).size !== ids.length) {
      throw new Error('Province GeoJSON feature IDs must be present and unique.');
    }

    const regionForProvince = new Map();
    for (const region of REGION_DEFINITIONS) {
      for (const provinceId of region.provinceIds) {
        if (regionForProvince.has(provinceId)) throw new Error(`Province ${provinceId} belongs to more than one region.`);
        regionForProvince.set(provinceId, region.regionId);
      }
    }
    if (regionForProvince.size !== 63 || ids.some(id => !regionForProvince.has(id)) || [...regionForProvince.keys()].some(id => !ids.includes(id))) {
      throw new Error('Region definitions must assign every legacy province exactly once.');
    }

    const provinces = features.map(feature => {
      const geoJsonFeatureId = String(feature.properties.id);
      const geoJsonName = String(feature.properties.name || '').trim();
      if (!geoJsonName) throw new Error(`Province ${geoJsonFeatureId} has no GeoJSON name.`);
      const canonicalName = geoJsonFeatureId === 'VN-SG' ? 'Thành phố Hồ Chí Minh' : geoJsonName;
      const administrativeAliases = CITY_IDS.has(geoJsonFeatureId)
        ? [`Thành phố ${geoJsonName}`, `TP ${geoJsonName}`, `TP. ${geoJsonName}`]
        : [`Tỉnh ${geoJsonName}`];
      const aliases = uniqueByNormalizedValue([
        geoJsonName,
        ...administrativeAliases,
        ...(PROVINCE_ALIASES_BY_ID[geoJsonFeatureId] || [])
      ]).filter(alias => normalizeName(alias) !== normalizeName(canonicalName));
      const regionId = regionForProvince.get(geoJsonFeatureId);
      return Object.freeze({
        provinceId: geoJsonFeatureId,
        canonicalName,
        aliases: Object.freeze(aliases),
        regionId,
        geoJsonFeatureId,
        centerCoordinates: centerCoordinatesForGeometry(feature.geometry),
        centerCoordinatesSource: 'derived_polygon_centroid',
        verificationStatus: 'geojson_source'
      });
    });

    const provinceById = new Map(provinces.map(province => [province.provinceId, province]));
    const provinceIdsByAlias = new Map();
    for (const province of provinces) {
      for (const alias of [province.canonicalName, ...province.aliases]) {
        const key = normalizeName(alias);
        const matches = provinceIdsByAlias.get(key) || new Set();
        matches.add(province.provinceId);
        provinceIdsByAlias.set(key, matches);
      }
    }
    const aliasConflicts = [...provinceIdsByAlias.entries()]
      .filter(([, matches]) => matches.size > 1)
      .map(([alias, matches]) => ({ alias, provinceIds: [...matches].sort() }));
    const regions = REGION_DEFINITIONS.map(region => Object.freeze({
      ...region,
      aliases: Object.freeze([...region.aliases]),
      provinceIds: Object.freeze([...region.provinceIds])
    }));
    const regionById = new Map(regions.map(region => [region.regionId, region]));
    const registry = {
      provinces: Object.freeze(provinces),
      regions: Object.freeze(regions),
      aliasConflicts: Object.freeze(aliasConflicts),
      resolveProvince(value) {
        const explicitId = value && typeof value === 'object'
          ? value.provinceId || value.provinceID || value.geoJsonFeatureId || value.id
          : null;
        if (explicitId !== null && explicitId !== undefined && String(explicitId).trim()) {
          const province = provinceById.get(String(explicitId).trim());
          return province
            ? { status: 'MATCHED', province, provinceId: province.provinceId, candidates: [] }
            : { status: 'UNKNOWN', province: null, provinceId: null, candidates: [] };
        }
        const input = value && typeof value === 'object'
          ? value.canonicalName || value.name
          : value;
        const idsForAlias = provinceIdsByAlias.get(normalizeName(input));
        if (!idsForAlias?.size) return { status: 'UNKNOWN', province: null, provinceId: null, candidates: [] };
        const candidates = [...idsForAlias].map(id => provinceById.get(id));
        if (candidates.length > 1) return { status: 'AMBIGUOUS', province: null, provinceId: null, candidates };
        return { status: 'MATCHED', province: candidates[0], provinceId: candidates[0].provinceId, candidates: [] };
      },
      findProvinceMentions(text) {
        const scanned = scanPhrases(text, provinceIdsByAlias);
        if (scanned.status !== 'MATCHED') {
          return { status: scanned.status, provinceIds: [], provinces: [], canonicalNames: [], candidates: scanned.candidates || [] };
        }
        const provinceIds = [...new Set(scanned.matches.map(item => item.match))];
        const matched = provinceIds.map(id => provinceById.get(id));
        return {
          status: 'MATCHED',
          provinceIds,
          provinces: matched,
          canonicalNames: matched.map(province => province.canonicalName),
          candidates: []
        };
      },
      resolveRegionQuery,
      findRegionMentions,
      resolveProductProvince(product) {
        if (!product || typeof product !== 'object') {
          return { status: 'UNKNOWN', province: null, provinceId: null, candidates: [] };
        }
        const ids = [product.provinceId, product.provinceID].filter(value => value !== undefined && value !== null && String(value).trim());
        if (ids.length) {
          const resolutions = ids.map(id => registry.resolveProvince({ provinceId: id }));
          const mappedIds = new Set(resolutions.filter(result => result.status === 'MATCHED').map(result => result.provinceId));
          if (resolutions.some(result => result.status !== 'MATCHED') || mappedIds.size !== 1) {
            return { status: resolutions.some(result => result.status === 'AMBIGUOUS') ? 'AMBIGUOUS' : 'UNKNOWN', province: null, provinceId: null, candidates: [] };
          }
          const explicitNames = [product.region, product.provinceName, product.province]
            .filter(value => typeof value === 'string' && value.trim());
          const nameResolutions = explicitNames.map(name => registry.resolveProvince(name));
          if (nameResolutions.some(result => result.status === 'AMBIGUOUS') ||
              nameResolutions.some(result => result.status === 'MATCHED' && result.provinceId !== [...mappedIds][0])) {
            return { status: 'UNKNOWN', province: null, provinceId: null, candidates: [] };
          }
          return registry.resolveProvince({ provinceId: [...mappedIds][0] });
        }
        const explicitNames = [product.region, product.provinceName, product.province]
          .filter(value => typeof value === 'string' && value.trim());
        if (!explicitNames.length) return { status: 'UNKNOWN', province: null, provinceId: null, candidates: [] };
        const resolutions = explicitNames.map(name => registry.resolveProvince(name));
        if (resolutions.some(result => result.status === 'AMBIGUOUS')) {
          return { status: 'AMBIGUOUS', province: null, provinceId: null, candidates: resolutions.flatMap(result => result.candidates || []) };
        }
        if (resolutions.some(result => result.status !== 'MATCHED')) {
          return { status: 'UNKNOWN', province: null, provinceId: null, candidates: [] };
        }
        const mappedIds = new Set(resolutions.filter(result => result.status === 'MATCHED').map(result => result.provinceId));
        if (mappedIds.size !== 1) return { status: 'UNKNOWN', province: null, provinceId: null, candidates: [] };
        return registry.resolveProvince({ provinceId: [...mappedIds][0] });
      },
      productBelongsToProvince(product, provinceValue) {
        const productProvince = registry.resolveProductProvince(product);
        const selectedProvince = registry.resolveProvince(provinceValue);
        return productProvince.status === 'MATCHED' && selectedProvince.status === 'MATCHED' &&
          productProvince.provinceId === selectedProvince.provinceId;
      },
      productBelongsToRegion(product, regionId) {
        const productProvince = registry.resolveProductProvince(product);
        const region = regionById.get(regionId);
        return productProvince.status === 'MATCHED' && Boolean(region?.provinceIds.includes(productProvince.provinceId));
      },
      getProvinceById(id) {
        return provinceById.get(String(id || '')) || null;
      },
      getProvinceIdsForRegions(regionIds) {
        const ids = new Set();
        for (const regionId of regionIds || []) {
          for (const provinceId of regionById.get(regionId)?.provinceIds || []) ids.add(provinceId);
        }
        return [...ids];
      },
      getMacroProvinceIds,
      normalizeName
    };

    if (options.rejectAliasConflicts && aliasConflicts.length) {
      throw new Error('Province registry contains conflicting aliases.');
    }
    return Object.freeze(registry);
  }

  createProvinceRegistry.normalizeName = normalizeName;
  createProvinceRegistry.resolveRegionQuery = resolveRegionQuery;
  createProvinceRegistry.findRegionMentions = findRegionMentions;
  createProvinceRegistry.getMacroProvinceIds = getMacroProvinceIds;
  createProvinceRegistry.regions = REGION_DEFINITIONS;

  return createProvinceRegistry;
}())));
