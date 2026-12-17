(() => {
  const panel = document.getElementById("ocopChat");
  if (!panel) return;

  const messages = panel.querySelector(".chat-messages");
  const input = panel.querySelector("#chatbotInput");
  const form = panel.querySelector("#chatbotForm");
  const status = panel.querySelector("#chatbotStatus");
  const attachment = panel.querySelector("#chatbotAttachment");
  const apiToggle = panel.querySelector(".chat-settings-toggle");
  const apiBar = panel.querySelector("#chatApiBar");
  const apiKeyInput = panel.querySelector("#chatApiKeyInput");
  const apiSave = panel.querySelector("#chatApiSave");
  const apiClear = panel.querySelector("#chatApiClear");
  const apiHint = panel.querySelector("#chatApiHint");

  const API_KEY_STORAGE = "ocop-gemini-api-key";
  let lastLauncher = null;
  let pendingBudget = null;
  let isBusy = false;

  const storeDirectory = [
    {
      locationKey: "Bưởi Tân Triều (Vĩnh Cửu)",
      name: "HTX Nông nghiệp Dịch vụ Tân Triều",
      area: "Vĩnh Cửu",
      address: "Xã Tân Bình, Huyện Vĩnh Cửu, Tỉnh Đồng Nai",
      hours: "07:30 - 21:00",
      phone: "092.168.612",
      products: "Bưởi đường lá cam Tân Triều, Rượu bưởi Tân Triều (OCOP 4 Sao)",
      mapQuery: "HTX Nông nghiệp Dịch vụ Tân Triều, Tân Bình, Vĩnh Cửu, Đồng Nai",
      keywords: ["tân triều", "tan trieu", "vĩnh cửu", "vinh cuu", "bưởi", "buoi", "rượu bưởi"]
    },
    {
      locationKey: "Ca cao Trọng Đức (Định Quán)",
      name: "Cơ sở Ca cao Trọng Đức",
      area: "Định Quán",
      address: "Định Quán, Tỉnh Đồng Nai",
      hours: "07:30 - 21:00",
      phone: "1900 888 688",
      products: "Bột cacao nguyên chất Trọng Đức (OCOP 5 Sao)",
      mapQuery: "Ca cao Trọng Đức, Định Quán, Đồng Nai",
      keywords: ["trọng đức", "trong duc", "định quán", "dinh quan", "cacao", "ca cao"]
    },
    {
      locationKey: "Khô gà rừng Hiệp Vân",
      name: "Showroom Dược liệu Khô qua rừng Hiệp Vân",
      area: "Long Khánh",
      address: "Số 21, Đường Nguyễn Trường Tộ, Xuân An, Long Khánh, Tỉnh Đồng Nai",
      hours: "07:30 - 21:00",
      phone: "093.175.625",
      products: "Trà khô qua rừng Hiệp Vân, Dược liệu Long Khánh",
      mapQuery: "Showroom Dược liệu Khô qua rừng Hiệp Vân, Long Khánh, Đồng Nai",
      keywords: ["hiệp vân", "hiep van", "hiệp an", "hiep an", "long khánh", "long khanh", "xuân an", "khô qua", "khô gà", "dược liệu"]
    },
    {
      locationKey: "Showroom Hạt điều Vinahe Đồng Nai",
      name: "Showroom Hạt điều Vinahe Đồng Nai",
      area: "Trảng Bom",
      address: "Quốc lộ 1A, Tân Hòa, Trảng Bom, Tỉnh Đồng Nai",
      hours: "07:30 - 21:00",
      phone: "094.182.638",
      products: "Hạt điều rang muối Vinahe Đồng Nai",
      mapQuery: "Showroom Hạt điều Vinahe, Tân Hòa, Trảng Bom, Đồng Nai",
      keywords: ["vinahe", "trảng bom", "trang bom", "tân hòa", "hạt điều", "hat dieu"]
    },
    {
      locationKey: "Đại lý Nông sản sấy Cường Hoa Đồng Nai",
      name: "Đại lý Nông sản sấy Cường Hoa Đồng Nai",
      area: "TP. Đồng Nai",
      address: "Đại lộ Trung tâm hành chính, TP. Đồng Nai",
      hours: "07:30 - 21:00",
      phone: "095.189.651",
      products: "Mật ong hoa tràm / hoa cao su Đồng Nai",
      mapQuery: "Đại lý Nông sản sấy Cường Hoa Đồng Nai, Đồng Nai, Việt Nam",
      keywords: ["cường hoa", "cuong hoa", "mật ong", "mat ong", "nông sản sấy"]
    }
  ];

  const supportContacts = [
    { title: "chat.support.admin1", phoneKey: "chat.support.hotline", phone: "0912 345 678", dial: "0912345678", zalo: true },
    { title: "chat.support.admin2", phoneKey: "chat.support.hotline", phone: "0918 888 688", dial: "0918888688", zalo: true },
    { title: "chat.support.admin3", phoneKey: "chat.support.hotline", phone: "0909 123 456", dial: "0909123456", zalo: true },
    { title: "chat.support.admin4", phoneKey: "chat.support.total", phone: "1900 888 688", dial: "1900888688", zalo: false }
  ];

  function t(key) {
    return window.ocopLocale ? window.ocopLocale.t(key) : key;
  }

  function fill(key, values) {
    return Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, String(value)), t(key));
  }

  function formatMoney(amount) {
    return `${amount.toLocaleString("vi-VN")} đ`;
  }

  function scrollToBottom() {
    messages.scrollTop = messages.scrollHeight;
  }

  function autoResizeInput() {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 96)}px`;
  }

  function launchers() {
    return document.querySelectorAll("#assistantButton, #chatOpen, #floatingChat");
  }

  function setOpen(open, launcher, restoreFocus) {
    panel.hidden = !open;
    launchers().forEach((button) => button.setAttribute("aria-expanded", String(open)));
    if (open) {
      lastLauncher = launcher || lastLauncher;
      input.focus();
      scrollToBottom();
    } else if (restoreFocus !== false && lastLauncher) {
      lastLauncher.focus();
    }
  }

  function appendMessage(text, type) {
    const row = document.createElement("div");
    row.className = `chat-message ${type}`;
    row.dataset.chatDynamic = "true";

    if (type === "assistant") {
      const avatar = document.createElement("span");
      avatar.className = "chat-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = "🌿";
      row.append(avatar);
    }

    const bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    if (text) {
      text.split(/\n+/).forEach((line) => {
        const p = document.createElement("p");
        p.textContent = line;
        bubble.append(p);
      });
    }
    row.append(bubble);
    messages.append(row);
    scrollToBottom();
    return { row, bubble };
  }

  function appendProductCard(parent, product) {
    const card = document.createElement("article");
    card.className = "chat-recommendation";
    const head = document.createElement("div");
    head.className = "chat-recommendation-head";
    const name = document.createElement("strong");
    name.textContent = `${product.name} (${product.rating}★ OCOP)`;
    const price = document.createElement("span");
    const unitKey = product.unit === "hộp" ? "box" : product.unit === "lít" ? "liter" : "kg";
    price.textContent = `${formatMoney(product.price)} / ${t(`product.unit.${unitKey}`)}`;
    head.append(name, price);
    const add = document.createElement("button");
    add.type = "button";
    add.className = "chat-recommendation-add";
    add.dataset.chatAddProduct = String(product.id);
    add.textContent = t("chat.productAdd");
    card.append(head, add);
    parent.append(card);
  }

  function appendStoreCards(parent, stores) {
    if (!stores.length) return;
    const list = document.createElement("div");
    list.className = "chat-recommendations";
    stores.forEach((store) => {
      const card = document.createElement("article");
      card.className = "chat-store-card";

      const title = document.createElement("strong");
      title.textContent = `📍 ${store.name}`;

      const addr = document.createElement("small");
      addr.textContent = `${store.address} · ⏰ ${store.hours}`;

      const prod = document.createElement("p");
      prod.textContent = `Đặc sản: ${store.products} · ☎ ${store.phone}`;

      const actions = document.createElement("div");
      actions.className = "chat-store-actions";

      const dirLink = document.createElement("a");
      dirLink.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(store.mapQuery)}`;
      dirLink.target = "_blank";
      dirLink.rel = "noopener noreferrer";
      dirLink.textContent = "◆ Chỉ đường Maps";
      actions.append(dirLink);

      if (typeof window.ocopSelectLocation === "function") {
        const focusBtn = document.createElement("button");
        focusBtn.type = "button";
        focusBtn.dataset.chatFocusMap = store.locationKey;
        focusBtn.textContent = "📌 Xem trên bản đồ";
        actions.append(focusBtn);
      }

      card.append(title, addr, prod, actions);
      list.append(card);
    });
    parent.append(list);
  }

  function parseBudget(text) {
    const normalized = text.toLocaleLowerCase("vi");
    if (/một triệu|1 triệu|1tr|one million/.test(normalized)) {
      if (!/\d+\s*(?:k|nghìn|ngàn)/.test(normalized)) return 1000000;
    }
    if (/nửa triệu|half a million/.test(normalized)) return 500000;

    const match = normalized.match(/(\d+(?:[.,]\d+)*)\s*(triệu|tr|million|m|nghìn|ngàn|thousand|k|đ|₫|vnd|vnđ)?/i);
    if (!match) return null;

    const raw = match[1];
    const suffix = (match[2] || "").toLowerCase();
    const grouped = /^\d{1,3}(?:[.,]\d{3})+$/.test(raw);
    let amount = grouped ? Number(raw.replace(/[.,]/g, "")) : Number(raw.replace(",", "."));
    if (["triệu", "tr", "million", "m"].includes(suffix)) amount *= 1000000;
    else if (["nghìn", "ngàn", "thousand", "k"].includes(suffix)) amount *= 1000;
    else if (amount < 1000 && /(ngân sách|budget|tầm|khoảng|dưới|around|under|giá)/.test(normalized) && !/ngày|sao|món/.test(normalized)) amount *= 1000;
    else if (amount < 1000 && !["đ", "₫", "vnd", "vnđ"].includes(suffix)) return null;

    if (amount < 50000) return null;
    return Number.isFinite(amount) && amount > 0 ? Math.round(amount) : null;
  }

  function askBudgetChoice(amount) {
    const { bubble } = appendMessage(fill("chat.budgetChoose", { amount: formatMoney(amount) }), "assistant");
    const actions = document.createElement("div");
    actions.className = "chat-budget-actions";
    [
      { value: "single", label: t("chat.budgetSingle") },
      { value: "combo", label: t("chat.budgetCombo") }
    ].forEach(({ value, label }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chat-chip";
      button.dataset.chatChoice = value;
      button.dataset.chatBudget = String(amount);
      button.textContent = label;
      actions.append(button);
    });
    bubble.append(actions);
    scrollToBottom();
  }

  function showSingleOptions(budget) {
    const products = window.ocopProducts || [];
    const matching = products.filter((product) => product.price <= budget).sort((a, b) => b.price - a.price);
    if (matching.length) {
      const { bubble } = appendMessage(fill("chat.singleOptions", { amount: formatMoney(budget) }), "assistant");
      const list = document.createElement("div");
      list.className = "chat-recommendations";
      matching.forEach((product) => appendProductCard(list, product));
      bubble.append(list);
    } else {
      const sorted = [...products].sort((a, b) => a.price - b.price).slice(0, 2);
      const { bubble } = appendMessage(
        `Với ngân sách ${formatMoney(budget)}, các đặc sản OCOP Đồng Nai hiện có mức giá từ ${formatMoney(sorted[0]?.price || 250000)}. Em gợi ý 2 lựa chọn sát ngân sách nhất để anh/chị cân nhắc:`,
        "assistant"
      );
      const list = document.createElement("div");
      list.className = "chat-recommendations";
      sorted.forEach((product) => appendProductCard(list, product));
      bubble.append(list);
    }
    scrollToBottom();
  }

  function getCombos(budget) {
    const products = window.ocopProducts || [];
    const combos = [];
    function collect(index, chosen, total) {
      if (chosen.length >= 2 && total <= budget) combos.push({ products: chosen, total });
      if (index >= products.length) return;
      collect(index + 1, chosen, total);
      const product = products[index];
      if (total + product.price <= budget) collect(index + 1, [...chosen, product], total + product.price);
    }
    collect(0, [], 0);
    return combos.sort((a, b) => b.total - a.total || b.products.length - a.products.length).slice(0, 3);
  }

  function showComboOptions(budget) {
    const combos = getCombos(budget);
    if (combos.length) {
      const { bubble } = appendMessage(fill("chat.comboIntro", { amount: formatMoney(budget) }), "assistant");
      const list = document.createElement("div");
      list.className = "chat-recommendations";
      combos.forEach((combo, index) => {
        const card = document.createElement("article");
        card.className = "chat-recommendation";
        const head = document.createElement("div");
        head.className = "chat-recommendation-head";
        const title = document.createElement("strong");
        title.textContent = fill("chat.comboTitle", { index: index + 1, count: combo.products.length });
        const total = document.createElement("span");
        total.textContent = formatMoney(combo.total);
        head.append(title, total);
        const items = document.createElement("ul");
        items.className = "chat-recommendation-items";
        combo.products.forEach((product) => {
          const item = document.createElement("li");
          const name = document.createElement("span");
          name.textContent = product.name;
          const price = document.createElement("strong");
          price.textContent = formatMoney(product.price);
          item.append(name, price);
          items.append(item);
        });
        const remainder = document.createElement("div");
        remainder.className = "chat-recommendation-total";
        const remainderLabel = document.createElement("span");
        remainderLabel.textContent = t("chat.budgetRemainder");
        const remainderAmount = document.createElement("strong");
        remainderAmount.textContent = formatMoney(budget - combo.total);
        remainder.append(remainderLabel, remainderAmount);
        const add = document.createElement("button");
        add.type = "button";
        add.className = "chat-recommendation-add";
        add.dataset.chatAddCombo = JSON.stringify(combo.products.map((product) => product.id));
        add.textContent = t("chat.comboAdd");
        card.append(head, items, remainder, add);
        list.append(card);
      });
      bubble.append(list);
    } else {
      const { bubble } = appendMessage(
        `Combo từ 2 sản phẩm OCOP Đồng Nai hiện có tổng giá từ 500.000 đ (ví dụ: Bột cacao Trọng Đức 250.000 đ + Mật ong hoa tràm 250.000 đ). Với ${formatMoney(budget)}, anh/chị có thể chọn 1 món đơn dưới đây:`,
        "assistant"
      );
      const bestSingle = [...(window.ocopProducts || [])].sort((a, b) => a.price - b.price).slice(0, 2);
      const list = document.createElement("div");
      list.className = "chat-recommendations";
      bestSingle.forEach((product) => appendProductCard(list, product));
      bubble.append(list);
    }
    scrollToBottom();
  }

  function handleBudgetChoice(choice, amount, selectedButton) {
    const budget = amount || pendingBudget;
    pendingBudget = null;
    if (selectedButton) selectedButton.disabled = true;
    if (choice === "single") showSingleOptions(budget);
    else showComboOptions(budget);
  }

  function addSelectionToCart(entries) {
    window.ocopCart.add(entries);
    if (window.ocopOpenCart) {
      if (window.ocopCloseChat) window.ocopCloseChat();
      window.ocopOpenCart();
      return;
    }
    const count = entries.reduce((sum, entry) => sum + entry.quantity, 0);
    appendMessage(fill("chat.cartAdded", { count }), "assistant");
    const { bubble } = appendMessage("", "assistant");
    const link = document.createElement("a");
    link.href = "shop.html";
    link.className = "chat-store-link";
    link.textContent = t("chat.openStoreCart");
    bubble.append(link);
  }

  function createSupportAction(parent, labelKey, href, external) {
    const link = document.createElement("a");
    link.className = "chat-support-action";
    link.href = href;
    link.textContent = t(labelKey);
    if (external) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    parent.append(link);
  }

  function showSupportContacts() {
    const { bubble } = appendMessage(t("chat.supportIntro"), "assistant");
    const list = document.createElement("div");
    list.className = "chat-support-list";

    supportContacts.forEach((contact, index) => {
      const card = document.createElement("article");
      card.className = "chat-support-card";
      card.dataset.contact = String(index + 1);
      const number = document.createElement("span");
      number.className = "chat-support-number";
      number.textContent = String(index + 1);
      const details = document.createElement("div");
      details.className = "chat-support-details";
      const title = document.createElement("strong");
      title.textContent = t(contact.title);
      const phone = document.createElement("small");
      phone.textContent = fill(contact.phoneKey, { phone: contact.phone });
      details.append(title, phone);
      const actions = document.createElement("div");
      actions.className = "chat-support-actions";

      if (contact.zalo) {
        createSupportAction(actions, "chat.support.call", `tel:${contact.dial}`, false);
        createSupportAction(actions, "chat.support.zalo", `https://zalo.me/${contact.dial}`, true);
      } else {
        createSupportAction(actions, "chat.support.hotlineAction", `tel:${contact.dial}`, false);
        createSupportAction(actions, "chat.support.messenger", "https://m.me/", true);
      }

      card.append(number, details, actions);
      list.append(card);
    });

    bubble.append(list);
    scrollToBottom();
  }

  function buildSellerCopy(text) {
    const normalized = text.toLocaleLowerCase("vi");
    const products = window.ocopProducts || [];
    const matched = products.find((p) => {
      const words = p.name.toLocaleLowerCase("vi").split(/\s+/).filter((w) => w.length > 3);
      return words.some((w) => normalized.includes(w));
    });

    if (!matched && !/bưởi|tân triều|khô qua/.test(normalized)) {
      const { bubble } = appendMessage(
        "Dạ, em sẵn sàng hỗ trợ nhà vườn/HTX soạn mô tả sản phẩm chuẩn OCOP Đồng Nai. Anh/chị chọn nhanh sản phẩm bên dưới hoặc nhắn tên sản phẩm muốn viết mô tả nhé:",
        "assistant"
      );
      const actions = document.createElement("div");
      actions.className = "chat-budget-actions";
      products.forEach((p) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chat-chip";
        btn.dataset.chatPrompt = `Soạn mô tả sản phẩm ${p.name}`;
        btn.textContent = `✍️ ${p.name}`;
        actions.append(btn);
      });
      bubble.append(actions);
      scrollToBottom();
      return true;
    }

    const productName = matched ? matched.name : "Bưởi đường lá cam Tân Triều (OCOP Đồng Nai)";
    const ratingText = matched ? `${matched.rating} sao OCOP` : "4 sao OCOP";
    const priceText = matched ? `${formatMoney(matched.price)} / ${matched.unit}` : "Theo mùa vụ tại HTX Tân Triều";
    const copyText = [
      `🌿 [ĐẶC SẢN ĐỒNG NAI - ${ratingText.toUpperCase()}] ${productName}`,
      `✅ Nguồn gốc minh bạch: Sản phẩm tiêu biểu của tỉnh Đồng Nai, đạt chuẩn ${ratingText}, đóng gói chỉn chu giữ trọn hương vị bản địa.`,
      `✨ Điểm nổi bật: Nguyên liệu tuyển chọn tại vùng trồng đặc trưng Đồng Nai; phù hợp dùng cho gia đình hoặc làm quà biếu lễ Tết, quà tặng doanh nghiệp.`,
      `💰 Giá tham khảo: ${priceText}.`,
      `📦 Hỗ trợ đồng kiểm khi nhận hàng, đổi trả uy tín trong 7 ngày nếu lỗi sản xuất. Liên hệ điểm bán OCOP Đồng Nai hoặc đặt ngay trên website!`
    ].join("\n");

    const { bubble } = appendMessage("Dạ, đây là mẫu mô tả sản phẩm gợi ý để anh/chị đăng bán:", "assistant");
    const box = document.createElement("div");
    box.className = "chat-copy-box";
    const pre = document.createElement("pre");
    pre.textContent = copyText;
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "chat-recommendation-add";
    copyBtn.textContent = "📋 Sao chép mô tả";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(copyText);
        copyBtn.textContent = "✓ Đã sao chép!";
      } catch {
        copyBtn.textContent = "✓ Sẵn sàng (bôi đen để chép)";
      }
    });
    box.append(pre, copyBtn);
    bubble.append(box);
    scrollToBottom();
    return true;
  }

  function showTourItinerary(text) {
    const normalized = text.toLocaleLowerCase("vi");
    const focusStop = storeDirectory.filter((s) => s.keywords.some((kw) => normalized.includes(kw)));
    const stops = focusStop.length ? focusStop : [storeDirectory[0], storeDirectory[3], storeDirectory[1], storeDirectory[2]];

    const intro = [
      "🗺️ Gợi ý lịch trình tham quan nhà vườn & điểm bán OCOP Đồng Nai (khung giờ mở cửa 07:30 – 21:00):",
      "• Buổi sáng (08:00 – 10:30): Ghé HTX Nông nghiệp Dịch vụ Tân Triều (Vĩnh Cửu) tham quan vùng bưởi Tân Triều & tìm hiểu sản phẩm OCOP.",
      "• Cuối buổi sáng (11:00 – 12:30): Dừng chân Showroom Hạt điều Vinahe (QL1A, Trảng Bom) chọn hạt điều rang muối làm quà.",
      "• Buổi chiều (14:00 – 16:30): Trải nghiệm Cơ sở Ca cao Trọng Đức (Định Quán) hoặc ghé Showroom Dược liệu Khô qua rừng Hiệp Vân (Long Khánh).",
      "Anh/chị có thể bấm chỉ đường từng điểm bán bên dưới:"
    ].join("\n");

    const { bubble } = appendMessage(intro, "assistant");
    appendStoreCards(bubble, stops);
    scrollToBottom();
  }

  function matchLocalProducts(text) {
    const normalized = text.toLocaleLowerCase("vi");
    const products = window.ocopProducts || [];
    const results = [];

    if (/5 sao|5\*|cao cấp|biếu|quà/.test(normalized)) {
      results.push(...products.filter((p) => p.rating === 5));
    }
    if (/4 sao|4\*/.test(normalized)) {
      results.push(...products.filter((p) => p.rating === 4));
    }
    if (/hạt điều|điều|ăn vặt|mặn|nga biên/.test(normalized)) {
      results.push(...products.filter((p) => p.id === 1));
    }
    if (/cacao|ca cao|trọng đức|đồ uống|socola|pha/.test(normalized)) {
      results.push(...products.filter((p) => p.id === 2));
    }
    if (/trà|sen|nhơn trạch|thảo dược|thanh nhiệt/.test(normalized)) {
      results.push(...products.filter((p) => p.id === 3));
    }
    if (/mật ong|hoa tràm|hoa cao su|ngọt|gia vị/.test(normalized)) {
      results.push(...products.filter((p) => p.id === 4));
    }

    const unique = [...new Map(results.map((item) => [item.id, item])).values()];
    return unique.length ? unique : products;
  }

  function matchStores(text) {
    const normalized = text.toLocaleLowerCase("vi");
    return storeDirectory.filter((store) => store.keywords.some((kw) => normalized.includes(kw)));
  }

  function runLocalCopilot(intent, text) {
    const normalized = (text || "").toLocaleLowerCase("vi");

    if (intent === "order" || (!intent && /đơn|đặt hàng|mua hàng|thanh toán|ship|giao hàng/.test(normalized))) {
      appendMessage(t("chat.responseOrder"), "assistant");
      return;
    }
    if (intent === "tracking" || (!intent && /mã đơn|kiểm tra đơn|tra cứu đơn|theo dõi/.test(normalized))) {
      appendMessage(t("chat.responseTracking"), "assistant");
      return;
    }
    if (intent === "returns" || (!intent && /khiếu nại|đổi trả|hoàn tiền|lỗi/.test(normalized))) {
      appendMessage(t("chat.responseReturns"), "assistant");
      return;
    }

    if (/soạn mô tả|viết mô tả|mô tả sản phẩm|người bán|đăng bán|caption/.test(normalized)) {
      buildSellerCopy(text);
      return;
    }

    if (/lịch trình|tham quan|du lịch|nhà vườn|trải nghiệm|tour/.test(normalized)) {
      showTourItinerary(text);
      return;
    }

    const budget = text ? parseBudget(text) : null;
    if (budget !== null) {
      pendingBudget = budget;
      if (/combo|quà|set|gói/.test(normalized)) {
        pendingBudget = null;
        showComboOptions(budget);
      } else {
        askBudgetChoice(budget);
      }
      return;
    }

    if (pendingBudget && /\b(combo|set|món|một món|single|one item)\b/i.test(normalized)) {
      handleBudgetChoice(/\b(combo|set)\b/i.test(normalized) ? "combo" : "single");
      return;
    }

    const matchedStores = matchStores(text);
    const wantsStores = /điểm bán|cửa hàng|địa chỉ|chỉ đường|bản đồ|htx|showroom|giờ mở cửa|ở đâu/.test(normalized);
    if (matchedStores.length || wantsStores) {
      const storesToShow = matchedStores.length ? matchedStores : storeDirectory;
      const { bubble } = appendMessage(
        matchedStores.length
          ? "Dạ, em tìm thấy điểm bán OCOP Đồng Nai phù hợp với yêu cầu của anh/chị:"
          : "Dạ, đây là danh sách các điểm bán & HTX OCOP Đồng Nai đã xác minh (mở cửa 07:30 – 21:00):",
        "assistant"
      );
      appendStoreCards(bubble, storesToShow);
      if (intent === "product" || /sản phẩm|đặc sản|hạt điều|cacao|trà|mật ong|bưởi|5 sao|4 sao/.test(normalized)) {
        const matchedProducts = matchLocalProducts(text);
        const list = document.createElement("div");
        list.className = "chat-recommendations";
        matchedProducts.forEach((product) => appendProductCard(list, product));
        bubble.append(list);
      }
      scrollToBottom();
      return;
    }

    if (intent === "product" || /sản phẩm|đặc sản|tư vấn|gợi ý|quà|sở thích|thích|5 sao|4 sao|mua gì/.test(normalized)) {
      const matchedProducts = matchLocalProducts(text);
      const { bubble } = appendMessage(
        "Dạ, đây là các đặc sản OCOP Đồng Nai phù hợp từ danh mục cửa hàng. Anh/chị có thể thêm trực tiếp vào giỏ hàng hoặc hỏi theo ngân sách (200k, 300k, 500k, 1 triệu):",
        "assistant"
      );
      const list = document.createElement("div");
      list.className = "chat-recommendations";
      matchedProducts.forEach((product) => appendProductCard(list, product));
      bubble.append(list);
      scrollToBottom();
      return;
    }

    const { bubble } = appendMessage(
      "Dạ, em là Trợ lý AI OCOP Đồng Nai. Anh/chị có thể hỏi về:\n• Tư vấn đặc sản theo ngân sách (ví dụ: 300k, 500k, 1 triệu)\n• Tìm điểm bán & chỉ đường (Tân Triều, Trọng Đức, Hiệp Vân, Vinahe, Cường Hoa)\n• Lịch trình tham quan nhà vườn Đồng Nai\n• Soạn mô tả sản phẩm OCOP cho nhà vườn",
      "assistant"
    );
    const chips = document.createElement("div");
    chips.className = "chat-budget-actions";
    [
      { label: "🎁 Combo 500k", prompt: "Tư vấn combo quà tặng ngân sách 500.000đ" },
      { label: "📍 Xem điểm bán", prompt: "Danh sách điểm bán OCOP Đồng Nai" },
      { label: "🗺️ Tour nhà vườn", prompt: "Gợi ý lịch trình tham quan nhà vườn Đồng Nai" }
    ].forEach(({ label, prompt }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chat-chip";
      btn.dataset.chatPrompt = prompt;
      btn.textContent = label;
      chips.append(btn);
    });
    bubble.append(chips);
    scrollToBottom();
  }

  function getGeminiConfig() {
    const globalConfig = window.OCOP_GEMINI_CONFIG || {};
    const storedKey = localStorage.getItem(API_KEY_STORAGE) || "";
    const apiKey = (globalConfig.apiKey || storedKey || "").trim();
    const endpoint = (globalConfig.endpoint || "").trim();
    const model = (globalConfig.model || "gemini-2.0-flash").trim();
    return { apiKey, endpoint, model };
  }

  function buildGeminiSystemPrompt() {
    const productsText = (window.ocopProducts || [])
      .map((p) => `- ${p.name}: ${formatMoney(p.price)}/${p.unit}, OCOP ${p.rating} sao`)
      .join("\n");
    const storesText = storeDirectory
      .map((s) => `- ${s.name} (${s.address}, mở cửa ${s.hours}, ĐT: ${s.phone}): ${s.products}`)
      .join("\n");
    return [
      "Bạn là Trợ lý AI OCOP Đồng Nai trên website AgriMap Copilot Đồng Nai.",
      "Chỉ tư vấn dựa trên dữ liệu thực tế sau đây, không bịa đặt địa điểm hay giá khác:",
      "SẢN PHẨM:\n" + productsText,
      "ĐIỂM BÁN & NHÀ VƯỜN:\n" + storesText,
      "Nhiệm vụ: tư vấn đặc sản theo ngân sách/sở thích, gợi ý điểm bán & lịch trình tham quan nhà vườn Đồng Nai, hỗ trợ đặt hàng và soạn mô tả sản phẩm cho người bán. Trả lời tiếng Việt ngắn gọn, thân thiện, rõ ràng."
    ].join("\n\n");
  }

  async function tryGeminiReply(userText) {
    const { apiKey, endpoint, model } = getGeminiConfig();
    if ((!apiKey && !endpoint) || (typeof navigator !== "undefined" && navigator.onLine === false)) {
      return null;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);
    try {
      const url = endpoint || `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildGeminiSystemPrompt() }] },
          contents: [{ role: "user", parts: [{ text: userText }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 420 }
        })
      });
      if (!response.ok) return null;
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
      return text || null;
    } catch {
      return null;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async function handleUserSubmission(rawText, intent) {
    if (isBusy) return;
    const text = (rawText || "").trim();
    if (!text && !intent) return;

    const { apiKey, endpoint } = getGeminiConfig();
    const shouldTryGemini = !intent && Boolean(apiKey || endpoint) && !/soạn mô tả|ngân sách|\d+\s*(k|triệu|tr|đ)/i.test(text);

    if (!shouldTryGemini) {
      runLocalCopilot(intent, text);
      return;
    }

    isBusy = true;
    const thinking = appendMessage("Đang kết nối Trợ lý AI OCOP...", "assistant");
    thinking.row.classList.add("is-typing");
    status.textContent = "Đang xử lý câu hỏi...";

    const geminiText = await tryGeminiReply(text);
    thinking.row.remove();
    isBusy = false;

    if (geminiText) {
      status.textContent = "Trả lời bởi Gemini AI + Dữ liệu OCOP Đồng Nai";
      const { bubble } = appendMessage(geminiText, "assistant");
      const stores = matchStores(text);
      if (stores.length) appendStoreCards(bubble, stores);
      scrollToBottom();
    } else {
      status.textContent = "Đang dùng bộ tư vấn OCOP Đồng Nai cục bộ.";
      runLocalCopilot("", text);
    }
  }

  function updateApiHint() {
    if (!apiHint) return;
    const { apiKey, endpoint } = getGeminiConfig();
    if (endpoint) apiHint.textContent = "Đã cấu hình endpoint Gemini AI riêng. Luôn có fallback cục bộ.";
    else if (apiKey) apiHint.textContent = "Đã lưu Gemini API Key trên trình duyệt. Tự động fallback nếu lỗi mạng.";
    else apiHint.textContent = "Mặc định dùng bộ tư vấn OCOP Đồng Nai cục bộ (không cần API key).";
  }

  if (apiToggle && apiBar) {
    apiToggle.addEventListener("click", () => {
      const opening = apiBar.hidden;
      apiBar.hidden = !opening;
      apiToggle.setAttribute("aria-expanded", String(opening));
      if (opening && apiKeyInput) {
        apiKeyInput.value = localStorage.getItem(API_KEY_STORAGE) || "";
        apiKeyInput.focus();
      }
      updateApiHint();
    });
  }

  if (apiSave && apiKeyInput) {
    apiSave.addEventListener("click", () => {
      const value = apiKeyInput.value.trim();
      if (value) localStorage.setItem(API_KEY_STORAGE, value);
      else localStorage.removeItem(API_KEY_STORAGE);
      updateApiHint();
      status.textContent = value ? "Đã lưu Gemini API key cục bộ." : "Đã chuyển về AI OCOP cục bộ.";
    });
  }

  if (apiClear && apiKeyInput) {
    apiClear.addEventListener("click", () => {
      localStorage.removeItem(API_KEY_STORAGE);
      apiKeyInput.value = "";
      updateApiHint();
      status.textContent = "Đã xóa API key, đang dùng AI OCOP cục bộ.";
    });
  }

  launchers().forEach((button) => {
    button.classList.add("chat-launcher-open");
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      lastLauncher = button;
      setOpen(panel.hidden, button);
    });
  });

  panel.querySelector(".chat-close").addEventListener("click", () => setOpen(false));
  window.ocopCloseChat = () => setOpen(false, null, false);
  panel.querySelector(".chat-reset").addEventListener("click", () => {
    messages.querySelectorAll("[data-chat-dynamic]").forEach((message) => message.remove());
    input.value = "";
    autoResizeInput();
    status.textContent = "";
    pendingBudget = null;
    messages.scrollTop = 0;
    input.focus();
  });

  panel.addEventListener("click", (event) => {
    const supportButton = event.target.closest("[data-chat-support]");
    if (supportButton) {
      appendMessage(supportButton.textContent.trim(), "user");
      showSupportContacts();
      return;
    }

    const focusMapButton = event.target.closest("[data-chat-focus-map]");
    if (focusMapButton && typeof window.ocopSelectLocation === "function") {
      window.ocopSelectLocation(focusMapButton.dataset.chatFocusMap);
      return;
    }

    const choiceButton = event.target.closest("[data-chat-choice]");
    if (choiceButton) {
      appendMessage(choiceButton.textContent.trim(), "user");
      handleBudgetChoice(choiceButton.dataset.chatChoice, Number(choiceButton.dataset.chatBudget), choiceButton);
      return;
    }

    const productButton = event.target.closest("[data-chat-add-product]");
    if (productButton) {
      addSelectionToCart([{ id: Number(productButton.dataset.chatAddProduct), quantity: 1 }]);
      return;
    }

    const comboButton = event.target.closest("[data-chat-add-combo]");
    if (comboButton) {
      const combo = JSON.parse(comboButton.dataset.chatAddCombo);
      addSelectionToCart(combo.map((id) => ({ id, quantity: 1 })));
      return;
    }

    const promptButton = event.target.closest("[data-chat-prompt]");
    if (promptButton) {
      const prompt = promptButton.dataset.chatPrompt;
      appendMessage(prompt, "user");
      handleUserSubmission(prompt, "");
      return;
    }

    const intentButton = event.target.closest("[data-chat-intent]");
    if (!intentButton) return;
    const intent = intentButton.dataset.chatIntent;
    appendMessage(intentButton.textContent.trim(), "user");
    handleUserSubmission("", intent);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || isBusy) return;
    appendMessage(text, "user");
    input.value = "";
    autoResizeInput();
    status.textContent = "";
    handleUserSubmission(text, "");
    input.focus();
  });

  input.addEventListener("input", autoResizeInput);
  input.addEventListener("focus", () => {
    setTimeout(scrollToBottom, 180);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  if (window.visualViewport) {
    const syncViewportHeight = () => {
      if (panel.hidden || window.innerWidth > 600) {
        panel.style.maxHeight = "";
        return;
      }
      panel.style.maxHeight = `${Math.max(240, window.visualViewport.height - 16)}px`;
      scrollToBottom();
    };
    window.visualViewport.addEventListener("resize", syncViewportHeight);
  }

  panel.querySelector(".chat-attach").addEventListener("click", () => attachment.click());
  attachment.addEventListener("change", () => {
    if (!attachment.files || !attachment.files.length) return;
    status.textContent = t("chat.fileLocalOnly").replace("{name}", attachment.files[0].name);
    attachment.value = "";
  });

  panel.querySelector(".chat-voice").addEventListener("click", () => {
    status.textContent = t("chat.voiceUnavailable");
    input.focus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) setOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (!panel.hidden && !panel.contains(event.target) && !event.target.closest("#assistantButton, #chatOpen, #floatingChat")) {
      setOpen(false, null, false);
    }
  });
})();
