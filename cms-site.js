/* DOYEUN KIM / V7 — read published content managed in Pages CMS. */
(() => {
  const $ = (selector) => document.querySelector(selector);
  const make = (tag, className, txt) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (txt !== undefined && txt !== null) el.textContent = String(txt);
    return el;
  };
  const attach = (parent, ...children) => { children.filter(Boolean).forEach(c => parent.appendChild(c)); return parent; };
  const pathname = (str) => {
    if (typeof str !== 'string') return '';
    // Paths from Pages CMS may begin with /images; use relative paths so GitHub Pages repo sites work.
    if (str.startsWith('/images/')) return str.substring(1);
    if (str.startsWith('images/')) return str;
    // Reject arbitrary protocols for content-managed images.
    if (/^https:\/\//i.test(str)) return str;
    return '';
  };
  const imgUrl = (str) => {
    if (typeof str === 'string') return pathname(str);
    if (str && typeof str === 'object') return pathname(str.src || str.path || str.url || '');
    return '';
  };
  const galleryItems = (value) => (Array.isArray(value) ? value : value ? [value] : []).map(imgUrl).filter(Boolean);
  const order = (list) => list.slice().sort((a,b) => Number(a.order ?? 9999)-Number(b.order ?? 9999));
  const link = (type, item) => `${type}.html?id=${encodeURIComponent(item.id)}`;
  const clear = (target) => { while (target.firstChild) target.removeChild(target.firstChild); };
  const message = (target, text) => { clear(target); attach(target, make('p','cms-error',text)); };

  // Preserve V6's gentle image opacity transition and missing-image placeholders.
  function frame(source, label, extraClass='', eager=false) {
    const wrap = make('div', `art-frame ${extraClass}`);
    const placeholder = make('div','placeholder');
    placeholder.setAttribute('aria-hidden','true');
    attach(placeholder, make('span','placeholder-path',source || '이미지 준비 중'));
    wrap.appendChild(placeholder);
    const image = make('img');
    image.alt = label || 'Artwork';
    image.loading = eager ? 'eager' : 'lazy';
    if (eager) image.setAttribute('fetchpriority','high');
    image.setAttribute('data-art-image','');
    const show = () => { if(image.naturalWidth>0) image.classList.add('is-loaded'); };
    image.addEventListener('load',show);
    image.addEventListener('error',() => image.classList.remove('is-loaded'));
    const src = imgUrl(source);
    if (src) image.src = src;
    wrap.appendChild(image);
    if (image.complete) show();
    return wrap;
  }
  function caption(left,right,klass) {
    const div = make('div',klass);
    attach(div,make('span','',left),make('span','',right));
    return div;
  }
  async function load(name) {
    const response = await fetch(`data/${name}.json`);
    if(!response.ok) throw Error(`data/${name}.json (${response.status})`);
    const data = await response.json();
    if(!Array.isArray(data)) throw Error(`${name}.json의 최상위 데이터는 배열이어야 합니다.`);
    const items = data.filter(item => item && item.id && item.title);
    return name === 'works' ? items : order(items);

  }
  function loadError(e) {
    console.error(e);
    return '자료를 불러오지 못했습니다. 파일을 더블클릭한 경우 VS Code의 Live Server로 열어주세요. 인터넷에 공개된 경우 data/ 폴더 업로드 여부를 확인해 주세요.';
  }

  async function home() {
    const cover=$('#home-cover-frame'),captionBox=$('#home-cover-caption'),grid=$('#home-selected-grid');
    if(!cover || !grid) return;
    try {
      const works=await load('works');
      const hero=works.find(w=>w.home_position==='cover') || works[0];
      if(hero){
        const coverImage=frame(hero.image,`${hero.title} by Doyeun Kim`,'home-cover-frame',true);
        coverImage.id='home-cover-frame';
        cover.replaceWith(coverImage);
        clear(captionBox);
        attach(captionBox,make('span','',hero.title),make('span','',hero.year));
      }
      clear(grid);
      works.filter(w=>w.home_position==='selected' && w.id!==(hero && hero.id)).slice(0,2).forEach(w => {
        const article=make('article','home-preview-card');
        const a=make('a');a.href=link('artwork',w);a.setAttribute('aria-label',`View ${w.title}`);
        attach(a,frame(w.image,`${w.title} by Doyeun Kim`),caption(w.title,w.year,'home-preview-caption'));
        attach(article,a);grid.appendChild(article);
      });
    } catch(e){message(cover,loadError(e));}
  }
  async function worksIndex(){
    const grid=$('#works-grid');if(!grid)return;
    try {
      const works=await load('works'); clear(grid);
      if(!works.length) return attach(grid,make('p','cms-empty','등록된 작품이 없습니다.'));

/* Works — year filter */


/* Works — artwork type and year filters */

const savedFilters = new URLSearchParams(window.location.search);

let selectedType = savedFilters.get('type') || 'all';
let selectedYear = savedFilters.get('year') || 'All';

const savedView = savedFilters.get('view') === 'list'
  ? 'list'
  : 'grid';

/* Artwork type filter */

const typeFilter = make('nav', 'works-type-filter');
typeFilter.setAttribute('aria-label', 'Filter artworks by type');

const workTypes = [
  { value: 'all', label: 'All' },
  { value: 'painting', label: 'Paintings' },
  { value: 'paper', label: 'Drawings' }
];

/* Year filter */

const yearFilter = make('nav', 'works-year-filter');
yearFilter.setAttribute('aria-label', 'Filter artworks by year');

const years = [...new Set(
  works.map(w => String(w.year ?? '').trim()).filter(Boolean)
)].sort((a, b) => Number(b) - Number(a));

/* Combine artwork type and year */

/* Update available years by artwork type */

function updateAvailableYears() {

  const filteredWorks = works.filter(w => {

    const type = w.work_type === 'paper'
      ? 'paper'
      : 'painting';

    return selectedType === 'all' ||
           type === selectedType;

  });

  const availableYears = new Set(
    filteredWorks
      .map(w => String(w.year ?? '').trim())
      .filter(Boolean)
  );

  if (
    selectedYear !== 'All' &&
    !availableYears.has(selectedYear)
  ) {
    selectedYear = 'All';
  }

  yearFilter.querySelectorAll('button').forEach(button => {

    button.hidden =
      button.dataset.year !== 'All' &&
      !availableYears.has(button.dataset.year);

  });

}

function applyFilters() {

  grid.dataset.activeType = selectedType;

  updateAvailableYears();

  grid.querySelectorAll('.work-card').forEach(card => {

    const matchesType =
      selectedType === 'all' ||
      card.dataset.workType === selectedType;

    const matchesYear =
      selectedYear === 'All' ||
      card.dataset.year === selectedYear;

    card.hidden = !(matchesType && matchesYear);
  });

  typeFilter.querySelectorAll('button').forEach(button => {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.workType === selectedType)
    );
  });

  yearFilter.querySelectorAll('button').forEach(button => {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.year === selectedYear)
    );
  });
}

