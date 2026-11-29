(function () {
  const TOTAL_FRAMES = 240;
  const canvas = document.getElementById('animation-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  const images = new Array(TOTAL_FRAMES);
  const loadedFlags = new Array(TOTAL_FRAMES).fill(false);

  let currentFrame = 0;
  let targetFrame = 0;
  let lastDrawnIndex = -1;
  let needsResize = true;

  // Format frame number to 3-digit string (001, 002, ..., 240)
  function getFrameSrc(index) {
    const frameNumber = String(index + 1).padStart(3, '0');
    return `/frames/ezgif-frame-${frameNumber}.jpg`;
  }

  // Adjust canvas buffer resolution with device pixel ratio
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayWidth = window.innerWidth;
    const displayHeight = window.innerHeight;

    const targetWidth = Math.round(displayWidth * dpr);
    const targetHeight = Math.round(displayHeight * dpr);

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }

  // Draw specific frame using object-fit: cover math
  function drawFrame(index) {
    if (canvas.width === 0 || canvas.height === 0) {
      resizeCanvas();
    }

    let img = images[index];

    // If target frame is not loaded yet, find the closest loaded frame to avoid flickering
    if (!loadedFlags[index] || !img || !img.complete || img.naturalWidth === 0) {
      let closestIndex = -1;
      let minDistance = Infinity;

      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (loadedFlags[i] && images[i] && images[i].complete && images[i].naturalWidth > 0) {
          const dist = Math.abs(i - index);
          if (dist < minDistance) {
            minDistance = dist;
            closestIndex = i;
          }
        }
      }

      if (closestIndex !== -1) {
        img = images[closestIndex];
      } else {
        return;
      }
    }

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;

    const canvasRatio = canvasWidth / canvasHeight;
    const imgRatio = imgWidth / imgHeight;

    let drawW, drawH, drawX, drawY;

    if (canvasRatio > imgRatio) {
      drawW = canvasWidth;
      drawH = canvasWidth / imgRatio;
      drawX = 0;
      drawY = (canvasHeight - drawH) / 2;
    } else {
      drawH = canvasHeight;
      drawW = canvasHeight * imgRatio;
      drawX = (canvasWidth - drawW) / 2;
      drawY = 0;
    }

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }

  // Preload images into memory with robust onload binding
  function preloadImages() {
    // 1. Preload first frame immediately to render instant cover
    const firstImg = new Image();
    firstImg.onload = () => {
      images[0] = firstImg;
      loadedFlags[0] = true;
      resizeCanvas();
      drawFrame(0);
      lastDrawnIndex = 0;
    };
    firstImg.src = getFrameSrc(0);
    images[0] = firstImg;
    if (firstImg.complete) {
      firstImg.onload();
    }

    // 2. Preload remaining frames
    for (let i = 1; i < TOTAL_FRAMES; i++) {
      const img = new Image();
      const idx = i;
      img.onload = () => {
        images[idx] = img;
        loadedFlags[idx] = true;
        if (Math.round(currentFrame) === idx) {
          drawFrame(idx);
          lastDrawnIndex = idx;
        }
      };
      img.src = getFrameSrc(idx);
      images[idx] = img;
      if (img.complete) {
        img.onload();
      }
    }
  }

  // Initialize smooth momentum scroll via Lenis
  let lenisInstance = null;
  if (typeof window.Lenis !== 'undefined') {
    lenisInstance = new window.Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.5,
    });
    window.__lenis = lenisInstance;
  }

  window.addEventListener('resize', () => {
    needsResize = true;
  });

  // Main animation render loop
  function render(time) {
    if (lenisInstance) {
      lenisInstance.raf(time);
    }

    if (needsResize) {
      resizeCanvas();
      needsResize = false;
      lastDrawnIndex = -1; // force redraw on canvas resize
    }

    // Calculate current scroll position with Lenis or native fallback
    let currentScroll = window.pageYOffset || document.documentElement.scrollTop || window.scrollY || 0;
    if (lenisInstance && typeof lenisInstance.scroll === 'number') {
      currentScroll = lenisInstance.scroll;
    }

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, currentScroll / maxScroll));

    targetFrame = progress * (TOTAL_FRAMES - 1);

    // Smooth lerp damping (0.14 factor provides responsive yet buttery scrub inertia)
    currentFrame += (targetFrame - currentFrame) * 0.14;

    // Snap when extremely close to save CPU/GPU cycles
    if (Math.abs(targetFrame - currentFrame) < 0.001) {
      currentFrame = targetFrame;
    }

    const roundedIndex = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(currentFrame)));

    if (roundedIndex !== lastDrawnIndex) {
      drawFrame(roundedIndex);
      lastDrawnIndex = roundedIndex;
    }

    requestAnimationFrame(render);
  }

  // Kick off preloading, canvas setup, and render loop
  resizeCanvas();
  preloadImages();
  requestAnimationFrame(render);
})();

