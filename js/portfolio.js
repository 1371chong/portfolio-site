/* JWB STUDIO - Supabase portfolio records */
let portfolioData = [];
let activePortfolioCategory = new URLSearchParams(window.location.search).get('category') || document.body.dataset.portfolioCategory || 'all';
let activePortfolioKeyword = '';
let activePortfolioSort = 'newest';
let activePortfolioYear = 'all';
let activeFavoritesOnly = false;
const PORTFOLIO_FAVORITES_KEY = 'jwb-portfolio-favorites';
const portfolioFavorites = new Set((() => {
  try { return JSON.parse(localStorage.getItem(PORTFOLIO_FAVORITES_KEY) || '[]').map(String); }
  catch { return []; }
})());
const categoryLabels = {
  '2d': '모션그래픽', motion: '모션그래픽', '3d': '3D 비주얼',
  typography: '타이포그래픽', poster: '포스터 디자인', 'variety-poster': '예능 포스터',
  advertising: '광고영상', 'web-variety': '웹예능',
  'youtube-promo': '유튜브 홍보영상', other: '기타', web: '웹사이트', bot: '자동화·봇'
};
const categoryDatabaseValues = {
  '모션그래픽': ['2d', 'motion'], '3D 비주얼': ['3d'], '타이포그래픽': ['typography'],
  '포스터 디자인': ['poster'], '예능 포스터': ['variety-poster'], '광고영상': ['advertising'],
  '웹예능': ['web-variety'], '유튜브 홍보영상': ['youtube-promo'], '웹사이트': ['web'],
  '자동화·봇': ['bot'], '기타': ['other']
};
const englishCategoryLabels = {
  '모션그래픽':'Motion Graphics', '3D 비주얼':'3D Visual', '타이포그래픽':'Typography',
  '포스터 디자인':'Poster Design', '예능 포스터':'Entertainment Poster',
  '광고영상':'Advertising', '웹예능':'Web Variety', '유튜브 홍보영상':'YouTube Promo',
  '기타':'Other', '웹사이트':'Web', '자동화·봇':'Automation'
};
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const normalizeSearch = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
function categoryTone(label) {
  const value = String(label || '').toLocaleLowerCase();
  if (value.includes('3d')) return 'three-d';
  if (value.includes('예능') && value.includes('포스터')) return 'variety-poster';
  if (value.includes('포스터')) return 'poster';
  if (value.includes('광고') || value.includes('ad') || value.includes('promo')) return 'campaign';
  if (value.includes('모션') || value.includes('motion') || value.includes('video') || value.includes('영상')) return 'motion';
  if (value.includes('타이포') || value.includes('type')) return 'type';
  if (value.includes('web') || value.includes('웹') || value.includes('자동화') || value.includes('bot')) return 'digital';
  if (value.includes('예능')) return 'digital';
  return 'other';
}

function sortedPortfolioItems() {
  const items = [...portfolioData];
  if (activePortfolioSort === 'views') return items.sort((a, b) => Number(b.view_count || 0) - Number(a.view_count || 0) || String(b.id).localeCompare(String(a.id)));
  if (activePortfolioSort === 'title') return items.sort((a, b) => localizedPortfolioValue(a, 'title').localeCompare(localizedPortfolioValue(b, 'title'), window.JWB_I18N?.language || 'ko'));
  return items.sort((a, b) => {
    const aDate = new Date(a.created_at || a.published_at || 0).getTime() || Number(a.id) || 0;
    const bDate = new Date(b.created_at || b.published_at || 0).getTime() || Number(b.id) || 0;
    return bDate - aDate;
  });
}
function portfolioYear(item) {
  const explicitYear = String(item?.year || item?.project_year || '');
  const period = String(item?.period || '');
  const years = `${explicitYear} ${period}`.match(/(?:19|20)\d{2}/g);
  if (years?.length) return years[years.length - 1];
  const date = new Date(item?.published_at || item?.created_at || '');
  return Number.isNaN(date.getTime()) ? '' : String(date.getFullYear());
}