/* Create artwork type buttons */

workTypes.forEach(item => {
  const button = make('button', 'works-type-button', item.label);
  button.type = 'button';
  button.dataset.workType = item.value;

  button.addEventListener('click', () => {
    selectedType = item.value;
    applyFilters();
  });

  typeFilter.appendChild(button);
});

/* Create year buttons */

['All', ...years].forEach(year => {
  const button = make('button', 'works-year-button', year);
  button.type = 'button';
  button.dataset.year = year;

  button.addEventListener('click', () => {
    selectedYear = year;
    applyFilters();
  });

  yearFilter.appendChild(button);
});




/* Works — List / Grid view switch */

const viewSwitch = make('div', 'works-view-switch');
viewSwitch.setAttribute('role', 'group');
viewSwitch.setAttribute('aria-label', 'Artwork view');

function setView(view) {
  grid.classList.toggle('is-grid-view', view === 'grid');

  viewSwitch.querySelectorAll('button').forEach(button => {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.view === view)
    );
  });
}

[
  { value: 'grid', label: 'Grid' },
  { value: 'list', label: 'List' }
].forEach(item => {
  const button = make('button', 'works-view-button', item.label);
  button.type = 'button';
  button.dataset.view = item.value;
  button.addEventListener('click', () => setView(item.value));
  viewSwitch.appendChild(button);
});