/* -------------------------------------------------------------
   Globe Express Style Interactive Showcase Carousel Controller
   ------------------------------------------------------------- */
(function initShowcaseSlider() {
  const slider = document.getElementById('showcase-slider');
  if (!slider) return;

  const bgLayers = slider.querySelectorAll('.slider-bg');
  const tagEl = document.getElementById('slide-tag');
  const headlineEl = document.getElementById('slide-headline');
  const descEl = document.getElementById('slide-desc');
  const counterEl = document.getElementById('slide-counter');
  const progressBar = document.getElementById('slider-progress-bar');
  const prevBtn = document.getElementById('slide-prev');
  const nextBtn = document.getElementById('slide-next');
  const draggableWrapper = document.getElementById('cards-draggable-wrapper');
  const cards = slider.querySelectorAll('.showcase-card');

  const slidesData = [
    {
      tag: 'Experience',
      headline: 'BEM FIK -<br />PUBLIC RELATIONS',
      fontClass: 'font-slide-0',
      desc: "Served as an Expert Staff Member of the Public Relations Division at the Faculty of Computer Science Student Executive Board (BEM FILKOM). Responsible for managing the Content Plan work program, including content planning, scheduling, and organizing content materials using Google Sheets, as well as developing content concepts and visual designs using Figma to support the organization's communication and publication activities.",
      counter: '01',
    },
    {
      tag: 'INTERNSHIP DISKOMINFO SEMARANG',
      headline: 'WEBSITE REBRANDING<br />SMP N 44 SEMARANG',
      fontClass: 'font-slide-1',
      desc: 'Redesigned and rebranded the website of SMP Negeri 44 Semarang during an internship at Diskominfo Kota Semarang, focusing on improving the website’s visual identity, content presentation, and overall user experience.',
      counter: '02',
    },
    {
      tag: 'ENTREPRENEURSHIP · ACCOUNT MANAGEMENT',
      headline: 'ONLINE GAMING ACCOUNT BUSINESS',
      fontClass: 'font-slide-2',
      desc: 'Managed the Instagram account @cuangamestore for a Mobile Legends account-selling business, handling account listings, pricing, customer communication, negotiations, transactions, and post-sale support.',
      counter: '03',
    },
    {
      tag: 'FINANCIAL CONTENT · TIKTOK',
      headline: 'INDONESIAN STOCK INFORMATION',
      fontClass: 'font-slide-1',
      desc: 'Managed and developed the TikTok account @tosorvest.id, focused on Indonesian stocks, producing content around stock news, market updates, and financial information for retail investors.',
      counter: '04',
    },
  ];

  let currentIndex = 0;
  let isTransitioning = false;

  function activateSlide(index, smoothScrollToCard = true) {
    if (isTransitioning) return;
    isTransitioning = true;

    // Wrap-around index
    currentIndex = (index + slidesData.length) % slidesData.length;
    const currentData = slidesData[currentIndex];

    // 1. Cross-fade Background
    bgLayers.forEach((bg) => {
      const bgIdx = parseInt(bg.getAttribute('data-bg-index'), 10);
      if (bgIdx === currentIndex) {
        bg.classList.add('is-active');
      } else {
        bg.classList.remove('is-active');
      }
    });

    // 2. Animate Left Headline, Font, Description & Tag
    if (headlineEl && descEl && tagEl && counterEl) {
      headlineEl.classList.add('is-animating');
      descEl.classList.add('is-animating');

      setTimeout(() => {
        tagEl.innerHTML = currentData.tag;
        headlineEl.innerHTML = currentData.headline;

        // Remove old font classes and add current font class
        headlineEl.classList.remove('font-slide-0', 'font-slide-1', 'font-slide-2', 'font-slide-3');
        headlineEl.classList.add(currentData.fontClass);

        descEl.innerHTML = currentData.desc;
        counterEl.textContent = currentData.counter;

        headlineEl.classList.remove('is-animating');
        descEl.classList.remove('is-animating');
        isTransitioning = false;
      }, 180);
    } else {
      isTransitioning = false;
    }

    // 3. Update Progress Bar
    if (progressBar) {
      const percentage = ((currentIndex + 1) / slidesData.length) * 100;
      progressBar.style.width = `${percentage}%`;
    }

    // 4. Update Active Card Class
    cards.forEach((card) => {
      const cIdx = parseInt(card.getAttribute('data-index'), 10);
      if (cIdx === currentIndex) {
        card.classList.add('is-active');
        if (smoothScrollToCard && draggableWrapper) {
          // Scroll card into view inside draggable wrapper
          const cardLeft = card.offsetLeft - draggableWrapper.offsetLeft;
          const targetScroll = cardLeft - (draggableWrapper.clientWidth / 2) + (card.clientWidth / 2);
          draggableWrapper.scrollTo({
            left: Math.max(0, targetScroll),
            behavior: 'smooth',
          });
        }
      } else {
        card.classList.remove('is-active');
      }
    });
  }

  // Prev / Next button listeners
  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      activateSlide(currentIndex - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      activateSlide(currentIndex + 1);
    });
  }

  // -------------------------------------------------------------
  // Draggable / Scrollable Cards Track Logic
  // -------------------------------------------------------------
  if (draggableWrapper) {
    let isMouseDown = false;
    let startX = 0;
    let scrollStart = 0;
    let dragDistance = 0;

    draggableWrapper.addEventListener('mousedown', (e) => {
      isMouseDown = true;
      dragDistance = 0;
      draggableWrapper.classList.add('is-dragging');
      startX = e.pageX - draggableWrapper.offsetLeft;
      scrollStart = draggableWrapper.scrollLeft;
    });

    window.addEventListener('mouseup', () => {
      if (isMouseDown) {
        isMouseDown = false;
        draggableWrapper.classList.remove('is-dragging');
      }
    });

    draggableWrapper.addEventListener('mousemove', (e) => {
      if (!isMouseDown) return;
      e.preventDefault();
      const currentX = e.pageX - draggableWrapper.offsetLeft;
      const walk = (currentX - startX) * 1.5;
      dragDistance += Math.abs(walk);
      draggableWrapper.scrollLeft = scrollStart - walk;
    });

    // Touch support for mobile / tablets
    let touchStartX = 0;
    let touchScrollStart = 0;

    draggableWrapper.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].pageX;
        touchScrollStart = draggableWrapper.scrollLeft;
      }
    }, { passive: true });

    draggableWrapper.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1) {
        const currentTouchX = e.touches[0].pageX;
        const walk = (currentTouchX - touchStartX) * 1.2;
        draggableWrapper.scrollLeft = touchScrollStart - walk;
      }
    }, { passive: true });

    // Card click event listener (distinguishes drag vs click)
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        if (dragDistance > 10) return; // user dragged, don't trigger click
        const cardIndex = parseInt(card.getAttribute('data-index'), 10);
        activateSlide(cardIndex);
      });
    });
  }
})();
(function () {
  const TOTAL_FRAMES = 240;
  const canvas = document.getElementById('animation-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  const images = new Array(TOTAL_FRAMES);
  const loadedFlags = new Array(TOTAL_FRAMES).fill(false);

  let currentFrame = 0;
  let targetFrame = 0;
  let lastDrawnIndex = -1;
  let needsResize = true;

  // Format frame number to 3-digit string (001, 002, ..., 240)
  function getFrameSrc(index) {
    const frameNumber = String(index + 1).padStart(3, '0');
    return `/frames/ezgif-frame-${frameNumber}.jpg`;
  }

  // Adjust canvas buffer resolution with device pixel ratio
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayWidth = window.innerWidth;
    const displayHeight = window.innerHeight;

    const targetWidth = Math.round(displayWidth * dpr);
    const targetHeight = Math.round(displayHeight * dpr);

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }

  // Draw specific frame using object-fit: cover math
  function drawFrame(index) {
    if (canvas.width === 0 || canvas.height === 0) {
      resizeCanvas();
    }

    let img = images[index];

    // If target frame is not loaded yet, find the closest loaded frame to avoid flickering
    if (!loadedFlags[index] || !img || !img.complete || img.naturalWidth === 0) {
      let closestIndex = -1;
      let minDistance = Infinity;

      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (loadedFlags[i] && images[i] && images[i].complete && images[i].naturalWidth > 0) {
          const dist = Math.abs(i - index);
          if (dist < minDistance) {
            minDistance = dist;
            closestIndex = i;
          }
        }
      }

      if (closestIndex !== -1) {
        img = images[closestIndex];
      } else {
        return;
      }
    }

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;

    const canvasRatio = canvasWidth / canvasHeight;
    const imgRatio = imgWidth / imgHeight;

    let drawW, drawH, drawX, drawY;

    if (canvasRatio > imgRatio) {
      drawW = canvasWidth;
      drawH = canvasWidth / imgRatio;
      drawX = 0;
      drawY = (canvasHeight - drawH) / 2;
    } else {
      drawH = canvasHeight;
      drawW = canvasHeight * imgRatio;
      drawX = (canvasWidth - drawW) / 2;
      drawY = 0;
    }

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }

  // Preload images into memory with robust onload binding
  function preloadImages() {
    // 1. Preload first frame immediately to render instant cover
    const firstImg = new Image();
    firstImg.onload = () => {
      images[0] = firstImg;
      loadedFlags[0] = true;
      resizeCanvas();
      drawFrame(0);
      lastDrawnIndex = 0;
    };
    firstImg.src = getFrameSrc(0);
    images[0] = firstImg;
    if (firstImg.complete) {
      firstImg.onload();
    }

    // 2. Preload remaining frames
    for (let i = 1; i < TOTAL_FRAMES; i++) {
      const img = new Image();
      const idx = i;
      img.onload = () => {
        images[idx] = img;
        loadedFlags[idx] = true;
        if (Math.round(currentFrame) === idx) {
          drawFrame(idx);
          lastDrawnIndex = idx;
        }
      };
      img.src = getFrameSrc(idx);
      images[idx] = img;
      if (img.complete) {
        img.onload();
      }
    }
  }

  // Initialize smooth momentum scroll via Lenis
  let lenisInstance = null;
  if (typeof window.Lenis !== 'undefined') {
    lenisInstance = new window.Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.5,
    });
    window.__lenis = lenisInstance;
  }

  window.addEventListener('resize', () => {
    needsResize = true;
  });

  // Main animation render loop
  function render(time) {
    if (lenisInstance) {
      lenisInstance.raf(time);
    }

    if (needsResize) {
      resizeCanvas();
      needsResize = false;
      lastDrawnIndex = -1; // force redraw on canvas resize
    }

    // Calculate current scroll position with Lenis or native fallback
    let currentScroll = window.pageYOffset || document.documentElement.scrollTop || window.scrollY || 0;
    if (lenisInstance && typeof lenisInstance.scroll === 'number') {
      currentScroll = lenisInstance.scroll;
    }

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, currentScroll / maxScroll));

    targetFrame = progress * (TOTAL_FRAMES - 1);

    // Smooth lerp damping (0.14 factor provides responsive yet buttery scrub inertia)
    currentFrame += (targetFrame - currentFrame) * 0.14;

    // Snap when extremely close to save CPU/GPU cycles
    if (Math.abs(targetFrame - currentFrame) < 0.001) {
      currentFrame = targetFrame;
    }

    const roundedIndex = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(currentFrame)));

    if (roundedIndex !== lastDrawnIndex) {
      drawFrame(roundedIndex);
      lastDrawnIndex = roundedIndex;
    }

    requestAnimationFrame(render);
  }

  // Kick off preloading, canvas setup, and render loop
  resizeCanvas();
  preloadImages();
  requestAnimationFrame(render);
})();