function syncPortfolioYearFilter() {
  const wrap = document.querySelector('.portfolio-section-head .work-search-wrap');
  if (!wrap) return;
  let select = document.getElementById('portfolio-year');
  if (!select) {
    const label = document.createElement('label');
    label.className = 'sr-only'; label.htmlFor = 'portfolio-year';
    label.textContent = window.JWB_I18N?.t('portfolioYearLabel') || '작업 연도';
    select = document.createElement('select'); select.id = 'portfolio-year'; select.className = 'portfolio-year-select';
    select.setAttribute('aria-label', label.textContent);
    wrap.append(label, select);
    select.addEventListener('change', () => {
      activePortfolioYear = select.value;
      applyPortfolioFilters();
    });
  }
  const allLabel = window.JWB_I18N?.t('yearAll') || '전체 연도';
  const labelText = window.JWB_I18N?.t('portfolioYearLabel') || '작업 연도';
  const years = [...new Set(portfolioData.map(portfolioYear).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  select.replaceChildren(new Option(allLabel, 'all'), ...years.map(year => new Option(year, year)));
  if (activePortfolioYear !== 'all' && !years.includes(activePortfolioYear)) activePortfolioYear = 'all';
  select.value = activePortfolioYear;
  const label = wrap.querySelector('label[for="portfolio-year"]');
  if (label) label.textContent = labelText;
  select.setAttribute('aria-label', labelText);
}
const localizedPortfolioValue = (item, field) => {
  const language = window.JWB_I18N?.language || 'ko';
  return item?.[`${field}_${language}`] || (language === 'ja' ? item?.[`${field}_en`] : '') || item?.[field] || '';
};

function getYouTubeId(url) {
  if (!url) return '';
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : '';
}

function youtubeThumb(url) {
  const id = getYouTubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '';
}

function youtubeEmbed(url) {
  const id = getYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&autoplay=1` : '';
}

function publicMediaUrl(path) {
  const config = window.JWB_SUPABASE_CONFIG;
  return path && config?.url ? `${config.url.replace(/\/$/, '')}/storage/v1/object/public/portfolio-assets/${encodeURIComponent(path)}` : '';
}

function driveThumbnailUrl(fileId) {
  return fileId ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1200` : '';
}

let portfolioPreviewDialog;
let portfolioPreviewTrigger = null;
let activePreviewItem = null;

function previewLabels() {
  const language = window.JWB_I18N?.language || 'ko';
  return language === 'en'
    ? { preview: 'Quick preview', close: 'Close preview', details: 'View project details', media: 'Project preview' }
    : language === 'ja'
      ? { preview: 'プレビュー', close: 'プレビューを閉じる', details: '詳細を見る', media: '作品プレビュー' }
      : { preview: '미리보기', close: '미리보기 닫기', details: '상세 보기', media: '작품 미리보기' };
}

function ensurePortfolioPreviewDialog() {
  if (portfolioPreviewDialog) return portfolioPreviewDialog;
  const dialog = document.createElement('dialog');
  dialog.className = 'portfolio-preview-dialog';
  dialog.setAttribute('aria-labelledby', 'portfolio-preview-title');
  dialog.innerHTML = '<div class="portfolio-preview-window"><div class="portfolio-preview-titlebar"><span class="portfolio-preview-window-mark" aria-hidden="true">J</span><span class="portfolio-preview-window-label">JWB STUDIO · PREVIEW</span><button type="button" class="portfolio-preview-close" aria-label="미리보기 닫기">×</button></div><div class="portfolio-preview-content"><div class="portfolio-preview-media"></div><div class="portfolio-preview-copy"><span class="portfolio-preview-category"></span><h2 id="portfolio-preview-title"></h2><p class="portfolio-preview-description"></p><a href="#" class="portfolio-preview-details"></a></div></div></div>';
  document.body.append(dialog);
  dialog.querySelector('.portfolio-preview-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    dialog.querySelector('.portfolio-preview-media').replaceChildren();
    activePreviewItem = null;
    document.body.classList.remove('portfolio-preview-open');
    if (portfolioPreviewTrigger?.isConnected) portfolioPreviewTrigger.focus();
    portfolioPreviewTrigger = null;
  });
  dialog.querySelector('.portfolio-preview-details').addEventListener('click', event => {
    event.preventDefault();
    if (!activePreviewItem) return;
    const id = Number(activePreviewItem.id);
    const trigger = portfolioPreviewTrigger;
    portfolioPreviewTrigger = null;
    dialog.close();
    trigger?.focus();
    openProject(id);
  });
  portfolioPreviewDialog = dialog;
  return dialog;
}

function renderPortfolioPreview(item, trigger = null) {
  if (!item) return;
  const dialog = ensurePortfolioPreviewDialog();
  activePreviewItem = item;
  portfolioPreviewTrigger = trigger || document.activeElement;
  const labels = previewLabels();
  const title = localizedPortfolioValue(item, 'title');
  const description = localizedPortfolioValue(item, 'description');
  const category = window.JWB_I18N?.category(item.categoryLabel) || item.categoryLabel;
  const mediaRoot = dialog.querySelector('.portfolio-preview-media');
  mediaRoot.replaceChildren();
  const assetUrl = publicMediaUrl(item.media_path);
  const poster = driveThumbnailUrl(item.thumb_drive_file_id)
    || (item.media_type === 'image' && assetUrl ? assetUrl : '')
    || youtubeThumb(item.youtube)
    || (item.drive_file_id ? driveThumbnailUrl(item.drive_file_id) : '');
  if (item.media_type === 'video' && assetUrl) {
    const video = document.createElement('video');
    video.src = assetUrl; video.controls = true; video.playsInline = true; video.preload = 'metadata';
    if (poster) video.poster = poster;
    mediaRoot.append(video);
  } else if (item.drive_file_id && !categoryTone(item.categoryLabel).includes('poster')) {
    const frame = document.createElement('iframe');
    frame.src = `https://drive.google.com/file/d/${encodeURIComponent(item.drive_file_id)}/preview`;
    frame.title = `${title} ${labels.media}`; frame.allow = 'autoplay; fullscreen'; frame.allowFullscreen = true; frame.loading = 'lazy';
    mediaRoot.append(frame);
  } else if (getYouTubeId(item.youtube)) {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube.com/embed/${getYouTubeId(item.youtube)}?rel=0&modestbranding=1`;
    frame.title = `${title} ${labels.media}`; frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'; frame.allowFullscreen = true; frame.loading = 'lazy';
    mediaRoot.append(frame);
  } else if (poster) {
    const image = document.createElement('img'); image.src = poster; image.alt = `${title} ${labels.media}`; image.loading = 'eager'; image.decoding = 'async';
    mediaRoot.append(image);
  } else {
    const fallback = document.createElement('div'); fallback.className = 'portfolio-preview-fallback'; fallback.textContent = 'JWB STUDIO';
    mediaRoot.append(fallback);
  }
  dialog.querySelector('.portfolio-preview-category').textContent = category;
  dialog.querySelector('#portfolio-preview-title').textContent = title;
  dialog.querySelector('.portfolio-preview-description').textContent = description || '';
  dialog.querySelector('.portfolio-preview-details').textContent = labels.details;
  dialog.querySelector('.portfolio-preview-close').setAttribute('aria-label', labels.close);
  if (!dialog.open) {
    dialog.showModal();
    document.body.classList.add('portfolio-preview-open');
    dialog.querySelector('.portfolio-preview-close').focus();
  }
}

function applyPortfolioFilters() {
  const cards = [...document.querySelectorAll('.work-card')];
  let visibleCount = 0;
  cards.forEach(card => {
    const matchesCategory = activePortfolioCategory === 'all' || card.dataset.category === activePortfolioCategory;
    const matchesKeyword = !activePortfolioKeyword || normalizeSearch(card.dataset.search).includes(normalizeSearch(activePortfolioKeyword));
    const matchesYear = activePortfolioYear === 'all' || card.dataset.year === activePortfolioYear;
    const matchesFavorite = !activeFavoritesOnly || portfolioFavorites.has(String(card.dataset.id));
    const visible = matchesCategory && matchesKeyword && matchesYear && matchesFavorite;
    card.style.display = visible ? '' : 'none';
    if (visible) visibleCount++;
  });
  const empty = document.getElementById('portfolio-empty');
  if (empty) {
    empty.hidden = visibleCount > 0 || cards.length === 0;
    if (visibleCount === 0 && activeFavoritesOnly) empty.textContent = window.JWB_I18N?.t('favoritesEmpty') || '저장한 즐겨찾기가 없습니다.';
    else if (window.JWB_I18N) empty.textContent = window.JWB_I18N.t('emptySearch');
  }
  const summary = document.getElementById('portfolio-result-summary');
  if (summary) {
    const language = window.JWB_I18N?.language || 'ko';
    summary.textContent = language === 'en'
      ? `${visibleCount} of ${cards.length} projects`
      : language === 'ja' ? `${cards.length}件中 ${visibleCount}件を表示`
      : `전체 ${cards.length}개 중 ${visibleCount}개 작품`;
  }
}

function renderPortfolio() {
  const grid = document.getElementById('work-grid');
  const filters = document.getElementById('work-filters');
  if (!grid || !filters) return;
  if (!portfolioData.length) {
    filters.replaceChildren();
    grid.innerHTML = '<p class="body-text">등록된 작품이 없습니다. 관리자 페이지에서 작품을 등록해 주세요.</p>';
    window.dispatchEvent(new Event('portfolio:ready'));
    return;
  }

  const categories = [
    { key: 'all', label: '전체', count: portfolioData.length },
    ...Array.from(new Set(portfolioData.map(p => p.categoryLabel))).map(label => ({
      key: label, label, count: portfolioData.filter(item => item.categoryLabel === label).length
    }))
  ];
  syncPortfolioYearFilter();
  if (!categories.some(category => category.key === activePortfolioCategory) && !document.body.dataset.portfolioCategory) activePortfolioCategory = 'all';

  filters.innerHTML = categories.map((c,i) =>
    `<button type="button" class="filter-btn${c.key === activePortfolioCategory ? ' active' : ''}" data-category-tone="${categoryTone(c.label)}" data-filter="${escapeHtml(c.key)}" aria-pressed="${c.key === activePortfolioCategory}"><span class="filter-label">${escapeHtml(window.JWB_I18N?.category(c.label) || c.label)}</span><span class="filter-count counter" data-target="${c.count}" aria-label="${c.count}">0</span></button>`
  ).join('');
  const favoritesFilter = document.createElement('button');
  favoritesFilter.type = 'button'; favoritesFilter.className = `favorites-filter-btn${activeFavoritesOnly ? ' active' : ''}`;
  favoritesFilter.setAttribute('aria-pressed', String(activeFavoritesOnly));
  favoritesFilter.innerHTML = `<span aria-hidden="true">♥</span> <span class="favorites-filter-label"></span><span class="filter-count">${portfolioFavorites.size}</span>`;
  filters.append(favoritesFilter);
  const updateFavoritesFilterLabel = () => {
    const label = favoritesFilter.querySelector('.favorites-filter-label');
    if (label) label.textContent = window.JWB_I18N?.t(activeFavoritesOnly ? 'favoritesOnlyOn' : 'favoritesOnly') || '즐겨찾기만';
  };
  updateFavoritesFilterLabel();
  favoritesFilter.addEventListener('click', () => {
    activeFavoritesOnly = !activeFavoritesOnly;
    favoritesFilter.classList.toggle('active', activeFavoritesOnly);
    favoritesFilter.setAttribute('aria-pressed', String(activeFavoritesOnly));
    updateFavoritesFilterLabel();
    applyPortfolioFilters();
  });

  grid.innerHTML = sortedPortfolioItems().map(p => {
    const tags = Array.isArray(localizedPortfolioValue(p, 'tags')) ? localizedPortfolioValue(p, 'tags').filter(tag => typeof tag === 'string' && tag.trim()) : [];
    const title = localizedPortfolioValue(p, 'title');
    const year = portfolioYear(p);
    const description = localizedPortfolioValue(p, 'description');
    const tagMarkup = tags.map(tag => `<span class="portfolio-tag">${escapeHtml(tag)}</span>`).join('');
    const imageUrl = driveThumbnailUrl(p.thumb_drive_file_id)
      || (p.media_type === 'image' && p.media_path ? publicMediaUrl(p.media_path) : '')
      || youtubeThumb(p.youtube)
      || (p.drive_file_id ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(p.drive_file_id)}&sz=w640` : '');
    const hasVideo = Boolean(p.drive_file_id || (p.media_type === 'video' && p.media_path) || getYouTubeId(p.youtube));
    const posterWork = categoryTone(p.categoryLabel).includes('poster');
    return `
      <article class="work-card fade-up${posterWork ? ' is-poster-work' : ''}" data-category-tone="${categoryTone(p.categoryLabel)}" data-category="${escapeHtml(p.categoryLabel)}" data-year="${escapeHtml(year)}" data-search="${escapeHtml(`${p.title} ${p.title_en || ''} ${p.title_ja || ''} ${p.categoryLabel} ${englishCategoryLabels[p.categoryLabel] || ''} ${tags.join(' ')} ${(p.tags_en || []).join?.(' ') || ''} ${(p.tags_ja || []).join?.(' ') || ''} ${p.description || ''} ${p.description_en || ''} ${p.description_ja || ''} ${p.period || ''} ${localizedPortfolioValue(p, 'role')} ${p.role_en || ''} ${p.role_ja || ''} ${p.tools || ''} ${p.tools_en || ''} ${p.tools_ja || ''} ${p.objective || ''} ${p.objective_en || ''} ${p.objective_ja || ''} ${p.process || ''} ${p.process_en || ''} ${p.process_ja || ''} ${p.outcome || ''} ${p.outcome_en || ''} ${p.outcome_ja || ''}`)}" data-id="${Number(p.id)}">
      <a href="?work=${encodeURIComponent(p.id)}#works" class="work-card-link" aria-label="${escapeHtml(title)} ${window.JWB_I18N?.t('projectLink') || '상세 보기'}">
        <div class="thumb youtube-thumb ${hasVideo ? 'video-card-thumb' : ''}">
          ${imageUrl ? `<img class="portfolio-image-thumb" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)} ${posterWork ? 'poster' : hasVideo ? 'video' : 'work'} image" loading="lazy" decoding="async">` : '<span class="portfolio-thumb-fallback" aria-hidden="true">JWB<br>STUDIO</span>'}
          <span class="youtube-play" aria-hidden="true">${hasVideo ? '▶' : '↗'}</span>
        </div>
        <div class="info">
          <div class="work-card-meta"><span class="category" data-category-tone="${categoryTone(p.categoryLabel)}">${escapeHtml(window.JWB_I18N?.category(p.categoryLabel) || p.categoryLabel)}</span>${year ? `<span class="portfolio-year-badge">${escapeHtml(year)}</span>` : ''}</div>
          <h3>${escapeHtml(title)}</h3>
          ${tagMarkup ? `<span class="portfolio-tags">${tagMarkup}</span>` : ''}
          <span class="portfolio-view-count">${window.JWB_I18N?.t('views') || '조회수'} ${Number(p.view_count || 0).toLocaleString('ko-KR')}</span>
          <span class="portfolio-view-link">${window.JWB_I18N?.t('projectLink') || '프로젝트 상세 보기'} <span aria-hidden="true">→</span></span>
        </div>
      </a>
      <button type="button" class="portfolio-preview-button" aria-label="${escapeHtml(title)} ${previewLabels().preview}"><span aria-hidden="true">◉</span><span>${previewLabels().preview}</span></button>
      <button type="button" class="portfolio-favorite-toggle${portfolioFavorites.has(String(p.id)) ? ' is-favorite' : ''}" aria-pressed="${portfolioFavorites.has(String(p.id))}" aria-label="${window.JWB_I18N?.t(portfolioFavorites.has(String(p.id)) ? 'favoriteRemove' : 'favoriteAdd') || (portfolioFavorites.has(String(p.id)) ? '즐겨찾기 해제' : '즐겨찾기 추가')}"><span aria-hidden="true">${portfolioFavorites.has(String(p.id)) ? '♥' : '♡'}</span></button>
      </article>`;
  }).join('');

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.filter-btn').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      activePortfolioCategory = btn.dataset.filter;
      applyPortfolioFilters();
    });
  });
  applyPortfolioFilters();

  document.querySelectorAll('.work-card').forEach(card => {
    card.addEventListener('click', event => {
      if (event.target.closest('.portfolio-favorite-toggle,.portfolio-preview-button')) return;
      event.preventDefault(); openProject(Number(card.dataset.id));
    });
    card.querySelector('.portfolio-preview-button')?.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation();
      const item = portfolioData.find(project => Number(project.id) === Number(card.dataset.id));
      renderPortfolioPreview(item, event.currentTarget);
    });
    card.querySelector('.portfolio-favorite-toggle')?.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation();
      const button = event.currentTarget;
      const id = String(card.dataset.id);
      const isFavorite = portfolioFavorites.has(id);
      if (isFavorite) portfolioFavorites.delete(id); else portfolioFavorites.add(id);
      try { localStorage.setItem(PORTFOLIO_FAVORITES_KEY, JSON.stringify([...portfolioFavorites])); } catch {}
      button.classList.toggle('is-favorite', !isFavorite);
      button.setAttribute('aria-pressed', String(!isFavorite));
      button.setAttribute('aria-label', window.JWB_I18N?.t(!isFavorite ? 'favoriteRemove' : 'favoriteAdd') || (!isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'));
      button.querySelector('span').textContent = !isFavorite ? '♥' : '♡';
      const favoritesFilter = document.querySelector('.favorites-filter-btn .filter-count');
      if (favoritesFilter) favoritesFilter.textContent = portfolioFavorites.size;
      applyPortfolioFilters();
    });
  });

  const canParallax = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canParallax) {
    document.querySelectorAll('#work-grid .work-card').forEach(card => {
      let frame = 0;
      card.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        const bounds = card.getBoundingClientRect();
        const x = ((event.clientX - bounds.left) / bounds.width - .5) * -7;
        const y = ((event.clientY - bounds.top) / bounds.height - .5) * -7;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          card.style.setProperty('--parallax-x', `${x.toFixed(1)}px`);
          card.style.setProperty('--parallax-y', `${y.toFixed(1)}px`);
          card.classList.add('is-parallax-active');
        });
      }, { passive: true });
      card.addEventListener('pointerleave', () => {
        cancelAnimationFrame(frame);
        card.style.removeProperty('--parallax-x');
        card.style.removeProperty('--parallax-y');
        card.classList.remove('is-parallax-active');
      });
    });
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { if(entry.isIntersecting) entry.target.classList.add('visible'); });
  }, {threshold:.1, rootMargin:'0px 0px -80px 0px'});
  document.querySelectorAll('#work-grid .fade-up').forEach(el => observer.observe(el));
  window.dispatchEvent(new Event('portfolio:ready'));
}

function renderProjectDetailSections(project) {
  const labels = window.JWB_I18N?.t('labels') || ['담당 역할', '사용 툴', '목표', '제작 과정', '결과'];
  const briefRoot = document.getElementById('project-brief');
  const storyRoot = document.getElementById('project-story');
  const infoPanel = document.getElementById('project-info-panel');
  const briefHeading = document.getElementById('project-overview-heading');
  const storyHeading = document.getElementById('project-story-heading');
  if (!briefRoot || !storyRoot) return;

  const createDetail = (label, value, className) => {
    const item = document.createElement('article'); item.className = className;
    const heading = document.createElement('strong'); heading.textContent = label;
    const body = document.createElement('p'); body.textContent = value;
    item.append(heading, body);
    return item;
  };
  const brief = [
    [labels[0], localizedPortfolioValue(project, 'role'), 'project-brief-item project-brief-role'],
    [labels[1], localizedPortfolioValue(project, 'tools'), 'project-brief-item project-brief-tools'],
    [labels[2], localizedPortfolioValue(project, 'objective'), 'project-brief-item project-brief-objective']
  ].filter(([, value]) => String(value || '').trim());
  const story = [
    [labels[3], localizedPortfolioValue(project, 'process'), 'project-story-card project-story-process'],
    [labels[4], localizedPortfolioValue(project, 'outcome'), 'project-story-card project-story-outcome']
  ].filter(([, value]) => String(value || '').trim());
  briefRoot.replaceChildren(...brief.map(([label, value, className]) => createDetail(label, value, className)));
  storyRoot.replaceChildren(...story.map(([label, value, className]) => createDetail(label, value, className)));
  briefRoot.hidden = brief.length === 0;
  if (infoPanel) infoPanel.hidden = brief.length === 0;
  storyRoot.hidden = story.length === 0;
  if (briefHeading) briefHeading.hidden = brief.length === 0;
  if (storyHeading) storyHeading.hidden = story.length === 0;
}

function openProject(id) {
  const p = portfolioData.find(item => item.id === id);
  if (!p) return;
  const projectTitle = localizedPortfolioValue(p, 'title');
  const projectDescription = localizedPortfolioValue(p, 'description');
  const counter = window.getJwbSupabase?.();
  if (counter) counter.rpc('increment_portfolio_view', { p_portfolio_id: Number(p.id) }).then(({ data, error }) => {
    if (error || data == null) return;
    p.view_count = Number(data);
    const cardCount = document.querySelector(`.work-card[data-id="${Number(p.id)}"] .portfolio-view-count`);
    if (cardCount) cardCount.textContent = `${window.JWB_I18N?.t('views') || '조회수'} ${p.view_count.toLocaleString('ko-KR')}`;
  }).catch(() => {});
  const modal = document.getElementById('project-modal');
  const posterProject = categoryTone(p.categoryLabel).includes('poster');
  modal.classList.toggle('is-poster-project', posterProject);
  if (!modal.classList.contains('active')) window.jwbLastProjectTrigger = document.activeElement;
  const embed = youtubeEmbed(p.youtube);
  const videoWrap = document.getElementById('project-video-wrap');
  videoWrap.replaceChildren();
  const assetUrl = publicMediaUrl(p.media_path);
  const hasPosterImage = posterProject && (p.thumb_drive_file_id || (assetUrl && p.media_type === 'image'));
  if (hasPosterImage) {
    const image = document.createElement('img'); image.src = driveThumbnailUrl(p.thumb_drive_file_id) || assetUrl; image.alt = `${projectTitle} poster`; image.decoding = 'async'; videoWrap.append(image);
  } else if (p.drive_file_id) {
    const iframe = document.createElement('iframe'); iframe.src = `https://drive.google.com/file/d/${encodeURIComponent(p.drive_file_id)}/preview?autoplay=1`; iframe.title = `${projectTitle} video`;
    iframe.allow = 'autoplay; fullscreen'; iframe.allowFullscreen = true; iframe.loading = 'lazy'; iframe.referrerPolicy = 'strict-origin-when-cross-origin'; videoWrap.append(iframe);
  } else if (assetUrl && p.media_type === 'video') {
    const video = document.createElement('video'); video.src = assetUrl; video.controls = true; video.playsInline = true; video.preload = 'none'; videoWrap.append(video); video.play().catch(() => {});
  } else if (embed) {
    const iframe = document.createElement('iframe'); iframe.src = embed; iframe.title = projectTitle;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true; iframe.loading = 'lazy'; videoWrap.append(iframe);
  } else if (p.thumb_drive_file_id || (assetUrl && p.media_type === 'image')) {
    const image = document.createElement('img'); image.src = driveThumbnailUrl(p.thumb_drive_file_id) || assetUrl; image.alt = `${projectTitle} project image`; image.decoding = 'async'; videoWrap.append(image);
  } else {
    const placeholder = document.createElement('div'); placeholder.className = 'video-placeholder';
    placeholder.textContent = window.JWB_I18N?.t('noMedia') || '등록된 영상이 없습니다.'; videoWrap.append(placeholder);
  }
  document.getElementById('project-category').textContent = window.JWB_I18N?.category(p.categoryLabel) || p.categoryLabel;
  document.getElementById('project-category').dataset.categoryTone = categoryTone(p.categoryLabel);
  document.getElementById('project-title').textContent = projectTitle;
  document.getElementById('project-meta').textContent = p.period || '';
  document.getElementById('project-description').textContent = projectDescription;
  const projectTags = document.getElementById('project-tags');
  const projectTagsData = localizedPortfolioValue(p, 'tags');
  projectTags.replaceChildren(...(Array.isArray(projectTagsData) ? projectTagsData : []).filter(tag => typeof tag === 'string' && tag.trim()).map(tag => {
    const chip = document.createElement('span'); chip.className = 'portfolio-tag'; chip.textContent = tag; return chip;
  }));
  projectTags.hidden = !projectTags.childElementCount;
  renderProjectDetailSections(p);
  const link = document.getElementById('project-youtube');
  link.href = p.drive_file_id ? (p.drive_url || `https://drive.google.com/file/d/${encodeURIComponent(p.drive_file_id)}/view`) : (getYouTubeId(p.youtube) ? p.youtube : '#');
  link.textContent = p.drive_file_id ? (window.JWB_I18N?.t('external') || 'Google Drive에서 보기') : (window.JWB_I18N?.t('youtube') || 'YouTube에서 보기');
  link.hidden = !p.drive_file_id && !getYouTubeId(p.youtube);
  const visibleIds = [...document.querySelectorAll('.work-card')]
    .filter(card => card.style.display !== 'none')
    .map(card => Number(card.dataset.id));
  const navigationIds = visibleIds.includes(Number(p.id)) ? visibleIds : portfolioData.map(item => Number(item.id));
  const projectIndex = navigationIds.indexOf(Number(p.id));
  const previousButton = document.getElementById('project-prev');
  const nextButton = document.getElementById('project-next');
  previousButton.disabled = projectIndex <= 0;
  nextButton.disabled = projectIndex < 0 || projectIndex >= navigationIds.length - 1;
  previousButton.onclick = () => { if (projectIndex > 0) openProject(navigationIds[projectIndex - 1]); };
  nextButton.onclick = () => { if (projectIndex >= 0 && projectIndex < navigationIds.length - 1) openProject(navigationIds[projectIndex + 1]); };
  const shareButton = document.getElementById('project-share');
  if (shareButton) shareButton.onclick = async () => {
    const url = new URL(window.location.href); url.searchParams.set('work', String(p.id)); url.hash = '';
    try { await navigator.clipboard.writeText(url.toString()); shareButton.textContent = window.JWB_I18N?.t('copied') || '링크 복사 완료'; shareButton.dataset.copied = 'true'; }
    catch { window.prompt('프로젝트 공유 링크', url.toString()); }
  };
  const currentUrl = new URL(window.location.href); currentUrl.searchParams.set('work', String(p.id)); currentUrl.hash = '';
  const oldUrl = new URL(window.location.href);
  if (oldUrl.searchParams.get('work') === String(p.id)) window.history.replaceState({}, '', currentUrl);
  else window.history.pushState({ work: p.id }, '', currentUrl);
  document.title = `${projectTitle} | JWB STUDIO`;
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', projectDescription || 'JWB STUDIO portfolio project');
  const shareImage = driveThumbnailUrl(p.thumb_drive_file_id)
    || (p.media_type === 'image' ? assetUrl : youtubeThumb(p.youtube))
    || driveThumbnailUrl(p.drive_file_id);
  document.querySelector('meta[property="og:image"]')?.setAttribute('content', shareImage || 'https://www.wonbok.kr/img/logo/logo.png');
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', currentUrl.toString());
  document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', document.title);
  document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', projectDescription || 'JWB STUDIO portfolio project');
  document.querySelector('meta[name="twitter:image"]')?.setAttribute('content', shareImage || 'https://www.wonbok.kr/img/logo/logo.png');
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', currentUrl.toString());
  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  document.getElementById('project-modal-close')?.focus();
}