const heading = $('.works-heading');

if (heading) {

  heading.querySelector('.works-controls')?.remove();
  heading.querySelector('.works-year-filter')?.remove();
  heading.querySelector('.works-type-filter')?.remove();

  const controls = make('div', 'works-controls');

  controls.append(yearFilter, viewSwitch);

  heading.appendChild(typeFilter);
  heading.appendChild(controls);

}


setView(savedView);

      works.forEach((w,index)=>{
        const article=make('article','work-card');

article.dataset.year = String(w.year ?? '').trim();

article.dataset.workType = w.work_type === 'paper' ? 'paper' : 'painting';
article.dataset.presentation = w.presentation === 'series' ? 'series' : 'single';
article.dataset.workId = w.id;

        const a=make('a','work-link'); a.href=link('artwork',w);a.setAttribute('aria-label',`${w.title} — open artwork page`);

/* Preserve the current Works browsing state */

a.addEventListener('click', () => {

  const params = new URLSearchParams();

  params.set('type', selectedType);
  params.set('year', selectedYear);

  params.set(
    'view',
    grid.classList.contains('is-grid-view') ? 'grid' : 'list'
  );

  params.set('work', w.id);

  params.set(
    'offset',
    String(Math.round(article.getBoundingClientRect().top))
  );

  const returnUrl = 'works.html?' + params.toString();

  const detailUrl = new URL(
    link('artwork', w),
    window.location.href
  );

  detailUrl.searchParams.set('return', returnUrl);

  a.href = detailUrl.href;

  if (window.history.replaceState) {
    window.history.replaceState(null, '', returnUrl);
  }

});

       attach(
        a,
        frame(
          w.image,
          `${w.title} (${w.year}) by Doyeun Kim`,
          '',
          index < 2
        ),
        caption(w.title, w.year, 'work-caption')
      );
       attach(article,a);grid.appendChild(article);
      });
      applyFilters();

/* Restore the previous artwork position */

const savedWork = savedFilters.get('work');
const savedOffset = Number(savedFilters.get('offset') || 0);