/* -------------------------------------------------------------
   Globe Express Style Interactive Showcase Carousel Controller
   ------------------------------------------------------------- */
(function initShowcaseSlider() {
  const slider = document.getElementById('showcase-slider');
  if (!slider) return;

  const bgLayers = slider.querySelectorAll('.slider-bg');
  const tagEl = document.getElementById('slide-tag');
  const headlineEl = document.getElementById('slide-headline');
  const descEl = document.getElementById('slide-desc');
  const counterEl = document.getElementById('slide-counter');
  const progressBar = document.getElementById('slider-progress-bar');
  const prevBtn = document.getElementById('slide-prev');
  const nextBtn = document.getElementById('slide-next');
  const draggableWrapper = document.getElementById('cards-draggable-wrapper');
  const cards = slider.querySelectorAll('.showcase-card');

  const slidesData = [
    {
      tag: 'Experience',
      headline: 'BEM FIK -<br />PUBLIC RELATIONS',
      fontClass: 'font-slide-0',
      desc: "Served as an Expert Staff Member of the Public Relations Division at the Faculty of Computer Science Student Executive Board (BEM FILKOM). Responsible for managing the Content Plan work program, including content planning, scheduling, and organizing content materials using Google Sheets, as well as developing content concepts and visual designs using Figma to support the organization's communication and publication activities.",
      counter: '01',
    },
    {
      tag: 'INTERNSHIP DISKOMINFO SEMARANG',
      headline: 'WEBSITE REBRANDING<br />SMP N 44 SEMARANG',
      fontClass: 'font-slide-1',
      desc: 'Redesigned and rebranded the website of SMP Negeri 44 Semarang during an internship at Diskominfo Kota Semarang, focusing on improving the website’s visual identity, content presentation, and overall user experience.',
      counter: '02',
    },
    {
      tag: 'ENTREPRENEURSHIP · ACCOUNT MANAGEMENT',
      headline: 'ONLINE GAMING ACCOUNT BUSINESS',
      fontClass: 'font-slide-2',
      desc: 'Managed the Instagram account @cuangamestore for a Mobile Legends account-selling business, handling account listings, pricing, customer communication, negotiations, transactions, and post-sale support.',
      counter: '03',
    },
    {
      tag: 'FINANCIAL CONTENT · TIKTOK',
      headline: 'INDONESIAN STOCK INFORMATION',
      fontClass: 'font-slide-1',
      desc: 'Managed and developed the TikTok account @tosorvest.id, focused on Indonesian stocks, producing content around stock news, market updates, and financial information for retail investors.',
      counter: '04',
    },
  ];

  let currentIndex = 0;
  let isTransitioning = false;

  function activateSlide(index, smoothScrollToCard = true) {
    if (isTransitioning) return;
    isTransitioning = true;

    // Wrap-around index
    currentIndex = (index + slidesData.length) % slidesData.length;
    const currentData = slidesData[currentIndex];

    // 1. Cross-fade Background
    bgLayers.forEach((bg) => {
      const bgIdx = parseInt(bg.getAttribute('data-bg-index'), 10);
      if (bgIdx === currentIndex) {
        bg.classList.add('is-active');
      } else {
        bg.classList.remove('is-active');
      }
    });

    // 2. Animate Left Headline, Font, Description & Tag
    if (headlineEl && descEl && tagEl && counterEl) {
      headlineEl.classList.add('is-animating');
      descEl.classList.add('is-animating');

      setTimeout(() => {
        tagEl.innerHTML = currentData.tag;
        headlineEl.innerHTML = currentData.headline;

        // Remove old font classes and add current font class
        headlineEl.classList.remove('font-slide-0', 'font-slide-1', 'font-slide-2', 'font-slide-3');
        headlineEl.classList.add(currentData.fontClass);

        descEl.innerHTML = currentData.desc;
        counterEl.textContent = currentData.counter;

        headlineEl.classList.remove('is-animating');
        descEl.classList.remove('is-animating');
        isTransitioning = false;
      }, 180);
    } else {
      isTransitioning = false;
    }

    // 3. Update Progress Bar
    if (progressBar) {
      const percentage = ((currentIndex + 1) / slidesData.length) * 100;
      progressBar.style.width = `${percentage}%`;
    }

    // 4. Update Active Card Class
    cards.forEach((card) => {
      const cIdx = parseInt(card.getAttribute('data-index'), 10);
      if (cIdx === currentIndex) {
        card.classList.add('is-active');
        if (smoothScrollToCard && draggableWrapper) {
          // Scroll card into view inside draggable wrapper
          const cardLeft = card.offsetLeft - draggableWrapper.offsetLeft;
          const targetScroll = cardLeft - (draggableWrapper.clientWidth / 2) + (card.clientWidth / 2);
          draggableWrapper.scrollTo({
            left: Math.max(0, targetScroll),
            behavior: 'smooth',
          });
        }
      } else {
        card.classList.remove('is-active');
      }
    });
  }

  // Prev / Next button listeners
  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      activateSlide(currentIndex - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      activateSlide(currentIndex + 1);
    });
  }

  // -------------------------------------------------------------
  // Draggable / Scrollable Cards Track Logic
  // -------------------------------------------------------------
  if (draggableWrapper) {
    let isMouseDown = false;
    let startX = 0;
    let scrollStart = 0;
    let dragDistance = 0;

    draggableWrapper.addEventListener('mousedown', (e) => {
      isMouseDown = true;
      dragDistance = 0;
      draggableWrapper.classList.add('is-dragging');
      startX = e.pageX - draggableWrapper.offsetLeft;
      scrollStart = draggableWrapper.scrollLeft;
    });

    window.addEventListener('mouseup', () => {
      if (isMouseDown) {
        isMouseDown = false;
        draggableWrapper.classList.remove('is-dragging');
      }
    });

    draggableWrapper.addEventListener('mousemove', (e) => {
      if (!isMouseDown) return;
      e.preventDefault();
      const currentX = e.pageX - draggableWrapper.offsetLeft;
      const walk = (currentX - startX) * 1.5;
      dragDistance += Math.abs(walk);
      draggableWrapper.scrollLeft = scrollStart - walk;
    });

    // Touch support for mobile / tablets
    let touchStartX = 0;
    let touchScrollStart = 0;

    draggableWrapper.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].pageX;
        touchScrollStart = draggableWrapper.scrollLeft;
      }
    }, { passive: true });

    draggableWrapper.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1) {
        const currentTouchX = e.touches[0].pageX;
        const walk = (currentTouchX - touchStartX) * 1.2;
        draggableWrapper.scrollLeft = touchScrollStart - walk;
      }
    }, { passive: true });

    // Card click event listener (distinguishes drag vs click)
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        if (dragDistance > 10) return; // user dragged, don't trigger click
        const cardIndex = parseInt(card.getAttribute('data-index'), 10);
        activateSlide(cardIndex);
      });
    });
  }
})();
/* -------------------------------------------------------------
   Contact Form Handler (Sends inquiry to kevinfarell1958@gmail.com)
   ------------------------------------------------------------- */
