/* LUMEA — 스크롤 모션
 * GSAP + ScrollTrigger + ScrollSmoother
 * 원칙: 콘텐츠는 JS 없이도 모두 보인다. 움직임은 짧고 작게, 한 번만.
 *       '동작 줄이기' 설정이 켜져 있으면 부드러운 스크롤과 애니메이션을 모두 끈다.
 */
(function () {
  // 구매하기 버튼: 디자인과 동일하게 안내 문구 표시
  var orderBtn = document.getElementById('order-btn');
  var orderNote = document.getElementById('order-note');
  if (orderBtn && orderNote) {
    orderBtn.addEventListener('click', function () {
      orderNote.textContent = '구매 페이지를 준비하고 있습니다.';
    });
  }

  /* ---------- 제품 영상: 화면에 보일 때만 소리 없이 재생 ---------- */
  (function () {
    var video = document.querySelector('.film-video');
    var bar = document.querySelector('.film-controls');
    if (!video || !bar) return;
    var playBtn = bar.querySelector('.film-play');
    var soundBtn = bar.querySelector('.film-sound');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var userPaused = reduce.matches; // 동작 줄이기: 사용자가 누를 때까지 재생하지 않음
    var inView = false;

    video.removeAttribute('controls');
    bar.hidden = false;

    function swap(btn, showA, a, b, label) {
      btn.querySelector(a).hidden = !showA;
      btn.querySelector(b).hidden = showA;
      btn.setAttribute('aria-label', label);
    }
    function sync() {
      swap(playBtn, !video.paused, '.i-pause', '.i-play', video.paused ? '영상 재생' : '영상 일시정지');
      swap(soundBtn, video.muted, '.i-muted', '.i-sound', video.muted ? '소리 켜기' : '소리 끄기');
    }
    function tryPlay() {
      var p = video.play();
      if (p && p.catch) p.catch(function () { sync(); });
    }

    playBtn.addEventListener('click', function () {
      if (video.paused) { userPaused = false; tryPlay(); }
      else { userPaused = true; video.pause(); }
    });
    soundBtn.addEventListener('click', function () {
      video.muted = !video.muted;
      if (!video.muted && video.paused) { userPaused = false; tryPlay(); }
      sync();
    });
    ['play', 'pause', 'volumechange'].forEach(function (ev) { video.addEventListener(ev, sync); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView && !userPaused) tryPlay();
        else if (!inView && !video.paused) video.pause();
      }, { threshold: 0.25 }).observe(video);
    } else if (!userPaused) {
      tryPlay();
    }
    sync();
  })();

  if (!window.gsap || !window.ScrollTrigger || !window.ScrollSmoother) return;
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

  var root = document.documentElement;
  var header = document.querySelector('.site-header');
  var smoother = null;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return gsap.utils.toArray((ctx || document).querySelectorAll(sel)); };

  function headerOffset() {
    return getComputedStyle(header).position === 'fixed' ? header.offsetHeight : 16;
  }

  /* ---------- 헤더: 스크롤하면 얇은 구분선 ---------- */
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: function (self) { header.classList.toggle('is-scrolled', self.scroll() > 8); }
  });

  /* ---------- 앵커 링크: 부드러운 스크롤에 맞춰 이동 ---------- */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('a[href^="#"]');
    if (!a || !smoother) return;
    var id = a.getAttribute('href').slice(1);
    var target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    smoother.scrollTo(target, true, 'top ' + headerOffset() + 'px');
    history.pushState(null, '', '#' + id);
  });

  /* ---------- 키보드 포커스: Tab으로 화면이 이동하면 등장 트리거도 갱신 ---------- */
  // 포커스된 요소나 그 부모가 아직 투명하면(등장 전) 바로 보여준다. 보이지 않는 곳에 포커스가 머물지 않게.
  document.addEventListener('focusin', function (e) {
    for (var el = e.target; el && el !== document.body; el = el.parentElement) {
      if (el.style && el.style.opacity === '0') {
        gsap.to(el, { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, overwrite: 'auto' });
      }
    }
  });

  // 안전장치: 이미 화면 위치까지 지나왔는데 아직 투명한 요소(등장 전)를 바로 보여준다.
  // 브라우저가 #앵커 위치로 먼저 이동한 뒤 트리거가 만들어지면 등장 콜백이 불리지 않는 경우가 있다.
  function revealPassed() {
    var limit = window.innerHeight * 0.94;
    $$('#smooth-content [style*="opacity"]').forEach(function (el) {
      if (el.style.opacity !== '0' || el.closest('#top')) return;
      if (el.getBoundingClientRect().top > limit) return;
      gsap.to(el, { opacity: 1, x: 0, y: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power2.out', overwrite: 'auto' });
      var img = el.matches('figure') && el.querySelector('img');
      if (img) gsap.to(img, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power2.out' });
    });
  }

  var mm = gsap.matchMedia();

  /* ---------- ScrollSmoother: 화면 높이가 충분할 때만 ---------- */
  mm.add('(prefers-reduced-motion: no-preference) and (min-height: 521px)', function () {
    smoother = ScrollSmoother.create({
      wrapper: '#smooth-wrapper',
      content: '#smooth-content',
      smooth: 1.1,
      effects: true,
      smoothTouch: false
    });
    root.classList.add('has-smoother');

    // 주소에 #앵커가 있으면 그 위치에서 시작
    if (location.hash.length > 1) {
      var t = document.getElementById(location.hash.slice(1));
      if (t) requestAnimationFrame(function () {
        smoother.scrollTo(t, false, 'top ' + headerOffset() + 'px');
        gsap.delayedCall(0.2, revealPassed);
      });
    }

    return function () {
      root.classList.remove('has-smoother');
      smoother = null;
    };
  });

  /* ---------- 애니메이션 ---------- */
  // 히어로 패럴랙스: 데스크톱(문구가 이미지 위에 겹치는 배치)에서만.
  // 화면 너비에 따라 켜고 끄는 것은 이것뿐이라 따로 두어, 창 크기를 바꿔도 등장 애니메이션은 초기화되지 않게 한다.
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1181px)', function () {
    var heroST = { trigger: '#top', start: 'top 72px', end: 'bottom top', scrub: true };
    gsap.to('.hero-img', { yPercent: 14, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero-copy', { y: -48, ease: 'none', scrollTrigger: heroST });
  });

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var ease = 'power3.out';

    /* 1. 히어로: 첫 화면 등장 */
    gsap.timeline({ defaults: { ease: ease } })
      .from('.hero-img', { scale: 1.08, duration: 1.8, ease: 'power2.out' }, 0)
      .from($$('.hero-copy > *'), { y: 24, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.25);

    /* 2. 공통 등장: 아래에서 살짝 떠오르기 (한 번만) */
    var revealSel = [
      'section:not(#top) h2',
      '.next',
      '.film-copy > p',
      '.stagger > p', '.stagger li',
      '#barrier > div:first-child > p',
      '#barrier > div:nth-of-type(3) > p',
      '#criteria h2 + p', '#criteria ol > li',
      '#product h2 + p', '#product ol > li', '#product div[style*="border-top"]',
      '#texture > div:first-child > p',
      '#ingredients h2 + p', '#ingredients dl > div', '#ingredients > div > p',
      '#safety h2 + p', '#safety div[style*="flex: 0 1 52%"] > *',
      '#buy > div:first-child > div > *',
      '#faq details'
    ].join(',');
    var reveals = $$(revealSel);
    gsap.set(reveals, { opacity: 0, y: 28 });
    ScrollTrigger.batch(reveals, {
      start: 'top 94%',
      end: 'max',   // 이미 지나간 요소(딥링크·창 크기 변경)도 활성 상태로 보고 바로 보여준다
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: ease, stagger: 0.09, overwrite: true });
      }
    });

    /* 2-1. 제품 영상: 아래에서 열리며 등장 + 문구보다 살짝 빠르게 움직이는 깊이감 */
    var filmFrame = $('.film-frame');
    if (filmFrame) {
      gsap.from(filmFrame, {
        clipPath: 'inset(14% 0% 0% 0%)', opacity: 0, duration: 1.3, ease: 'power2.out',
        scrollTrigger: { trigger: filmFrame, start: 'top 94%', end: 'max', once: true }
      });
      gsap.fromTo(filmFrame, { y: 30 }, {
        y: -30, ease: 'none',
        scrollTrigger: { trigger: '#film', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    /* 3. 피부 장벽 그림: 겹겹이 쌓이는 깊이감 */
    var svg = $('.skin-svg');
    if (svg) {
      var groups = $$(':scope > g', svg);
      var layers = groups.slice(0, 7);   // 납작한 바깥층(장벽)
      var cells = groups.slice(7);       // 아래쪽 둥근 세포층 (도형 + 핵 한 쌍씩)
      var diagram = svg.parentNode;
      var tl = gsap.timeline({
        scrollTrigger: { trigger: diagram, start: 'top 92%', end: 'center 45%', scrub: 0.8 }
      });
      tl.from(layers, { y: function (i) { return -(7 - i) * 5; }, ease: 'none' }, 0)
        .from(cells, { y: function (i) { return (Math.floor(i / 2) + 1) * 5; }, ease: 'none' }, 0);

      gsap.from($$(':scope > p', diagram), {
        x: -16, opacity: 0, duration: 0.8, ease: ease, stagger: 0.15,
        scrollTrigger: { trigger: diagram, start: 'top 70%', end: 'max', once: true }
      });
    }

    /* 4. 사진 패럴랙스: 프레임 안에서 천천히 */
    $$('.px-frame').forEach(function (frame) {
      var img = $('img', frame);
      gsap.fromTo(img,
        { yPercent: -7, scale: 1.16 },
        { yPercent: 7, ease: 'none',
          scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* 5. 사용감 사진: 아래에서 위로 열리기 */
    var figs = $$('#texture figure');
    gsap.set(figs, { opacity: 0, y: 32 });
    gsap.set($$('#texture figure img'), { clipPath: 'inset(12% 0% 0% 0%)' });
    ScrollTrigger.batch(figs, {
      start: 'top 94%',
      end: 'max',
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 1, ease: ease, stagger: 0.12 });
        gsap.to(batch.map(function (f) { return $('img', f); }), {
          clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power2.out', stagger: 0.12
        });
      }
    });
  });

  /* 레이아웃 높이가 바뀌면 위치 다시 계산 */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); gsap.delayedCall(0.2, revealPassed); });
  ScrollTrigger.addEventListener('scrollEnd', revealPassed);
  $$('details').forEach(function (d) {
    d.addEventListener('toggle', function () { ScrollTrigger.refresh(); });
  });
})();