if (savedWork) {

  const visibleCards = Array.from(
    grid.querySelectorAll('.work-card:not([hidden])')
  );

  const targetIndex = visibleCards.findIndex(
    card => card.dataset.workId === savedWork
  );

  if (targetIndex >= 0) {

    const previousCard = visibleCards[targetIndex];

    const images = visibleCards
      .slice(0, targetIndex + 1)
      .flatMap(card => Array.from(card.querySelectorAll('img')));

    images.forEach(img => {
      img.loading = 'eager';
    });

    const restorePosition = () => {

      const top =
        window.scrollY +
        previousCard.getBoundingClientRect().top -
        savedOffset;

      window.scrollTo({
        top: Math.max(0, top),
        behavior: 'instant'
      });

    };

    requestAnimationFrame(restorePosition);

    Promise.allSettled(
      images.map(img => img.decode())
    ).then(() => {
      requestAnimationFrame(restorePosition);
    });

  }

}

    }catch(e){message(grid,loadError(e));}
  }
  async function exhibitionsIndex(){
    const list=$('#exhibition-list');if(!list)return;
    try {
      const items=await load('exhibitions');clear(list);
      if(!items.length) return attach(list,make('p','cms-empty','등록된 전시가 없습니다.'));
      items.forEach((x, index)=>{
        const article=make('article','exhibition-feature');
        const a=make('a','exhibition-feature-link');a.href=link('exhibition',x);a.setAttribute('aria-label',`View ${x.title} exhibition page`);
        attach(a,frame(x.image,`Installation view, ${x.title}`,'exhibition-feature-frame', index === 0),caption(x.title,`${x.year} · ${x.venue || ''}${x.city ? ', '+x.city : ''}`,'exhibition-feature-caption'));
        attach(article,a);list.appendChild(article);
      });
    }catch(e){message(list,loadError(e));}
  }
  function backline(href,text,tag){
    const bar=make('div','detail-topline'); const a=make('a','',text);a.href=href;
    attach(bar,a,make('span','',tag));return bar;
  }
  function imageGallery(target,title,photos,label){
    if(!photos.length)return;
    const section=make('section','cms-gallery-section');const head=make('h2','',title);const list=make('div','cms-gallery-list');
    photos.forEach((src,i)=>{
      const fig=make('figure','cms-gallery-figure');const img=make('img');img.src=src;img.alt=`${label} ${i+1}`;img.loading = i < 2 ? 'eager' : 'lazy';

      // Omit missing optional photos instead of leaving blank gaps.
      img.addEventListener('error',()=>fig.remove());
      attach(fig,img);list.appendChild(fig);
    });
    attach(section,head,list);target.appendChild(section);
  }
  function bottomNav(parent,items,i,type,indexLabel){
    const nav=make('nav','detail-bottom-nav cms-detail-nav'); nav.setAttribute('aria-label',`Browse ${type}s`);
    const previous=items[(i-1+items.length)%items.length];
    const next=items[(i+1)%items.length];
    const prevLink=make('a','',`← Previous ${type}`);prevLink.href=link(type,previous);
    const mid=make('a','',`All ${indexLabel}`);mid.href=`${indexLabel.toLowerCase()}.html`;
    const nextLink=make('a','',`Next ${type} →`);nextLink.href=link(type,next);
    if(items.length===1)attach(nav,mid);
    else attach(nav,prevLink,mid,nextLink);
    parent.appendChild(nav);
  }
  async function artworkDetail(){
    const target=$('#work-detail');if(!target)return;
    try {
      const list=await load('works');const key=new URLSearchParams(window.location.search).get('id');const i=list.findIndex(w=>w.id===key);
      if(i<0){return message(target,'해당 작품을 찾을 수 없습니다. Works에서 다시 선택해 주세요.');}
      const item=list[i];document.title=`${item.title} — DOYEUN KIM`;
      clear(target);
      target.dataset.workType =
      item.work_type === 'paper' ? 'paper' : 'painting';

      const categoryLabel = item.work_type === 'paper'
      ? 'Drawings'
      : 'Painting';
     
const requestedReturn = new URLSearchParams(
  window.location.search
).get('return');

const returnUrl =
  requestedReturn && requestedReturn.startsWith('works.html?')
    ? requestedReturn
    : 'works.html';

target.appendChild(
  backline(
    returnUrl,
    '← Back to Works',
    `${item.year} / ${categoryLabel}`
  )
);


      const fig=make('figure','detail-main-image');
      fig.appendChild(frame(item.image,`${item.title} by Doyeun Kim`,'detail-art-frame',true));target.appendChild(fig);
      const info=make('section','detail-information');info.setAttribute('aria-label','Artwork information');
      const h=make('div');attach(h,make('h1','',item.title));
      const facts=make('div','detail-facts');
      [item.material,item.size,item.year].filter(Boolean).forEach(t=>facts.appendChild(make('p','',t)));
      if(item.description) facts.appendChild(make('p','cms-description',item.description));
      attach(info,h,facts);target.appendChild(info);

/* Series artwork gallery */

if (item.presentation === 'series') {

  target.dataset.presentation = 'series';

  const seriesPhotos = galleryItems(item.series_images);

  if (item.work_type === 'paper') {

    const photos = [...new Set([
      imgUrl(item.image),
      ...seriesPhotos
    ].filter(Boolean))];

    if (photos.length) {

      fig.classList.add('series-carousel');

      clear(fig);

      const stage = make('div', 'series-stage');

      const mainImage = make('img', 'series-main-image');
      mainImage.loading = 'eager';

      const prev = make('button', 'series-arrow series-prev', '‹');
      const next = make('button', 'series-arrow series-next', '›');

      prev.type = 'button';
      next.type = 'button';

      prev.setAttribute('aria-label', 'Previous image');
      next.setAttribute('aria-label', 'Next image');

      const counter = make('div', 'series-counter');

      counter.setAttribute('aria-live', 'polite');

      const thumbnails = make('div', 'series-thumbnails');

      thumbnails.setAttribute('role', 'group');
      thumbnails.setAttribute('aria-label', 'Select artwork image');

      let current = 0;

      function showImage(index, scrollThumbnail = true) {

        current = (index + photos.length) % photos.length;

        mainImage.src = photos[current];

        mainImage.alt =
          `${item.title} — image ${current + 1}`;

        counter.textContent =
          `${String(current + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;

        Array.from(thumbnails.children).forEach((button, n) => {

          button.classList.toggle('is-active', n === current);

          button.setAttribute(
            'aria-pressed',
            String(n === current)
          );

        });

        const selected = thumbnails.children[current];

        if (selected && scrollThumbnail) {

          thumbnails.scrollTo({
            left: selected.offsetLeft -
              thumbnails.offsetLeft -
              (thumbnails.clientWidth - selected.clientWidth) / 2,
            behavior: 'smooth'
          });

        }

      }

      photos.forEach((src, index) => {

        const button = make('button', 'series-thumbnail');

        button.type = 'button';

        button.setAttribute(
          'aria-label',
          `View image ${index + 1}`
        );

        const thumb = make('img');

        thumb.src = src;
        thumb.alt = '';
        thumb.loading = 'lazy';
        thumb.style.pointerEvents = 'none';

        button.appendChild(thumb);
        
        button.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          showImage(index);
        });

        thumbnails.appendChild(button);

      });

      prev.addEventListener('click', () => {
        showImage(current - 1);
      });

      next.addEventListener('click', () => {
        showImage(current + 1);
      });

      /* Keyboard navigation */

      fig.tabIndex = 0;

      fig.addEventListener('keydown', event => {

        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          showImage(current - 1);
        }

        if (event.key === 'ArrowRight') {
          event.preventDefault();
          showImage(current + 1);
        }

      });

      /* Mobile swipe */

      let startX = 0;
      let startY = 0;

      stage.addEventListener('touchstart', event => {

        startX = event.changedTouches[0].clientX;
        startY = event.changedTouches[0].clientY;

      }, { passive: true });

      stage.addEventListener('touchend', event => {

        const dx = event.changedTouches[0].clientX - startX;
        const dy = event.changedTouches[0].clientY - startY;

        if (Math.abs(dx) > 45 &&
            Math.abs(dx) > Math.abs(dy) * 1.3) {

          showImage(current + (dx < 0 ? 1 : -1));

        }

      }, { passive: true });

      attach(stage, mainImage, prev, next);

      attach(fig, stage, counter, thumbnails);

      if (photos.length === 1) {

        prev.hidden = true;
        next.hidden = true;
        counter.hidden = true;
        thumbnails.hidden = true;

      }

      showImage(0, false);

    }

  } else if (seriesPhotos.length) {

    imageGallery(
      target,
      'Series',
      seriesPhotos,
      `${item.title} — work`
    );

    target.lastElementChild.classList.add('cms-series-gallery');

  }

}


      imageGallery(target,'Details',galleryItems(item.detail_images),`${item.title} — detail view`);
      imageGallery(target,'Process',galleryItems(item.process_images),`${item.title} — process photograph`);
      bottomNav(target,list,i,'artwork','Works');

/* Preserve the Works return state across artwork pages */

target.querySelectorAll('.cms-detail-nav a').forEach(anchor => {

  const url = new URL(anchor.href, window.location.href);

  if (url.pathname.endsWith('/works.html')) {

    anchor.href = returnUrl;
    anchor.textContent = 'Back to Works';

  } else if (
    url.pathname.endsWith('/artwork.html') &&
    returnUrl !== 'works.html'
  ) {

    url.searchParams.set('return', returnUrl);
    anchor.href = url.href;

  }

});

    }catch(e){message(target,loadError(e));}
  }
  async function exhibitionDetail(){
    const target=$('#exhibition-detail');if(!target)return;
    try {
      const list=await load('exhibitions');const key=new URLSearchParams(window.location.search).get('id');const i=list.findIndex(x=>x.id===key);
      if(i<0){return message(target,'해당 전시를 찾을 수 없습니다. Exhibitions에서 다시 선택해 주세요.');}
      const item=list[i];document.title=`${item.title} — DOYEUN KIM`;clear(target);
      target.appendChild(backline('exhibitions.html','← All Exhibitions',`${item.year} / ${item.kind || 'Exhibition'}`));
      const fig=make('figure','exhibition-detail-cover');fig.appendChild(frame(item.image,`Installation view, ${item.title}`,'exhibition-detail-frame',true));target.appendChild(fig);
      const info=make('section','exhibition-detail-information');info.setAttribute('aria-label','Exhibition information');
      const main=make('div');attach(main,make('h1','',item.title),make('p','exhibition-type',item.kind));
      const listFacts=make('dl','exhibition-details-list');
      [['Dates',item.dates],['Venue',`${item.venue||''}${item.city?', '+item.city:''}`],['Year',item.year]].forEach(([label,value])=>{
        const row=make('div');attach(row,make('dt','',label),make('dd','',value));listFacts.appendChild(row);
      });
      attach(info,main,listFacts);target.appendChild(info);
      if(item.description){
        const about=make('section','exhibition-about');
        attach(about,make('h2','','About the exhibition'),make('p','cms-description',item.description));
        target.appendChild(about);
      }
      
/* Installation views */
imageGallery(
  target,
  'Installation views',
  galleryItems(item.gallery),
  `${item.title} — installation view`
);

/* Exhibition poster */
const posterSrc = imgUrl(item.poster);

if (posterSrc) {
  const poster = make('figure', 'exhibition-poster');
  const img = make('img');

  img.src = posterSrc;
  img.alt = `${item.title} — exhibition poster`;
  img.loading = 'lazy';

  img.addEventListener('error', () => poster.remove());

  poster.appendChild(img);
  target.appendChild(poster);
}

/* Exhibition credits — always after the poster */
const credits = make('div', 'exhibition-credits');

const photographer = String(item.photo_credit || '').trim();

if (photographer) {
  credits.appendChild(
    make('p', '', `Installation photography: ${photographer}`)
  );
}

/* Optional additional credits */
if (Array.isArray(item.additional_credits)) {
  item.additional_credits.forEach(entry => {
    const role = String(entry?.role || '').trim();
    const name = String(entry?.name || '').trim();

    if (role && name) {
      credits.appendChild(
        make('p', '', `${role}: ${name}`)
      );
    }
  });
}

if (credits.children.length > 0) {
  target.appendChild(credits);
}

/* Previous / Next exhibition */
bottomNav(target, list, i, 'exhibition', 'Exhibitions');
    }catch(e){message(target,loadError(e));}
  }
  home(); worksIndex(); exhibitionsIndex(); artworkDetail(); exhibitionDetail();
})();