window.addEventListener('jwb:languagechange', () => {
  syncPortfolioYearFilter();
  document.querySelectorAll('.portfolio-preview-button').forEach(button => {
    const card = button.closest('.work-card');
    const item = portfolioData.find(project => Number(project.id) === Number(card?.dataset.id));
    const label = previewLabels().preview;
    button.querySelector('span:last-child').textContent = label;
    button.setAttribute('aria-label', `${localizedPortfolioValue(item, 'title')} ${label}`);
  });
  if (portfolioPreviewDialog?.open && activePreviewItem) {
    const labels = previewLabels();
    portfolioPreviewDialog.querySelector('#portfolio-preview-title').textContent = localizedPortfolioValue(activePreviewItem, 'title');
    portfolioPreviewDialog.querySelector('.portfolio-preview-category').textContent = window.JWB_I18N?.category(activePreviewItem.categoryLabel) || activePreviewItem.categoryLabel;
    portfolioPreviewDialog.querySelector('.portfolio-preview-description').textContent = localizedPortfolioValue(activePreviewItem, 'description') || '';
    portfolioPreviewDialog.querySelector('.portfolio-preview-details').textContent = labels.details;
    portfolioPreviewDialog.querySelector('.portfolio-preview-close').setAttribute('aria-label', labels.close);
  }
  const favoritesLabel = document.querySelector('.favorites-filter-label');
  if (favoritesLabel) favoritesLabel.textContent = window.JWB_I18N?.t(activeFavoritesOnly ? 'favoritesOnlyOn' : 'favoritesOnly') || '즐겨찾기만 보기';
  document.querySelectorAll('.portfolio-favorite-toggle').forEach(button => {
    const isFavorite = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-label', window.JWB_I18N?.t(isFavorite ? 'favoriteRemove' : 'favoriteAdd') || (isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'));
  });
  const empty = document.getElementById('portfolio-empty');
  if (empty) empty.textContent = window.JWB_I18N?.t(activeFavoritesOnly ? 'favoritesEmpty' : 'emptySearch') || '검색 결과가 없습니다.';
  document.querySelectorAll('.filter-btn').forEach(button => {
    const key = button.dataset.filter;
    const original = key === 'all' ? '전체' : key;
    const label = button.querySelector('.filter-label');
    if (label) label.textContent = window.JWB_I18N?.category(original) || original;
  });
  document.querySelectorAll('.work-card').forEach(card => {
    const item = portfolioData.find(p => Number(p.id) === Number(card.dataset.id));
    if (!item) return;
    const localizedTitle = localizedPortfolioValue(item, 'title');
    const title = card.querySelector('h3');
    if (title) title.textContent = localizedTitle;
    const category = card.querySelector('.category');
    if (category) {
      category.textContent = window.JWB_I18N?.category(item.categoryLabel) || item.categoryLabel;
      category.dataset.categoryTone = categoryTone(item.categoryLabel);
    }
    const thumb = card.querySelector('.portfolio-image-thumb');
    if (thumb) thumb.alt = `${localizedTitle} project thumbnail`;
    const tagList = card.querySelector('.portfolio-tags');
    const localizedTags = localizedPortfolioValue(item, 'tags');
    if (tagList && Array.isArray(localizedTags)) tagList.replaceChildren(...localizedTags.map(tag => { const chip = document.createElement('span'); chip.className = 'portfolio-tag'; chip.textContent = tag; return chip; }));
    const count = card.querySelector('.portfolio-view-count');
    if (count) count.textContent = `${window.JWB_I18N?.t('views') || '조회수'} ${Number(portfolioData.find(p => Number(p.id) === Number(card.dataset.id))?.view_count || 0).toLocaleString('ko-KR')}`;
    const link = card.querySelector('.portfolio-view-link');
    if (link) link.firstChild.nodeValue = `${window.JWB_I18N?.t('projectLink') || '프로젝트 상세 보기'} `;
  });
  const resultSummary = document.getElementById('portfolio-result-summary');
  if (resultSummary) {
    const cards = [...document.querySelectorAll('.work-card')];
    const visible = cards.filter(card => card.style.display !== 'none').length;
    const language = window.JWB_I18N?.language || 'ko';
    resultSummary.textContent = language === 'en'
      ? `${visible} of ${cards.length} projects`
      : language === 'ja' ? `${cards.length}件中 ${visible}件を表示`
      : `전체 ${cards.length}개 중 ${visible}개 작품`;
  }
  const share = document.getElementById('project-share');
  if (share) { share.dataset.copied = ''; share.textContent = window.JWB_I18N?.t('share') || '프로젝트 공유 링크 복사'; }
  const projectId = Number(new URLSearchParams(location.search).get('work'));
  if (projectId && document.getElementById('project-modal')?.classList.contains('active')) {
    const item = portfolioData.find(p => Number(p.id) === projectId);
    if (item) {
      document.getElementById('project-category').textContent = window.JWB_I18N.category(item.categoryLabel);
      document.getElementById('project-category').dataset.categoryTone = categoryTone(item.categoryLabel);
      document.getElementById('project-title').textContent = localizedPortfolioValue(item, 'title');
      document.getElementById('project-description').textContent = localizedPortfolioValue(item, 'description');
      renderProjectDetailSections(item);
      document.getElementById('project-youtube').textContent = item.drive_file_id ? window.JWB_I18N.t('external') : window.JWB_I18N.t('youtube');
    }
  }
});