(function initContactForm() {
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('contact-submit-btn');
  const statusEl = document.getElementById('form-status');
  const subjectHidden = document.getElementById('form-subject-hidden');

  if (!form || !submitBtn || !statusEl) return;

  const inquirySelect = document.getElementById('user-inquiry');
  const nameInput = document.getElementById('user-name');

  function updateSubject() {
    const inquiry = inquirySelect && inquirySelect.value ? inquirySelect.value : 'Inquiry';
    const name = nameInput && nameInput.value.trim() ? nameInput.value.trim() : 'Visitor';
    if (subjectHidden) {
      subjectHidden.value = `[Portfolio Contact] ${inquiry} from ${name}`;
    }
  }

  if (inquirySelect) inquirySelect.addEventListener('change', updateSubject);
  if (nameInput) nameInput.addEventListener('input', updateSubject);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    updateSubject();

    const originalBtnContent = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <span class="btn-spinner"></span>
      <span class="btn-text">SENDING MESSAGE...</span>
    `;

    statusEl.style.display = 'none';
    statusEl.className = 'form-status-alert';
    statusEl.innerHTML = '';

    const formData = new FormData(form);
    const dataObj = {};
    formData.forEach((value, key) => {
      dataObj[key] = value;
    });

    try {
      const response = await fetch('https://formsubmit.co/ajax/kevinfarell1958@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(dataObj)
      });

      const result = await response.json().catch(() => ({}));

      if (response.ok || result.success === "true" || result.success === true) {
        statusEl.className = 'form-status-alert is-success';
        statusEl.innerHTML = `
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
          <div>
            <strong>Message Sent Successfully!</strong><br />
            Thank you, your inquiry has been sent to kevinfarell1958@gmail.com. I will get back to you shortly.
          </div>
        `;
        statusEl.style.display = 'flex';
        form.reset();
      } else {
        throw new Error(result.message || 'Submission error');
      }
    } catch (err) {
      console.warn('Form submission notice:', err);
      // Fallback: mailto link
      const email = 'kevinfarell1958@gmail.com';
      const subject = encodeURIComponent(subjectHidden ? subjectHidden.value : 'Portfolio Contact');
      const body = encodeURIComponent(
        `Name: ${dataObj.name || ''}\n` +
        `Email: ${dataObj.email || ''}\n` +
        `Company / Organization: ${dataObj.company || ''}\n` +
        `Inquiry Type: ${dataObj.inquiry_type || ''}\n\n` +
        `Message:\n${dataObj.message || ''}`
      );
      const mailtoUrl = `mailto:${email}?subject=${subject}&body=${body}`;

      statusEl.className = 'form-status-alert is-error';
      statusEl.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <div>
          <strong>Connection notice:</strong> Could not connect to the form gateway automatically.<br />
          <a href="${mailtoUrl}" target="_blank" style="color: #38bdf8; font-weight: 700; text-decoration: underline;">Click here to send directly to kevinfarell1958@gmail.com</a>
        </div>
      `;
      statusEl.style.display = 'flex';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnContent;
    }
  });
})();

