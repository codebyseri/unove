/* ==========================================================================
   COMMON — 모든 페이지가 공유하는 인터랙션
   (띠배너, 헤더 스크롤, 메가메뉴, 모바일 드로어, 맨 위로 버튼)
   ========================================================================== */

(() => {
  "use strict";

  /* ════════════════ 띠배너 닫기 ════════════════ */
  const topBanner = document.querySelector("#top-banner");
  const bannerClose = document.querySelector("#banner-close");

  bannerClose?.addEventListener("click", () => {
    topBanner?.remove();
  });

  /* ════════════════ 스크롤 시 헤더 상태 ════════════════ */
  const headerDesktop = document.querySelector("#header-desktop");
  const headerMobile = document.querySelector("#header-mobile");

  const topButton = document.querySelector("#btn-top");

  function updateHeaderOnScroll() {
    const isScrolled = window.scrollY > 24;
    headerDesktop?.classList.toggle("is-scrolled", isScrolled);
    headerMobile?.classList.toggle("is-scrolled", isScrolled);
    // 맨 위로 버튼은 한 화면의 절반 이상 내려왔을 때만 보여준다
    topButton?.classList.toggle("is-visible", window.scrollY > window.innerHeight / 2);
  }

  window.addEventListener("scroll", updateHeaderOnScroll, { passive: true });
  updateHeaderOnScroll();

  /* ════════════════ 데스크톱 메가메뉴 ════════════════
     헤더와 하위 패널을 하나의 연속된 hover/focus 영역으로 다룬다. */
  const desktopNav = headerDesktop?.querySelector(".desktop-nav");
  const megaMenu = headerDesktop?.querySelector(".mega-menu");
  const megaMenuInner = megaMenu?.querySelector(".mega-menu-inner");
  const megaMenuColumns = megaMenu?.querySelectorAll(".mega-menu-column") ?? [];
  const primaryMenuLinks = desktopNav?.querySelectorAll(".gnb > li > a") ?? [];

  // 각 하위 메뉴 컬럼을 대응하는 1차 메뉴의 가운데에 맞춘다
  function alignMegaMenuColumns() {
    if (!megaMenuInner) return;
    const innerRect = megaMenuInner.getBoundingClientRect();
    primaryMenuLinks.forEach((link, index) => {
      const column = megaMenuColumns[index];
      if (!column) return;
      const linkRect = link.getBoundingClientRect();
      const centerX = linkRect.left + linkRect.width / 2 - innerRect.left;
      column.style.setProperty("--column-center-x", `${centerX}px`);
    });
  }

  function setMegaMenu(open) {
    if (!headerDesktop) return;
    if (open) alignMegaMenuColumns();
    headerDesktop.classList.toggle("is-mega-open", open);
  }

  desktopNav?.addEventListener("mouseenter", () => setMegaMenu(true));
  desktopNav?.addEventListener("focusin", () => setMegaMenu(true));
  headerDesktop?.addEventListener("mouseleave", () => setMegaMenu(false));
  headerDesktop?.addEventListener("focusout", (event) => {
    if (!headerDesktop.contains(event.relatedTarget)) setMegaMenu(false);
  });
  headerDesktop?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMegaMenu(false);
  });
  window.addEventListener("resize", alignMegaMenuColumns);

  /* ════════════════ 모바일 메뉴 드로어 ════════════════ */
  const mobileMenuBtn = document.querySelector(".mobile-menu-btn");
  const menuDrawer = document.querySelector(".mobile-menu-drawer");
  const menuOverlay = document.querySelector(".mobile-menu-overlay");
  const drawerCloseBtn = menuDrawer?.querySelector(".drawer-close-btn");

  const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function isDrawerOpen() {
    return menuDrawer?.classList.contains("active") ?? false;
  }

  function openMenu() {
    if (!menuDrawer) return;
    menuDrawer.classList.add("active");
    menuOverlay?.classList.add("active");
    menuDrawer.inert = false;
    mobileMenuBtn?.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden"; // 뒤쪽 페이지 스크롤 방지
    drawerCloseBtn?.focus();
  }

  function closeMenu({ restoreFocus = true } = {}) {
    if (!menuDrawer || !isDrawerOpen()) return;
    menuDrawer.classList.remove("active");
    menuOverlay?.classList.remove("active");
    menuDrawer.inert = true; // 닫힌 드로어 안으로 Tab 이동이 들어가지 않도록
    mobileMenuBtn?.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (restoreFocus) mobileMenuBtn?.focus();
  }

  if (menuDrawer) {
    menuDrawer.inert = true;
    menuDrawer.setAttribute("role", "dialog");
    menuDrawer.setAttribute("aria-modal", "true");
  }
  mobileMenuBtn?.setAttribute("aria-expanded", "false");
  mobileMenuBtn?.setAttribute("aria-controls", "mobileMenuDrawer");

  mobileMenuBtn?.addEventListener("click", openMenu);
  drawerCloseBtn?.addEventListener("click", () => closeMenu());
  menuOverlay?.addEventListener("click", () => closeMenu());

  // 드로어에서 페이지 안 섹션(#story 등)으로 이동하면 드로어를 닫는다
  menuDrawer?.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (link && link.getAttribute("href") !== "#") closeMenu({ restoreFocus: false });
  });

  document.addEventListener("keydown", (event) => {
    if (!isDrawerOpen()) return;

    if (event.key === "Escape") {
      closeMenu();
      return;
    }

    // 포커스 가두기: 드로어 안에서만 Tab 순환
    if (event.key === "Tab") {
      const items = [...menuDrawer.querySelectorAll(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null,
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // 화면이 데스크톱 크기로 넓어지면 열려 있던 드로어를 닫는다
  window.matchMedia("(min-width: 769px)").addEventListener("change", (event) => {
    if (event.matches) closeMenu({ restoreFocus: false });
  });

  // 하위 메뉴 아코디언
  document.querySelectorAll(".toggle-sub-btn").forEach((btn) => {
    const parentLi = btn.closest("li");
    const submenu = parentLi?.querySelector(".mobile-submenu");
    const syncState = () => {
      const isOpen = parentLi?.classList.contains("open") ?? false;
      btn.setAttribute("aria-expanded", String(isOpen));
      submenu?.querySelectorAll("a").forEach((a) => {
        a.tabIndex = isOpen ? 0 : -1;
      });
    };

    syncState();
    btn.addEventListener("click", () => {
      parentLi?.classList.toggle("open");
      syncState();
    });
  });

  /* ════════════════ 준비 중 안내 토스트 ════════════════
     아직 페이지가 없는 링크(href="#")와 기능 버튼(data-soon)을 누르면
     맨 위로 튀어 오르는 대신 짧은 안내를 보여준다. */
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  document.body.append(toast);
  let toastTimer = null;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  document.addEventListener("click", (event) => {
    const target = event.target.closest('a[href="#"], [data-soon]');
    if (!target) return;
    event.preventDefault();
    showToast(target.matches("a") ? "준비 중인 페이지예요." : "준비 중인 기능이에요.");
  });

  /* ════════════════ 맨 위로 버튼 ════════════════ */
  topButton?.addEventListener("click", () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });
})();
