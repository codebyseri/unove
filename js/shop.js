/* ==========================================================================
   SHOP PAGE — 상품 목록 렌더링, 필터, 정렬, 페이지네이션
   (상품 데이터는 products.js, 공통 헤더·메뉴는 common.js)
   ========================================================================== */
(() => {
  "use strict";

  const IMAGE_PATH = "../images/shop/";
  const PAGE_SIZE = 8; // 데스크톱 한 페이지 상품 수
  const MOBILE_STEP = 6; // 모바일 MORE 버튼 한 번에 추가되는 상품 수
  const WISH_KEY = "unove-wishlist";

  const SORTERS = {
    recommend: (a, b) => a.rank - b.rank,
    reviews: (a, b) => b.reviews - a.reviews,
    priceHigh: (a, b) => b.price - a.price,
    priceLow: (a, b) => a.price - b.price,
  };

  const mobileQuery = window.matchMedia("(max-width: 768px)");
  const params = new URLSearchParams(window.location.search);

  const state = {
    tab: normalizeTab(params.get("cat")),
    category: "전체",
    sort: "recommend",
    page: 1,
    mobileVisible: MOBILE_STEP,
    wishlist: loadWishlist(),
    cart: new Set(),
  };

  /* ════════════════ DOM ════════════════ */
  const grid = document.querySelector("#product-grid");
  const itemCount = document.querySelector(".item-count");
  const pagination = document.querySelector("#pagination");
  const moreBtn = document.querySelector("#more-btn");
  const tabButtons = document.querySelectorAll(".cat-btn");
  const filterButtons = document.querySelectorAll(".sf-btn, .pill");
  const sortBtn = document.querySelector("#sort-btn");
  const sortLabel = document.querySelector("#sort-label");
  const sortDropdown = document.querySelector("#sort-dropdown");
  const sortOptions = document.querySelectorAll(".sort-opt");

  /* ════════════════ 유틸 ════════════════ */
  function normalizeTab(value) {
    const tabs = ["ALL", "BEST", "NEW", "SET/GIFT"];
    const upper = (value || "").toUpperCase();
    return tabs.includes(upper) ? upper : "ALL";
  }

  function formatPrice(value) {
    return value.toLocaleString("ko-KR");
  }

  function loadWishlist() {
    try {
      return new Set(JSON.parse(localStorage.getItem(WISH_KEY)) || []);
    } catch {
      return new Set();
    }
  }

  function saveWishlist() {
    try {
      localStorage.setItem(WISH_KEY, JSON.stringify([...state.wishlist]));
    } catch {
      /* 저장소를 쓸 수 없는 환경에서는 무시 */
    }
  }

  function escapeHTML(text) {
    return String(text).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[ch]);
  }

  /* ════════════════ 데이터 가공 ════════════════ */
  function getFilteredProducts() {
    return PRODUCTS.filter((p) => state.tab === "ALL" || p.tags.includes(state.tab))
      .filter((p) => state.category === "전체" || p.category === state.category)
      .sort(SORTERS[state.sort]);
  }

  /* ════════════════ 렌더링 ════════════════ */
  function cardTemplate(product) {
    const wished = state.wishlist.has(product.id);
    const inCart = state.cart.has(product.id);
    const fullName = `${product.brand} ${product.name}`;
    const oldPrice = product.originalPrice
      ? `<p class="card-price-old"><span class="sr-only">정가 </span>${formatPrice(product.originalPrice)}원</p>`
      : "";

    return `
      <article class="card" data-id="${product.id}">
        <div class="card-img">
          <img src="${IMAGE_PATH}${product.image}" alt="${escapeHTML(fullName)}" loading="lazy" decoding="async" />
        </div>
        <div class="card-info">
          <div class="card-txt">
            <h3 class="card-name"><span class="brand-name">${escapeHTML(product.brand)} </span>${escapeHTML(product.name)}</h3>
            <p class="card-desc">${escapeHTML(product.desc)}</p>
            <div class="price-row">
              <p class="card-price"><span class="sr-only">판매가 </span>${formatPrice(product.price)}<span>원</span></p>
              ${oldPrice}
            </div>
          </div>
          <div class="card-actions">
            <button type="button" class="wish-btn${wished ? " is-active" : ""}" aria-pressed="${wished}" aria-label="${escapeHTML(fullName)} 위시리스트">
              <i class="fa-${wished ? "solid" : "regular"} fa-heart" aria-hidden="true"></i>
            </button>
            <button type="button" class="cart-btn${inCart ? " is-active" : ""}" aria-pressed="${inCart}" aria-label="${escapeHTML(fullName)} 장바구니 담기">
              <i class="fa-solid fa-cart-plus" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </article>`;
  }

  function renderPagination(totalPages) {
    if (!pagination) return;
    if (totalPages <= 1) {
      pagination.innerHTML = "";
      return;
    }

    const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
      .map((n) => {
        const current = n === state.page;
        return `<button type="button" class="pg-btn${current ? " active" : ""}" data-page="${n}" aria-label="${n}페이지"${current ? ' aria-current="page"' : ""}>${n}</button>`;
      })
      .join("");

    pagination.innerHTML = `
      <button type="button" class="pg-arrow" data-page="${state.page - 1}" aria-label="이전 페이지"${state.page === 1 ? " disabled" : ""}>
        <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
      </button>
      ${pages}
      <button type="button" class="pg-arrow" data-page="${state.page + 1}" aria-label="다음 페이지"${state.page === totalPages ? " disabled" : ""}>
        <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
      </button>`;
  }

  function render() {
    const products = getFilteredProducts();
    const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
    state.page = Math.min(state.page, totalPages);

    // 데스크톱은 페이지 단위, 모바일은 MORE 버튼으로 이어 보기
    const visible = mobileQuery.matches
      ? products.slice(0, state.mobileVisible)
      : products.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

    if (itemCount) itemCount.textContent = `${products.length} ITEMS`;

    grid.innerHTML = visible.length
      ? visible.map(cardTemplate).join("")
      : `<p class="empty-state">조건에 맞는 상품이 없어요.</p>`;

    renderPagination(totalPages);
    if (moreBtn) {
      moreBtn.hidden = !mobileQuery.matches || state.mobileVisible >= products.length;
    }
  }

  // 필터·정렬이 바뀌면 첫 페이지부터 다시 보여준다
  function resetPaging() {
    state.page = 1;
    state.mobileVisible = MOBILE_STEP;
  }

  /* ════════════════ 상단 탭 (ALL / BEST / NEW / SET/GIFT) ════════════════ */
  function syncTabs() {
    tabButtons.forEach((btn) => {
      const isActive = btn.dataset.cat === state.tab;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.cat;
      resetPaging();
      syncTabs();
      render();

      // 새로고침·공유해도 같은 탭이 보이도록 주소에 반영
      const url = new URL(window.location.href);
      if (state.tab === "ALL") url.searchParams.delete("cat");
      else url.searchParams.set("cat", state.tab);
      history.replaceState(null, "", url);
    });
  });

  /* ════════════════ 카테고리 필터 (데스크톱 버튼 + 모바일 pill 동기화) ════════════════ */
  function syncFilters() {
    filterButtons.forEach((btn) => {
      const isActive = btn.dataset.val === state.category;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = btn.dataset.val;
      resetPaging();
      syncFilters();
      render();
    });
  });

  /* ════════════════ 정렬 드롭다운 ════════════════ */
  function setSortOpen(open) {
    sortDropdown?.classList.toggle("is-open", open);
    sortBtn?.setAttribute("aria-expanded", String(open));
  }

  sortBtn?.addEventListener("click", (event) => {
    event.stopPropagation();
    const willOpen = !sortDropdown.classList.contains("is-open");
    setSortOpen(willOpen);
    if (willOpen) sortDropdown.querySelector('[aria-current="true"]')?.focus();
  });

  sortOptions.forEach((opt) => {
    opt.addEventListener("click", () => {
      state.sort = opt.dataset.sort;
      sortOptions.forEach((o) => o.setAttribute("aria-current", String(o === opt)));
      sortLabel.textContent = opt.textContent.trim();
      setSortOpen(false);
      sortBtn.focus();
      resetPaging();
      render();
    });
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".sort-wrap")) setSortOpen(false);
  });

  document.querySelector(".sort-wrap")?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setSortOpen(false);
      sortBtn.focus();
    }
  });

  /* ════════════════ 페이지네이션 / MORE ════════════════ */
  pagination?.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-page]");
    if (!btn || btn.disabled) return;
    state.page = Number(btn.dataset.page);
    render();
    document.querySelector("#sub-nav")?.scrollIntoView({ block: "start" });
  });

  moreBtn?.addEventListener("click", () => {
    state.mobileVisible += MOBILE_STEP;
    render();
  });

  mobileQuery.addEventListener("change", () => {
    resetPaging();
    render();
  });

  /* ════════════════ 위시리스트 / 장바구니 토글 (이벤트 위임) ════════════════ */
  grid?.addEventListener("click", (event) => {
    const btn = event.target.closest(".wish-btn, .cart-btn");
    if (!btn) return;
    const id = Number(btn.closest(".card").dataset.id);
    const isWish = btn.classList.contains("wish-btn");
    const set = isWish ? state.wishlist : state.cart;

    if (set.has(id)) set.delete(id);
    else set.add(id);

    const isActive = set.has(id);
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));

    if (isWish) {
      const icon = btn.querySelector("i");
      icon?.classList.toggle("fa-solid", isActive);
      icon?.classList.toggle("fa-regular", !isActive);
      saveWishlist();
    }
  });

  /* ════════════════ 초기 렌더 ════════════════ */
  syncTabs();
  syncFilters();
  render();
})();
