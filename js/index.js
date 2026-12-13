/* ==========================================================================
   MAIN PAGE — 메인 페이지 전용 인터랙션
   (공통 헤더·메뉴·배너는 common.js)
   ========================================================================== */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ════════════════ 히어로 슬라이더 ════════════════ */
  const hero = document.querySelector("#hero");
  const heroSlides = hero?.querySelectorAll(".slide") ?? [];
  const currentLabel = hero?.querySelector(".current-slide");
  const lastLabel = hero?.querySelector(".last-slide");
  const progressBar = hero?.querySelector(".slider-indicator b");
  const toggleBtn = hero?.querySelector(".slider-toggle");
  const SLIDE_INTERVAL = 3600;

  let slideIndex = 0;
  let timerId = null;
  let isPausedByUser = reduceMotion.matches; // 동작 줄이기 설정이면 자동재생을 끈 채로 시작

  function showSlide(index) {
    heroSlides[slideIndex]?.classList.remove("is-active");
    heroSlides[slideIndex]?.setAttribute("aria-hidden", "true");
    slideIndex = (index + heroSlides.length) % heroSlides.length;
    heroSlides[slideIndex].classList.add("is-active");
    heroSlides[slideIndex].removeAttribute("aria-hidden");

    if (currentLabel) currentLabel.textContent = String(slideIndex + 1).padStart(2, "0");
    progressBar?.style.setProperty(
      "--progress",
      `${((slideIndex + 1) / heroSlides.length) * 100}%`,
    );
  }

  function start() {
    if (timerId || isPausedByUser || heroSlides.length < 2) return;
    timerId = setInterval(() => showSlide(slideIndex + 1), SLIDE_INTERVAL);
  }

  function stop() {
    clearInterval(timerId);
    timerId = null;
  }

  function updateToggleButton() {
    if (!toggleBtn) return;
    toggleBtn.setAttribute("aria-label", isPausedByUser ? "슬라이드 재생" : "슬라이드 일시정지");
    toggleBtn.querySelector("i")?.classList.toggle("fa-play", isPausedByUser);
    toggleBtn.querySelector("i")?.classList.toggle("fa-pause", !isPausedByUser);
  }

  if (heroSlides.length > 0) {
    heroSlides.forEach((slide, idx) => {
      slide.classList.toggle("is-active", idx === 0);
      if (idx !== 0) slide.setAttribute("aria-hidden", "true");
    });
    if (lastLabel) lastLabel.textContent = String(heroSlides.length).padStart(2, "0");
    showSlide(0);
    updateToggleButton();
    start();

    toggleBtn?.addEventListener("click", () => {
      isPausedByUser = !isPausedByUser;
      updateToggleButton();
      isPausedByUser ? stop() : start();
    });

    // 마우스를 올리거나 키보드 포커스가 들어오면 잠시 멈춤
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", start);
    hero.addEventListener("focusin", stop);
    hero.addEventListener("focusout", start);

    // 탭이 보이지 않을 때는 타이머를 돌리지 않는다
    document.addEventListener("visibilitychange", () => {
      document.hidden ? stop() : start();
    });
  }

  /* ════════════════ BEST 상품: 찜 / 장바구니 토글 ════════════════ */
  document.querySelectorAll(".like-button, .bag-button").forEach((button) => {
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      const isActive = button.classList.toggle("is-active");
      button.setAttribute("aria-pressed", String(isActive));
    });
  });

  /* ════════════════ 브랜드 비주얼 썸네일 ════════════════
     첫 번째 썸네일: 영상 재생 / 나머지: 고해상도 이미지(data-full) 표시 */
  const brandVisual = document.querySelector(".brand-visual");
  const brandVideo = brandVisual?.querySelector("video");
  const thumbButtons = brandVisual?.querySelectorAll(".thumbs button") ?? [];

  if (brandVisual) {
    // 메인 이미지 태그를 JS로 생성해 영상 위에 겹쳐 둔다
    const mainImg = document.createElement("img");
    mainImg.classList.add("main-image");
    mainImg.alt = "";
    brandVisual.insertBefore(mainImg, brandVisual.firstChild);

    if (reduceMotion.matches) brandVideo?.pause();

    thumbButtons.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === 0));

      button.addEventListener("click", () => {
        thumbButtons.forEach((btn) => {
          btn.classList.toggle("is-active", btn === button);
          btn.setAttribute("aria-pressed", String(btn === button));
        });
        mainImg.classList.remove("show");

        if (index === 0) {
          // 영상으로 복귀: 처음부터 다시 재생
          if (brandVideo) {
            brandVideo.currentTime = 0;
            brandVideo.play().catch(() => {});
          }
          return;
        }

        // 이미지가 보이는 동안 뒤의 영상은 멈춰 둔다
        brandVideo?.pause();
        const thumbImg = button.querySelector("img");
        const fullSrc = button.dataset.full || thumbImg.getAttribute("src");

        // 페이드 아웃 -> src 변경 -> 페이드 인
        setTimeout(() => {
          mainImg.src = fullSrc;
          mainImg.alt = thumbImg.alt;
          mainImg.classList.add("show");
        }, 50);
      });
    });
  }

  /* ════════════════ 포토 리뷰 좌우 스크롤 ════════════════ */
  const reviewStrip = document.querySelector(".review-strip");

  function scrollReviews(direction) {
    if (!reviewStrip) return;
    // 이미지 한 장 너비 + 간격만큼, 넓은 화면에서는 두 장씩 이동
    const item = reviewStrip.querySelector("img");
    const gap = parseFloat(getComputedStyle(reviewStrip).columnGap) || 0;
    const step = (item?.offsetWidth ?? 180) + gap;
    const count = window.innerWidth > 1200 ? 2 : 1;
    reviewStrip.scrollBy({
      left: direction * step * count,
      behavior: reduceMotion.matches ? "auto" : "smooth",
    });
  }

  document.querySelector(".review-nav.prev")?.addEventListener("click", () => scrollReviews(-1));
  document.querySelector(".review-nav.next")?.addEventListener("click", () => scrollReviews(1));
})();