/* -------------------------------------------------------------
   Website Opening Video Animation Preloader Controller
   Pure video animation with clean loading bar (No text banners)
   ------------------------------------------------------------- */
(function initOpeningAnimation() {
  const preloader = document.getElementById('site-preloader');
  const desktopVideo = document.getElementById('preloader-video-desktop');
  const mobileVideo = document.getElementById('preloader-video-mobile');
  const fillEl = document.getElementById('preloader-progress-fill');

  if (!preloader || !fillEl) {
    document.body.classList.remove('is-loading');
    if (window.__lenis) {
      try { window.__lenis.start(); } catch (e) {}
    }
    return;
  }

  // Ensure Lenis scroll is paused while preloader is visible
  if (window.__lenis) {
    try {
      window.__lenis.stop();
    } catch (e) {}
  }

  const isMobile = window.innerWidth <= 768;
  const activeVideo = isMobile ? mobileVideo : desktopVideo;
  const inactiveVideo = isMobile ? desktopVideo : mobileVideo;

  if (inactiveVideo) {
    try {
      inactiveVideo.pause();
    } catch (e) {}
  }

  // Try playing active video immediately
  if (activeVideo) {
    activeVideo.muted = true;
    const playPromise = activeVideo.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Autoplay policy or format fallback - timer will smoothly finish
      });
    }
  }

  const duration = 2000; // Matches video duration (~1.97s - 1.99s)
  const startTime = performance.now();
  let completed = false;

  function finishPreloader() {
    if (completed) return;
    completed = true;

    if (fillEl) fillEl.style.width = '100%';

    setTimeout(() => {
      preloader.classList.add('is-hidden');
      document.body.classList.remove('is-loading');

      if (window.__lenis) {
        try {
          window.__lenis.start();
        } catch (e) {}
      }

      setTimeout(() => {
        preloader.style.display = 'none';
        if (desktopVideo) try { desktopVideo.pause(); } catch (e) {}
        if (mobileVideo) try { mobileVideo.pause(); } catch (e) {}
      }, 650);
    }, 120);
  }

  if (activeVideo) {
    activeVideo.addEventListener('ended', () => {
      finishPreloader();
    });
  }

  function update(currentTime) {
    if (completed) return;

    const elapsed = currentTime - startTime;
    let timeProgress = Math.min(1, Math.max(0, elapsed / duration));

    // If active video is playing and has duration, sync progress
    let videoProgress = 0;
    if (activeVideo && activeVideo.duration > 0 && !isNaN(activeVideo.duration)) {
      videoProgress = Math.min(1, Math.max(0, activeVideo.currentTime / activeVideo.duration));
    }

    const currentProgress = Math.max(timeProgress, videoProgress);

    // Smooth natural easing
    const eased = 1 - Math.pow(1 - currentProgress, 2.6);
    const percent = Math.min(100, Math.max(0, Math.round(eased * 100)));

    fillEl.style.width = percent + '%';

    if (currentProgress < 1) {
      requestAnimationFrame(update);
    } else {
      finishPreloader();
    }
  }

  requestAnimationFrame(update);

  // Safety fallback: guaranteed dismissal within 2.4s
  setTimeout(() => {
    finishPreloader();
  }, 2400);
})();