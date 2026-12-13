
/* Works detail — image lightbox */

(() => {

  const root = document.getElementById('work-detail');
  if (!root) return;

  const imageSelector = '.detail-main-image img, .cms-gallery-list img';

  const dialog = document.createElement('dialog');
  dialog.className = 'artwork-lightbox';
  dialog.setAttribute('aria-label', 'Artwork image viewer');

  const largeImage = document.createElement('img');
  largeImage.className = 'artwork-lightbox-image';
  largeImage.alt = '';

  function control(className, label, symbol) {

    const button = document.createElement('button');

    button.type = 'button';
    button.className = `artwork-lightbox-control ${className}`;
    button.setAttribute('aria-label', label);
    button.textContent = symbol;

    return button;

  }

  const closeButton = control(
    'artwork-lightbox-close',
    'Close image',
    '×'
  );

  const previousButton = control(
    'artwork-lightbox-prev',
    'Previous image',
    '‹'
  );

  const nextButton = control(
    'artwork-lightbox-next',
    'Next image',
    '›'
  );

  const count = document.createElement('span');
  count.className = 'artwork-lightbox-count';

  dialog.append(
    largeImage,
    closeButton,
    previousButton,
    nextButton,
    count
  );

  document.body.appendChild(dialog);

  let images = [];
  let current = 0;
  let opener = null;
  let previousOverflow = '';
  let touchStartX = null;
  let isSeries = false;


  /* Display selected image */

  function show(index) {

    if (!images.length) return;

    current = (index + images.length) % images.length;

    const selected = images[current];

    largeImage.src = selected.currentSrc || selected.src;
    largeImage.alt = selected.alt || 'Artwork image';

    count.textContent = `${current + 1} / ${images.length}`;

    previousButton.hidden = images.length < 2;
    nextButton.hidden = images.length < 2;

  }


  /* Open image viewer */

  function open(image) {

    if (!image || dialog.open) return;

    if (image.closest('.series-thumbnail')) return;

    if (!image.complete || !image.naturalWidth) return;

    isSeries = image.classList.contains('series-main-image');

    let index = 0;

    if (isSeries) {

      const thumbnails = Array.from(
        root.querySelectorAll('.series-thumbnail img')
      );

      images = thumbnails.map((thumb, n) => ({
        src: thumb.src,
        alt: `Artwork image ${n + 1}`
      }));

      index = thumbnails.findIndex(thumb =>
        thumb.closest('.series-thumbnail')
          ?.classList.contains('is-active')
      );

      if (!images.length) {
        images = [image];
        index = 0;
      }

      if (index < 0) index = 0;

    } else {

      images = Array.from(
        root.querySelectorAll(imageSelector)
      ).filter(img =>
        img.isConnected &&
        img.getAttribute('src') &&
        !img.closest('.series-thumbnail')
      );

      index = images.indexOf(image);

    }

    if (index < 0 || !images.length) return;

    opener = image;

    show(index);

    previousOverflow = document.body.style.overflow;

    dialog.showModal();

    document.body.style.overflow = 'hidden';

    closeButton.focus();

  }


  /* Make artwork images accessible */

  function enhanceImages() {

    root.querySelectorAll(imageSelector).forEach(image => {

      if (image.closest('.series-thumbnail')) {

        image.removeAttribute('tabindex');
        image.removeAttribute('role');
        image.removeAttribute('aria-label');

        return;

      }

      image.tabIndex = 0;

      image.setAttribute('role', 'button');

      image.setAttribute(
        'aria-label',
        `${image.alt || 'Artwork image'} — enlarge`
      );

    });

  }

  new MutationObserver(enhanceImages).observe(root, {
    childList: true,
    subtree: true
  });

  enhanceImages();


  /* Click to enlarge */

  root.addEventListener('click', event => {

    if (event.target.closest('.series-thumbnail')) return;

    const image = event.target.closest(imageSelector);

    if (image) open(image);

  });


  /* Keyboard access */

  root.addEventListener('keydown', event => {

    if (event.target.closest('.series-thumbnail')) return;

    const image = event.target.closest(imageSelector);

    if (image && (event.key === 'Enter' || event.key === ' ')) {

      event.preventDefault();

      open(image);

    }

  });


  /* Lightbox controls */

  closeButton.addEventListener('click', () => dialog.close());

  previousButton.addEventListener('click', () => {
    show(current - 1);
  });

  nextButton.addEventListener('click', () => {
    show(current + 1);
  });


  /* Keyboard navigation */

  dialog.addEventListener('keydown', event => {

    if (event.key === 'ArrowLeft') {

      event.preventDefault();

      show(current - 1);

    } else if (event.key === 'ArrowRight') {

      event.preventDefault();

      show(current + 1);

    }

  });


  /* Close when clicking outside the artwork */

  dialog.addEventListener('click', event => {

    if (event.target === dialog) dialog.close();

  });


  /* Mobile swipe navigation */

  dialog.addEventListener('touchstart', event => {

    touchStartX = event.changedTouches[0]?.screenX ?? null;

  }, { passive: true });

  dialog.addEventListener('touchend', event => {

    if (touchStartX === null || images.length < 2) {

      touchStartX = null;
      return;

    }

    const difference =
      event.changedTouches[0].screenX - touchStartX;

    if (Math.abs(difference) > 50) {

      show(current + (difference < 0 ? 1 : -1));

    }

    touchStartX = null;

  }, { passive: true });


  /* Restore the selected series image after closing */

  dialog.addEventListener('close', () => {

    document.body.style.overflow = previousOverflow;

    largeImage.removeAttribute('src');

    if (isSeries && opener?.isConnected) {

      const thumbnails = root.querySelectorAll(
        '.series-thumbnail'
      );

      if (thumbnails[current]) {

        thumbnails[current].click();

      }

    }

    if (opener?.isConnected) {

      opener.focus({ preventScroll: true });

    }

    isSeries = false;

  });

})();
