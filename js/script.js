document.addEventListener('DOMContentLoaded', () => {
  const navbar = document.getElementById('navbar');
  const addMissingPageBanner = () => {
    const page = window.location.pathname.split('/').pop() || 'index.html';
    if (!navbar || !document.body.classList.contains('site-page') || page === 'index.html' || document.querySelector('.page-title-banner')) return;
    const firstSection = document.querySelector('body.site-page > :is(section.section,main.section)');
    if (!firstSection) return;

    const language = window.JWB_I18N?.language || 'ko';
    const t = key => {
      const value = window.JWB_I18N?.t(key);
      return value != null && value !== key ? value : '';
    };
    const labels = {
      'about.html':['navAbout',{ko:'소개',en:'About',ja:'紹介'}],
      'portfolio.html':['portfolioMenu',{ko:'포트폴리오',en:'Portfolio',ja:'ポートフォリオ'}],
      'skills.html':['expertiseBannerTitle',{ko:'전문 분야',en:'Expertise',ja:'専門分野'}],
      'workspace.html':['workspaceBannerTitle',{ko:'작업 환경',en:'Workspace',ja:'制作環境'}],
      'workflow.html':['workflowBannerTitle',{ko:'작업 과정',en:'Workflow',ja:'制作の流れ'}],
      'notices.html':['noticesMenu',{ko:'공지사항',en:'Notices',ja:'お知らせ'}],
      'resources.html':['resourcesMenu',{ko:'자료실',en:'Resources',ja:'資料室'}],
      'faq.html':['faqMenu',{ko:'자주 묻는 질문',en:'FAQ',ja:'よくある質問'}],
      'website-history.html':['websiteHistoryMenu',{ko:'웹사이트 연혁',en:'Website history',ja:'サイトの更新履歴'}],
      'inquiry-status.html':['inquiryStatusMenu',{ko:'문의 진행 확인',en:'Project status',ja:'お問い合わせ状況'}]
    };
    let [titleKey, titleFallback] = labels[page] || ['',{ko:document.title.split('|')[0].trim(),en:document.title.split('|')[0].trim(),ja:document.title.split('|')[0].trim()}];
    let parentKey = '';
    if (document.body.dataset.portfolioCategoryI18n) {
      titleKey = document.body.dataset.portfolioCategoryI18n; titleFallback = {ko:document.body.dataset.portfolioCategory || '포트폴리오',en:document.body.dataset.portfolioCategory || 'Portfolio',ja:document.body.dataset.portfolioCategory || 'ポートフォリオ'}; parentKey = 'portfolioMenu';
    } else if (document.body.dataset.noticeCategory) {
      const categoryKeys = {'공지사항':'noticeCategoryNotice','업데이트':'noticeCategoryUpdate','작업 소식':'noticeCategoryWork','이벤트':'noticeCategoryEvent','점검 안내':'noticeCategoryMaintenance','기타':'noticeCategoryOther'};
      titleKey = categoryKeys[document.body.dataset.noticeCategory] || 'noticeCategoryOther'; titleFallback = {ko:document.body.dataset.noticeCategory,en:'Notice',ja:'お知らせ'}; parentKey = 'noticesMenu';
    } else if (page === 'inquiry-status.html') parentKey = 'outsourcingMenu';

    const banner = document.createElement('section');
    banner.className = 'generated-page-banner';
    banner.setAttribute('aria-labelledby','generated-page-banner-title');
    banner.innerHTML = '<div class="generated-page-banner-art" aria-hidden="true"><span class="generated-banner-orbit"></span><span class="generated-banner-disc"></span><span class="generated-banner-grid"></span></div><div class="generated-page-banner-inner"><div class="generated-page-banner-page"><h1 id="generated-page-banner-title"></h1><nav class="generated-page-breadcrumb" aria-label="Breadcrumb"><a class="generated-breadcrumb-home" href="index.html" data-i18n="navHome"></a><span aria-hidden="true">›</span><span class="generated-breadcrumb-parent" hidden></span><span class="generated-breadcrumb-current" aria-current="page"></span></nav></div><div class="generated-page-banner-message"><p class="generated-banner-kicker">JWB STUDIO · MOTION &amp; DIGITAL</p><h2 data-i18n="genericBannerHeadline"></h2><p class="generated-banner-description" data-i18n="genericBannerDescription"></p></div></div>';
    const titleNode = banner.querySelector('#generated-page-banner-title');
    const currentNode = banner.querySelector('.generated-breadcrumb-current');
    if (titleKey) { titleNode.dataset.i18n = titleKey; currentNode.dataset.i18n = titleKey; }
    const parent = banner.querySelector('.generated-breadcrumb-parent');
    if (parentKey) { parent.dataset.i18n = parentKey; parent.hidden = false; }
    const refreshBannerLanguage = () => {
      const currentLanguage = window.JWB_I18N?.language || 'ko';
      const translatedTitle = t(titleKey) || titleFallback[currentLanguage] || titleFallback.ko;
      titleNode.textContent = translatedTitle;
      currentNode.textContent = translatedTitle;
      banner.querySelector('.generated-breadcrumb-home').textContent = ({ko:'홈',en:'Home',ja:'ホーム'})[currentLanguage] || '홈';
      if (parentKey) parent.textContent = t(parentKey) || ({portfolioMenu:{ko:'포트폴리오',en:'Portfolio',ja:'ポートフォリオ'},noticesMenu:{ko:'공지사항',en:'Notices',ja:'お知らせ'},outsourcingMenu:{ko:'외주서비스',en:'Outsourcing',ja:'外注サービス'}}[parentKey]?.[currentLanguage] || '');
      banner.querySelector('.generated-page-banner-message h2').textContent = t('genericBannerHeadline') || '움직임으로 브랜드의 가치를 높입니다';
      banner.querySelector('.generated-banner-description').textContent = t('genericBannerDescription') || '모션그래픽 · 3D 비주얼 · 인터랙티브 웹';
    };
    navbar.after(banner);
    refreshBannerLanguage();
    window.addEventListener('jwb:languagechange', refreshBannerLanguage);
  };
  addMissingPageBanner();
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 50);
    }, { passive: true });
  }

  const revealTargets = [...document.querySelectorAll('.fade-up')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach(el => el.classList.add('visible'));
  } else {
    // Follow the reading order with a short, capped stagger so long grids do not feel delayed.
    const siblingGroups = new Map();
    revealTargets.forEach(el => {
      const parent = el.parentElement;
      if (!parent) return;
      if (!siblingGroups.has(parent)) siblingGroups.set(parent, []);
      siblingGroups.get(parent).push(el);
    });
    siblingGroups.forEach(group => group.forEach((el, index) => {
      el.style.setProperty('--stagger-delay', `${Math.min(index * 55, 220)}ms`);
    }));

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });
  revealTargets.forEach(el => observer.observe(el));
  }

  const projectModal = document.getElementById('project-modal');
  const closeProject = () => {
    if (!projectModal) return;
    projectModal.classList.remove('active');
    projectModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    const video = document.getElementById('project-video-wrap');
    if (video) video.innerHTML = '';
    const url = new URL(window.location.href);
    if (url.searchParams.has('work')) { url.searchParams.delete('work'); window.history.replaceState({}, '', url); }
    const pageHeading = document.querySelector('.portfolio-section-head h2')?.textContent.trim() || 'Portfolio';
    const pageTitle = `${pageHeading} | JWB STUDIO`;
    const pageUrl = new URL(window.location.pathname, window.location.origin).href;
    document.title = pageTitle;
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', pageTitle);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', '모션그래픽, 3D 비주얼, 영상 제작과 인터랙티브 웹 포트폴리오');
    document.querySelector('meta[property="og:image"]')?.setAttribute('content', 'https://www.wonbok.kr/img/logo/logo.png');
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', pageUrl);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', pageTitle);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', '모션그래픽, 3D 비주얼, 영상 제작과 인터랙티브 웹 포트폴리오');
    document.querySelector('meta[name="twitter:image"]')?.setAttribute('content', 'https://www.wonbok.kr/img/logo/logo.png');
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', pageUrl);
    window.jwbLastProjectTrigger?.focus?.();
  };
  document.getElementById('project-modal-close')?.addEventListener('click', closeProject);
  window.addEventListener('click', e => {
    if (e.target === projectModal) closeProject();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeProject();
    if (!projectModal?.classList.contains('active') || e.key !== 'Tab') return;
    const focusable = [...projectModal.querySelectorAll('a[href]:not([hidden]),button:not([disabled]):not([hidden]),iframe,video')].filter(el => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0]; const last = focusable[focusable.length - 1];
    if (!projectModal.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  const syncPrintMode = () => document.body.classList.toggle('printing-project', Boolean(projectModal?.classList.contains('active')));
  window.addEventListener('beforeprint', syncPrintMode);
  window.addEventListener('afterprint', () => document.body.classList.remove('printing-project'));
});
document.addEventListener('DOMContentLoaded', () => {
    // 1. 스크롤 진행 바 생성 및 동작
    const progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress-bar';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.prepend(progressBar);

    let scrollFrame = 0;
    let parallaxImages = [...document.querySelectorAll('.portfolio-image-thumb, img[data-scroll-parallax]')];
    window.addEventListener('portfolio:ready', () => { parallaxImages = [...document.querySelectorAll('.portfolio-image-thumb, img[data-scroll-parallax]')]; updateScrollEffects(); });
    const updateScrollEffects = () => {
        if (scrollFrame) return;
        scrollFrame = requestAnimationFrame(() => {
            scrollFrame = 0;
            const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            progressBar.style.transform = `scaleX(${docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0})`;
            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                parallaxImages.forEach(image => {
                    const rect = image.getBoundingClientRect();
                    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
                    const offset = Math.max(-12, Math.min(12, (rect.top + rect.height / 2 - window.innerHeight / 2) * -0.025));
                    image.style.setProperty('--scroll-parallax-y', `${offset.toFixed(1)}px`);
                });
            }
        });
    };
    window.addEventListener('scroll', updateScrollEffects, { passive: true });
    window.addEventListener('resize', updateScrollEffects, { passive: true });
    updateScrollEffects();

    // 2. 커스텀 마우스 커서 동작
    if (window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
        const cursor = document.createElement('div');
        cursor.className = 'custom-cursor';
        document.body.appendChild(cursor);

        window.addEventListener('mousemove', (e) => {
            cursor.style.left = `${e.clientX}px`;
            cursor.style.top = `${e.clientY}px`;
        });

        // 링크나 버튼 호버 시 커서 확대 효과
        document.querySelectorAll('a, button, .work-card').forEach(el => {
            el.addEventListener('mouseenter', () => cursor.classList.add('hovered'));
            el.addEventListener('mouseleave', () => cursor.classList.remove('hovered'));
        });
    }

    // 같은 사이트 안의 페이지 이동에 짧은 페이드 전환을 적용합니다.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.addEventListener('click', event => {
            const link = event.target.closest('a[href]');
            if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (link.target || link.hasAttribute('download') || link.closest('#project-modal, .modal, [role="dialog"]')) return;
            const destination = new URL(link.href, window.location.href);
            if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname && destination.search === window.location.search || destination.hash && destination.pathname === window.location.pathname && destination.search === window.location.search) return;
            event.preventDefault();
            document.body.classList.add('is-page-leaving');
            window.setTimeout(() => { window.location.assign(destination.href); }, 180);
        });
        window.addEventListener('pageshow', () => document.body.classList.remove('is-page-leaving'));
    }

    // 3. 숫자 카운팅 애니메이션 (대상 요소에 클래스 및 data-target 속성 활용 시)
    const counterNodes = new WeakSet();
    const reducedCounterMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const counterObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            runCounter(entry.target);
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.35 }) : null;

    function runCounter(counter) {
        const target = Math.max(0, Number(counter.getAttribute('data-target')) || 0);
        const formatter = new Intl.NumberFormat(document.documentElement.lang || 'ko-KR');
        if (reducedCounterMotion || !target) { counter.textContent = formatter.format(target); return; }
        const duration = 900;
        let startTime = 0;
        const frame = time => {
            if (!startTime) startTime = time;
            const progress = Math.min(1, (time - startTime) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            counter.textContent = formatter.format(Math.round(target * eased));
            if (progress < 1) requestAnimationFrame(frame);
            else counter.textContent = formatter.format(target);
        };
        requestAnimationFrame(frame);
    }

    function observeCounters(root = document) {
        root.querySelectorAll?.('.counter[data-target]').forEach(counter => {
            if (counterNodes.has(counter)) return;
            counterNodes.add(counter);
            if (counterObserver) counterObserver.observe(counter);
            else runCounter(counter);
        });
    }
    observeCounters();
    window.addEventListener('portfolio:ready', () => observeCounters());
});
document.addEventListener('DOMContentLoaded', () => {
    const faqQuestions = document.querySelectorAll('.faq-question');

    faqQuestions.forEach(button => {
        button.addEventListener('click', () => {
            const currentItem = button.parentElement;
            const isActive = currentItem.classList.contains('active');

            // 다른 열려있는 FAQ들을 모두 닫고 싶다면 아래 주석을 해제하세요
            document.querySelectorAll('.faq-item').forEach(item => {
                item.classList.remove('active');
                item.querySelector('.faq-question')?.setAttribute('aria-expanded', 'false');
            });

            // 클릭한 항목이 열려있지 않았다면 열기
            if (!isActive) {
                currentItem.classList.add('active');
                button.setAttribute('aria-expanded', 'true');
            }
        });
    });
});
document.addEventListener('DOMContentLoaded', () => {
    // 데스크톱 환경에서만 마그네틱 효과 적용
    if (window.innerWidth >= 1024) {
        const magneticButtons = document.querySelectorAll('.btn-solid, .btn-outline, .inquiry-btn');

        magneticButtons.forEach(btn => {
            btn.addEventListener('mousemove', (e) => {
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;

                // 마우스 방향으로 살짝 끌려오는 거리 조절 (계수가 클수록 적게 움직임)
                btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
            });

            btn.addEventListener('mouseleave', () => {
                // 마우스가 벗어나면 제자리로 부드럽게 복귀
                btn.style.transform = 'translate(0px, 0px)';
            });
        });
    }
});
document.addEventListener('DOMContentLoaded', () => {
    let itemsPerPage = 6; // 한 번에 보여줄 프로젝트 개수
    let visibleCount = itemsPerPage;

    // Supabase에서 포트폴리오를 받은 뒤 렌더 완료 이벤트로 초기화
    window.addEventListener('portfolio:ready', initLoadMore);

    function initLoadMore() {
        const workCards = document.querySelectorAll('.work-card');
        const loadMoreWrap = document.getElementById('load-more-wrap');
        const btnLoadMore = document.getElementById('btn-load-more');

        if (workCards.length <= itemsPerPage) {
            if (loadMoreWrap) loadMoreWrap.style.display = 'none';
            return;
        }

        // 초기 상태: 지정된 개수만 보여주고 나머지는 숨김
        workCards.forEach((card, index) => {
            if (index >= itemsPerPage) {
                card.classList.add('hidden');
            } else {
                card.classList.remove('hidden');
            }
        });

        if (loadMoreWrap) loadMoreWrap.style.display = 'block';

        // 더보기 버튼 클릭 이벤트
        if (btnLoadMore) {
            btnLoadMore.onclick = () => {
                visibleCount += itemsPerPage;
                let shown = 0;

                workCards.forEach((card, index) => {
                    // 검색어나 필터에 의해 숨겨진 카드가 아닐 경우에만 순차적으로 해제
                    if (index < visibleCount) {
                        card.classList.remove('hidden');
                    }
                });

                // 모든 카드를 다 보여줬다면 더보기 버튼 숨기기
                if (visibleCount >= workCards.length) {
                    loadMoreWrap.style.display = 'none';
                }
            };
        }
    }
});

