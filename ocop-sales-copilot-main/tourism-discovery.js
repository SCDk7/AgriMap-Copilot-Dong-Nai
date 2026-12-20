(function () {
    'use strict';

    const state = { province: null, feature: null, places: [], itinerary: [], markers: null, map: null, detailBoundary: null, detailMask: null, baseLayer: null, layerControl: null, detailMode: false, maskEventsBound: false };
    const els = {};

    function text(value) { return String(value || '').trim(); }
    function normalize(value) {
        return text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
    }
    function provinceRegistry() { return window.OCOPProvinceRegistry || null; }
    function validCoordinates(place) {
        return Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude)) &&
            Number(place.latitude) >= -90 && Number(place.latitude) <= 90 && Number(place.longitude) >= -180 && Number(place.longitude) <= 180;
    }
    function pointInRing(point, ring) {
        let inside = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const xi = Number(ring[i][0]), yi = Number(ring[i][1]);
            const xj = Number(ring[j][0]), yj = Number(ring[j][1]);
            const intersects = ((yi > point[1]) !== (yj > point[1])) &&
                point[0] < ((xj - xi) * (point[1] - yi)) / ((yj - yi) || Number.EPSILON) + xi;
            if (intersects) inside = !inside;
        }
        return inside;
    }
    function pointInFeature(place, feature) {
        const geometry = feature?.geometry;
        if (!geometry || !validCoordinates(place)) return false;
        const point = [Number(place.longitude), Number(place.latitude)];
        const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
        return polygons.some(polygon => pointInRing(point, polygon[0]) && !polygon.slice(1).some(hole => pointInRing(point, hole)));
    }
    function resolveFeature(province) {
        const registry = provinceRegistry();
        const resolved = registry?.resolveProvince(province);
        if (resolved?.status !== 'MATCHED') return null;
        return window.provinceBoundaryLayer?.toGeoJSON?.().features?.find(item =>
            item.properties?.id === resolved.provinceId) || null;
    }
    function updateDetailMask() {
        if (!state.detailMask || !state.feature || !state.map) return;
        const size = state.map.getSize();
        const rings = [];
        const geometry = state.feature.geometry;
        const polygons = geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
        polygons.forEach(polygon => polygon.forEach(ring => rings.push(ring)));
        const d = [`M0 0H${size.x}V${size.y}H0Z`];
        rings.forEach(ring => {
            ring.forEach((coordinate, index) => {
                const point = state.map.latLngToContainerPoint([coordinate[1], coordinate[0]]);
                d.push(`${index ? 'L' : 'M'}${point.x} ${point.y}`);
            });
            d.push('Z');
        });
        state.detailMask.setAttribute('width', size.x);
        state.detailMask.setAttribute('height', size.y);
        state.detailMask.querySelector('path').setAttribute('d', d.join(' '));
    }
    function createDetailMask() {
        if (!state.map || !state.feature) return;
        if (!state.map.getPane('detailMaskPane')) {
            const pane = state.map.createPane('detailMaskPane');
            pane.style.zIndex = '350';
            pane.style.pointerEvents = 'none';
        }
        state.detailMask?.remove();
        const element = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        element.classList.add('tourism-detail-mask');
        element.style.position = 'absolute';
        element.style.inset = '0';
        element.style.width = '100%';
        element.style.height = '100%';
        state.map.getPane('detailMaskPane').appendChild(element);
        element.setAttribute('preserveAspectRatio', 'none');
        element.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('fill', '#f8fafc');
        path.setAttribute('fill-rule', 'evenodd');
        path.setAttribute('clip-rule', 'evenodd');
        element.appendChild(path);
        state.detailMask = element;
        if (!state.maskEventsBound) {
            state.map.on('move zoom resize viewreset', updateDetailMask);
            state.maskEventsBound = true;
        }
        updateDetailMask();
    }
    function getApprovedStores(provinceName) {
        const registry = provinceRegistry();
        const province = registry?.resolveProvince(provinceName);
        if (province?.status !== 'MATCHED') return [];
        const stores = window.OcopStores?.getStoresByProvince?.(province.province.canonicalName) || [];
        return stores.filter(store => {
            const approved = store?.approved === true || store?.approvalStatus === 'approved' || store?.verificationStatus === 'approved';
            return approved && validCoordinates({ latitude: store?.coordinates?.lat, longitude: store?.coordinates?.lng });
        }).map(store => ({
            placeId: `ocop-${store.id || store.productId || store.productCode || Math.random().toString(36).slice(2)}`,
            placeName: store.primaryStore?.name || store.producerName || store.productName || 'Điểm OCOP đã duyệt',
            category: 'ocop', categoryLabel: 'Điểm OCOP đã duyệt',
            description: store.productName || 'Cơ sở đã được duyệt trong danh bạ OCOP nội bộ.',
            address: store.primaryStore?.address || store.producerAddress || '', provinceName,
            latitude: Number(store.coordinates.lat), longitude: Number(store.coordinates.lng),
            verificationStatus: 'verified', evidenceSource: 'Danh bạ điểm bán OCOP nội bộ', sourceUrl: ''
        }));
    }
    function getSourceOnlyPlaces(provinceName) {
        const registry = provinceRegistry();
        const selected = registry?.resolveProvince(provinceName);
        const dongNai = registry?.resolveProvince('Đồng Nai');
        if (selected?.status !== 'MATCHED' || dongNai?.status !== 'MATCHED' || selected.provinceId !== dongNai.provinceId) return [];
        return (window.DONG_NAI_VISITOR_SITES || []).map((site, index) => ({
            placeId: `source-${index + 1}`, placeName: site.name, category: 'garden',
            categoryLabel: site.typeLabel || 'Nhà vườn / trải nghiệm', description: site.description,
            address: site.locality, provinceName, mapQuery: site.mapQuery, verificationStatus: 'unverified',
            evidenceSource: site.sourceNote || 'Nguồn du lịch địa phương', sourceUrl: site.sourceUrl
        }));
    }
    function getPlaces(provinceName) {
        const configured = Array.isArray(window.TOURISM_PLACES) ? window.TOURISM_PLACES : [];
        const registry = provinceRegistry();
        const selected = registry?.resolveProvince(provinceName);
        const configuredPlaces = selected?.status === 'MATCHED'
            ? configured.filter(place => registry.resolveProvince(place.provinceName).provinceId === selected.provinceId)
            : [];
        return [...configuredPlaces, ...getSourceOnlyPlaces(provinceName), ...getApprovedStores(provinceName)]
            .filter((place, index, list) => place.placeId && list.findIndex(item => item.placeId === place.placeId) === index);
    }
    function getFilteredPlaces() {
        const query = normalize(els.search?.value);
        const category = els.filter?.value || 'all';
        return state.places.filter(place => {
            const haystack = normalize([place.placeName, place.categoryLabel, place.description, place.address].join(' '));
            return (!query || haystack.includes(query)) && (category === 'all' || place.category === category);
        });
    }
    function createButton(label, className, onClick) {
        const button = document.createElement('button'); button.type = 'button'; button.className = className; button.textContent = label;
        button.addEventListener('click', onClick); return button;
    }
    function selectPlace(place) {
        render();
        if (state.map && validCoordinates(place)) {
            state.map.flyTo([place.latitude, place.longitude], Math.max(state.map.getZoom(), 11), { duration: .7 });
            state.markers?.eachLayer(layer => { if (layer.placeId === place.placeId) layer.openPopup(); });
        }
    }
    function addToItinerary(place) {
        if (!state.itinerary.some(item => item.placeId === place.placeId)) state.itinerary.push(place);
        renderItinerary();
    }
    function removeFromItinerary(placeId) { state.itinerary = state.itinerary.filter(place => place.placeId !== placeId); renderItinerary(); render(); }
    function renderList() {
        const list = els.list; if (!list) return; list.replaceChildren();
        const places = getFilteredPlaces();
        if (!places.length) { const empty = document.createElement('p'); empty.className = 'tourism-muted'; empty.textContent = 'Chưa có dữ liệu địa điểm phù hợp hoặc chưa có nguồn tọa độ xác minh.'; list.append(empty); return; }
        places.forEach(place => {
            const card = document.createElement('article'); card.className = 'tourism-place-card';
            if (state.itinerary.some(item => item.placeId === place.placeId)) card.classList.add('is-selected');
            const title = document.createElement('h4'); title.textContent = place.placeName;
            const meta = document.createElement('span'); meta.className = 'tourism-place-meta'; meta.textContent = `${place.categoryLabel || place.category} · ${place.verificationStatus === 'verified' ? 'Đã xác minh' : 'Chưa xác minh'}`;
            const desc = document.createElement('p'); desc.textContent = [place.address, place.description, place.evidenceSource].filter(Boolean).join(' · ');
            const actions = document.createElement('div'); actions.className = 'tourism-place-actions';
            actions.append(createButton('Xem trên bản đồ', '', () => selectPlace(place)), createButton(state.itinerary.some(item => item.placeId === place.placeId) ? 'Đã thêm' : 'Thêm lịch trình', 'tourism-add', () => addToItinerary(place)));
            if (place.sourceUrl) { const source = document.createElement('a'); source.href = place.sourceUrl; source.target = '_blank'; source.rel = 'noopener noreferrer'; source.textContent = 'Xem nguồn'; actions.append(source); }
            card.append(title, meta, desc, actions); list.append(card);
        });
    }
    function renderItinerary() {
        if (!els.stops || !els.empty || !els.route) return;
        els.stops.replaceChildren(); els.empty.hidden = state.itinerary.length > 0; els.route.hidden = state.itinerary.length < 2;
        state.itinerary.forEach((place, index) => {
            const li = document.createElement('li'); li.textContent = `${index + 1}. ${place.placeName}`;
            li.append(createButton('Xóa', '', () => removeFromItinerary(place.placeId))); els.stops.append(li);
        });
        if (state.itinerary.length >= 2) {
            const points = state.itinerary.map(place => validCoordinates(place) ? `${place.latitude},${place.longitude}` : place.mapQuery || place.placeName).join('/');
            els.route.href = `https://www.google.com/maps/dir/${state.itinerary.map(place => encodeURIComponent(validCoordinates(place) ? `${place.latitude},${place.longitude}` : place.mapQuery || place.placeName)).join('/')}`;
        }
    }
    function render() { renderList(); renderItinerary(); }
    function rebuildLayerControl() {
        if (!state.map || typeof L === 'undefined') return;
        state.layerControl?.remove();
        const overlays = {};
        if (state.detailBoundary) overlays['Ranh giới tỉnh'] = state.detailBoundary;
        if (state.markers) overlays['Địa điểm có tọa độ'] = state.markers;
        const baseLayers = state.baseLayer ? { 'OpenStreetMap': state.baseLayer } : {};
        state.layerControl = L.control.layers(baseLayers, overlays, { collapsed: true, position: 'topright' }).addTo(state.map);
    }
    function updateMapStatus(message) {
        const status = document.getElementById('province-selection-status');
        if (status) status.textContent = message;
    }
    function enterDetailMap(province) {
        state.map ||= window.provinceMap;
        if (!state.map || typeof L === 'undefined') return;
        const nationalBoundary = window.provinceBoundaryLayer;
        const feature = resolveFeature(province);
        state.feature = feature;
        if (nationalBoundary && state.map.hasLayer(nationalBoundary)) state.map.removeLayer(nationalBoundary);
        if (state.detailBoundary) state.map.removeLayer(state.detailBoundary);
        state.detailBoundary = feature ? L.geoJSON(feature, { style: { color: '#0369a1', weight: 3, fillColor: '#38bdf8', fillOpacity: .16 } }).addTo(state.map) : null;
        if (!state.baseLayer) {
            state.baseLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' });
            state.baseLayer.on('tileerror', () => updateMapStatus('Không tải được một số ô bản đồ nền; hãy thử kéo hoặc thu phóng lại.'));
            state.baseLayer.addTo(state.map);
        } else if (!state.map.hasLayer(state.baseLayer)) state.baseLayer.addTo(state.map);
        state.detailMode = true;
        createDetailMask();
        const mapContainer = document.getElementById('province-map');
        mapContainer?.classList.add('is-tourism-detail');
        mapContainer?.setAttribute('aria-label', `Bản đồ chi tiết tỉnh ${province.name}`);
        if (mapContainer) {
            const isMobile = window.matchMedia?.('(max-width: 720px)').matches;
            mapContainer.style.setProperty('height', isMobile ? '58vh' : 'clamp(390px, 62vh, 700px)', 'important');
            mapContainer.style.setProperty('min-height', isMobile ? '330px' : '390px', 'important');
            mapContainer.style.setProperty('max-height', 'none', 'important');
        }
        if (els.title) els.title.textContent = `BẢN ĐỒ CHI TIẾT TỈNH ${province.name.toUpperCase()}`;
        if (state.detailBoundary) state.map.fitBounds(state.detailBoundary.getBounds(), { padding: [28, 28], maxZoom: 12, animate: false });
        else state.map.flyTo([16, 107.8], 8, { animate: false });
        state.map.invalidateSize();
        updateDetailMask();
        rebuildLayerControl();
        updateMapStatus(`Đang xem bản đồ chi tiết ${province.name} · nền OpenStreetMap · marker chỉ thuộc tỉnh đang chọn`);
    }
    function fitCurrentMap() {
        if (state.detailMode && state.detailBoundary && state.map) state.map.fitBounds(state.detailBoundary.getBounds(), { padding: [28, 28], maxZoom: 12, animate: true });
        else window.fitVietnamMap?.();
    }
    function addMarkers() {
        if (!state.map || typeof L === 'undefined') return;
        state.markers?.clearLayers();
        state.markers ||= L.layerGroup().addTo(state.map);
        getFilteredPlaces().filter(place => validCoordinates(place) && pointInFeature(place, state.feature)).forEach(place => {
            const marker = L.marker([place.latitude, place.longitude]); marker.placeId = place.placeId;
            marker.bindPopup(document.createTextNode(`${place.placeName} · ${place.categoryLabel || ''}`));
            marker.on('click', () => selectPlace(place)); state.markers.addLayer(marker);
        });
        rebuildLayerControl();
    }
    function selectProvince(province) {
        state.province = province; state.places = getPlaces(province.name); state.map = window.provinceMap || null;
        if (els.panel) els.panel.hidden = false;
        if (els.title) els.title.textContent = `Khám phá ${province.name}`;
        state.itinerary = []; render(); enterDetailMap(province); addMarkers();
    }
    function clearProvince() {
        state.province = null; state.places = []; state.itinerary = []; state.markers?.clearLayers();
        if (state.map && state.detailBoundary) state.map.removeLayer(state.detailBoundary);
        state.detailMask?.remove();
        if (state.map && window.provinceBoundaryLayer) window.provinceBoundaryLayer.addTo(state.map);
        state.detailBoundary = null; state.detailMask = null; state.feature = null; state.detailMode = false; state.layerControl?.remove(); state.layerControl = null;
        const mapContainer = document.getElementById('province-map');
        mapContainer?.classList.remove('is-tourism-detail');
        mapContainer?.setAttribute('aria-label', 'Bản đồ tương tác các tỉnh, thành phố Việt Nam (63 đơn vị hành chính trước năm 2025)');
        if (mapContainer) {
            mapContainer.style.setProperty('height', '300px', 'important');
            mapContainer.style.setProperty('min-height', '260px', 'important');
            mapContainer.style.setProperty('max-height', 'none', 'important');
        }
        if (els.panel) els.panel.hidden = true;
        state.map?.invalidateSize();
    }
    function init() {
        ['panel','title','search','filter','list','empty','stops','route'].forEach(key => { els[key] = document.getElementById(`tourism-${key === 'panel' ? 'discovery-panel' : key === 'title' ? 'discovery-title' : key === 'filter' ? 'place-filter' : key === 'list' ? 'place-list' : key === 'stops' ? 'itinerary-stops' : key === 'route' ? 'itinerary-route' : `itinerary-${key}`}`); });
        const country = document.getElementById('tourism-country-map'); if (country) country.addEventListener('click', () => window.clearSelectedProvince?.());
        document.getElementById('tourism-toggle-boundary')?.addEventListener('click', () => { if (state.detailBoundary && state.map) { if (state.map.hasLayer(state.detailBoundary)) state.map.removeLayer(state.detailBoundary); else state.detailBoundary.addTo(state.map); rebuildLayerControl(); } });
        document.getElementById('tourism-toggle-places')?.addEventListener('click', () => { if (state.markers && state.map) { if (state.map.hasLayer(state.markers)) state.map.removeLayer(state.markers); else state.markers.addTo(state.map); rebuildLayerControl(); } });
        const clear = document.getElementById('tourism-itinerary-clear'); if (clear) clear.addEventListener('click', () => { state.itinerary = []; render(); });
        els.search?.addEventListener('input', () => { renderList(); addMarkers(); }); els.filter?.addEventListener('change', () => { renderList(); addMarkers(); });
        const syncMask = () => { if (state.detailMode) updateDetailMask(); };
        window.addEventListener('resize', syncMask);
        window.provinceMap?.on?.('move zoom resize viewreset', syncMask);
        window.TourismDiscovery = { selectProvince, clearProvince, fitCurrent: fitCurrentMap };
    }
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
}());