document.addEventListener('DOMContentLoaded', renderPortfolio);

document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('work-search-input');
  if (!searchInput) return;
  searchInput.addEventListener('input', () => {
    activePortfolioKeyword = searchInput.value.toLocaleLowerCase().trim();
    applyPortfolioFilters();
  });
});

document.addEventListener('DOMContentLoaded', () => {
  const sortSelect = document.getElementById('portfolio-sort');
  if (!sortSelect) return;
  sortSelect.addEventListener('change', () => {
    activePortfolioSort = sortSelect.value;
    renderPortfolio();
  });
});

document.addEventListener('DOMContentLoaded', async () => {
  if (!window.getJwbSupabase) return;
  const client = window.getJwbSupabase();
  if (!client) { renderPortfolio(); return; }
  let query = client.from('portfolios').select('*').eq('is_published', true);
  const databaseCategories = categoryDatabaseValues[document.body.dataset.portfolioCategory];
  if (databaseCategories?.length) query = query.in('category', databaseCategories);
  const { data, error } = await query.order('id', { ascending: false });
  if (error) { renderPortfolio(); return; }
  portfolioData = (data || []).map(item => ({
    ...item,
    categoryLabel: categoryLabels[String(item.category || '').toLowerCase()] || item.category_label || String(item.category || '').toUpperCase()
  }));
  renderPortfolio();
  const sharedId = new URLSearchParams(window.location.search).get('work');
  if (sharedId) openProject(Number(sharedId));
});

window.addEventListener('popstate', () => {
  const sharedId = new URLSearchParams(window.location.search).get('work');
  if (sharedId) openProject(Number(sharedId));
  else {
    document.getElementById('project-modal')?.classList.remove('active');
    document.getElementById('project-modal')?.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    document.getElementById('project-video-wrap')?.replaceChildren();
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
  }
});
