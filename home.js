const locationTabs = document.querySelectorAll(".location-tab");
const storeCards = document.querySelectorAll(".store-card");
const mapPins = document.querySelectorAll(".map-pin");
const selectedName = document.getElementById("selectedName");
const selectedAddress = document.getElementById("selectedAddress");
const selectedPhone = document.getElementById("selectedPhone");
const selectedHours = document.getElementById("selectedHours");
const selectedProduct = document.getElementById("selectedProduct");
const selectedQueryText = document.getElementById("selectedQueryText");
const locationMap = document.getElementById("locationMap");
const mapOpenLink = document.getElementById("mapOpenLink");
const directionsLink = document.getElementById("directionsLink");
const mapZoomIn = document.getElementById("mapZoomIn");
const mapZoomOut = document.getElementById("mapZoomOut");
const mapCenter = document.getElementById("mapCenter");
const showAllStores = document.getElementById("showAllStores");
const networkHeadingTitle = document.getElementById("networkHeadingTitle");
const mapStatusText = document.getElementById("mapStatusText");

const ALL_LOCATION = "Toàn tỉnh Đồng Nai";
let currentMapQuery = "Đồng Nai, Việt Nam";
let currentZoom = 9;
let defaultZoom = 9;
let activeLocationKey = ALL_LOCATION;

function updateMap(query, zoom) {
  currentMapQuery = query;
  currentZoom = Math.min(18, Math.max(8, Number(zoom) || 14));
  const encodedQuery = encodeURIComponent(query);
  locationMap.src = `https://maps.google.com/maps?q=${encodedQuery}&z=${currentZoom}&output=embed`;
  mapOpenLink.href = `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;
  directionsLink.href = `https://www.google.com/maps/dir/?api=1&destination=${encodedQuery}`;
  if (selectedQueryText) selectedQueryText.textContent = `${query} (Zoom ${currentZoom}x)`;
}

function updateNetworkCounter(visibleCount) {
  const total = storeCards.length;
  if (showAllStores) showAllStores.hidden = visibleCount === total;
  if (!networkHeadingTitle) return;
  const baseText = (window.ocopLocale ? window.ocopLocale.t("home.network") : networkHeadingTitle.textContent)
    .replace(/\s*\(\d+(?:\/\d+)?\)\s*$/, "");
  const suffix = visibleCount === total ? ` (${total})` : ` (${visibleCount}/${total})`;
  networkHeadingTitle.textContent = `${baseText}${suffix}`;
}

function filterStoreCards(location, filterCards) {
  let visibleCount = 0;
  const shouldFilter = filterCards && location !== ALL_LOCATION;
  storeCards.forEach((card) => {
    const matches = !shouldFilter || card.dataset.location === location;
    card.hidden = !matches;
    if (matches) visibleCount += 1;
  });
  updateNetworkCounter(visibleCount);
}

function selectLocation(source, selectedElement, options = {}) {
  if (!source) return;
  const { location, address, title, phone, hours, product, mapQuery, zoom } = source.dataset;
  activeLocationKey = location || ALL_LOCATION;
  selectedName.textContent = title || location || ALL_LOCATION;
  selectedAddress.textContent = `📍 ${address || "Tỉnh Đồng Nai, Việt Nam"}`;
  selectedPhone.textContent = phone || "1900 888 688";
  if (selectedHours) {
    const hoursValue = hours || "07:30 - 21:00";
    selectedHours.textContent = `(Giờ mở cửa: ${hoursValue})`;
  }
  selectedProduct.textContent = product || "Đặc sản OCOP Đồng Nai";

  defaultZoom = Number(zoom) || (activeLocationKey === ALL_LOCATION ? 9 : 14);
  updateMap(mapQuery || `${title || location}, ${address}`, defaultZoom);

  if (mapStatusText) {
    mapStatusText.textContent = activeLocationKey === ALL_LOCATION
      ? "Google Maps Đồng Nai sẵn sàng · Nhấp chọn điểm bán phía trên để xem vị trí & chỉ đường"
      : `Đang ghim: ${title || location} · Nhấn Chỉ đường để mở Google Maps`;
  }

  const hasMatchingTab = [...locationTabs].some((tab) => tab.dataset.location === activeLocationKey);
  locationTabs.forEach((tab) => {
    const active = tab.dataset.location === activeLocationKey || (!hasMatchingTab && tab === locationTabs[0]);
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  mapPins.forEach((pin) => {
    const active = pin.dataset.location === activeLocationKey;
    pin.classList.toggle("active", active);
    pin.setAttribute("aria-pressed", String(active));
  });

  filterStoreCards(activeLocationKey, Boolean(options.filterCards));

  storeCards.forEach((card) => {
    const active = card === selectedElement || (!selectedElement && activeLocationKey !== ALL_LOCATION && card.dataset.location === activeLocationKey);
    card.classList.toggle("selected", active);
    card.setAttribute("aria-pressed", String(active));
  });
}

locationTabs.forEach((tab) => {
  tab.addEventListener("click", () => selectLocation(tab, null, { filterCards: true }));
});

mapPins.forEach((pin) => {
  pin.addEventListener("click", () => {
    const matchingTab = [...locationTabs].find((tab) => tab.dataset.location === pin.dataset.location);
    const matchingCard = [...storeCards].find((card) => card.dataset.location === pin.dataset.location);
    selectLocation(matchingTab || matchingCard, matchingCard || null, { filterCards: false });
  });
});

storeCards.forEach((card) => {
  card.addEventListener("click", () => {
    selectLocation(card, card, { filterCards: false });
    locationMap.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
});

if (showAllStores) {
  showAllStores.addEventListener("click", () => {
    selectLocation(locationTabs[0], null, { filterCards: true });
  });
}

if (mapZoomIn) {
  mapZoomIn.addEventListener("click", () => {
    updateMap(currentMapQuery, currentZoom + 1);
  });
}

if (mapZoomOut) {
  mapZoomOut.addEventListener("click", () => {
    updateMap(currentMapQuery, currentZoom - 1);
  });
}

if (mapCenter) {
  mapCenter.addEventListener("click", () => {
    updateMap(currentMapQuery, defaultZoom);
  });
}

window.addEventListener("ocop:languagechange", () => {
  const visibleCount = [...storeCards].filter((card) => !card.hidden).length;
  updateNetworkCounter(visibleCount || storeCards.length);
});

window.ocopSelectLocation = (locationName) => {
  const match = [...locationTabs, ...storeCards].find(
    (el) => el.dataset.location === locationName || (el.dataset.title || "").includes(locationName)
  );
  if (match) {
    selectLocation(match, match.classList.contains("store-card") ? match : null, { filterCards: false });
    document.getElementById("store-network")?.scrollIntoView({ behavior: "smooth" });
  }
};

updateNetworkCounter(storeCards.length);
