/* ==========================================================================
   JUPITER RINGS Lounge & Grill of Avondale — Interactive Scripts
   ========================================================================== */

(function () {
  'use strict';

  // Weekly schedule in Avondale, AZ (America/Phoenix, always UTC-7)
  // openMin & closeMin are minutes from midnight; closeMin > 1440 crosses past midnight
  const SCHEDULE = {
    0: { name: 'Sunday', open: 12 * 60, close: 24 * 60, label: '12:00 PM – 12:00 AM' },
    1: { name: 'Monday', open: 12 * 60, close: 24 * 60, label: '12:00 PM – 12:00 AM' },
    2: { name: 'Tuesday', open: 11 * 60, close: 24 * 60, label: '11:00 AM – 12:00 AM' },
    3: { name: 'Wednesday', open: 12 * 60, close: 24 * 60, label: '12:00 PM – 12:00 AM' },
    4: { name: 'Thursday', open: 12 * 60, close: 26 * 60, label: '12:00 PM – 2:00 AM' },
    5: { name: 'Friday', open: 11 * 60, close: 26 * 60, label: '11:00 AM – 2:00 AM' },
    6: { name: 'Saturday', open: 11 * 60, close: 26 * 60, label: '11:00 AM – 2:00 AM' }
  };

  function getPhoenixTimeParts() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Phoenix',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(now);

    const map = {};
    parts.forEach((p) => {
      map[p.type] = p.value;
    });

    const dayLookup = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const day = dayLookup[map.weekday] ?? now.getDay();
    let hour = parseInt(map.hour, 10);
    if (hour === 24) hour = 0;
    const minute = parseInt(map.minute, 10);
    return { day, minutes: hour * 60 + minute };
  }

  function formatCloseTime(closeMin) {
    const mod = closeMin % (24 * 60);
    if (mod === 0) return '12 AM';
    const h = Math.floor(mod / 60);
    if (h < 12) return `${h} AM`;
    if (h === 12) return '12 PM';
    return `${h - 12} PM`;
  }

  function formatOpenTime(openMin) {
    const h = Math.floor(openMin / 60);
    if (h === 12) return '12 PM';
    return h < 12 ? `${h} AM` : `${h - 12} PM`;
  }

  function updateLiveHours() {
    const { day, minutes } = getPhoenixTimeParts();
    const prevDay = (day + 6) % 7;
    const prevSched = SCHEDULE[prevDay];
    const todaySched = SCHEDULE[day];

    let isOpen = false;
    let statusText = '';

    // Check if still open from previous night's late-night shift (e.g., 12:00 AM - 2:00 AM)
    if (prevSched.close > 1440 && minutes < prevSched.close - 1440) {
      isOpen = true;
      statusText = `Open Now · Until ${formatCloseTime(prevSched.close)}`;
    } else if (minutes >= todaySched.open && minutes < todaySched.close) {
      isOpen = true;
      statusText = `Open Now · Until ${formatCloseTime(todaySched.close)}`;
    } else {
      isOpen = false;
      if (minutes < todaySched.open) {
        statusText = `Opens Today at ${formatOpenTime(todaySched.open)}`;
      } else {
        const nextDay = (day + 1) % 7;
        statusText = `Opens ${SCHEDULE[nextDay].name.slice(0, 3)} at ${formatOpenTime(SCHEDULE[nextDay].open)}`;
      }
    }

    const targets = [
      { dot: document.getElementById('header-status-dot'), text: document.getElementById('header-status-text') },
      { dot: document.getElementById('hours-status-dot'), text: document.getElementById('hours-status-text') }
    ];

    targets.forEach(({ dot, text }) => {
      if (!dot || !text) return;
      dot.classList.toggle('status-dot--closed', !isOpen);
      text.textContent = statusText;
    });

    // Highlight today's row in the Hours table
    const tbody = document.getElementById('hours-tbody');
    if (tbody) {
      tbody.querySelectorAll('tr').forEach((row) => {
        const rowDay = parseInt(row.getAttribute('data-day'), 10);
        if (rowDay === day) {
          row.classList.add('is-today');
          const firstCell = row.querySelector('td');
          if (firstCell && !firstCell.querySelector('.today-badge')) {
            const badge = document.createElement('span');
            badge.className = 'today-badge';
            badge.textContent = 'Today';
            firstCell.appendChild(badge);
          }
        }
      });
    }
  }

  // Toast helper
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2800);
  }

  // Mobile Menu Drawer
  function initMobileNav() {
    const toggle = document.getElementById('mobile-menu-toggle');
    const drawer = document.getElementById('mobile-nav');
    if (!toggle || !drawer) return;

    toggle.addEventListener('click', () => {
      const open = drawer.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    drawer.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('click', () => {
        drawer.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Interactive Menu Filter Tabs
  function initMenuTabs() {
    const tabList = document.getElementById('menu-tabs');
    if (!tabList) return;

    const tabs = tabList.querySelectorAll('.menu-tab');
    const blocks = document.querySelectorAll('[data-category]');

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const filter = tab.getAttribute('data-filter');

        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });

        blocks.forEach((block) => {
          const cat = block.getAttribute('data-category');
          const visible = filter === 'all' || cat === filter;
          block.classList.toggle('is-hidden', !visible);
        });
      });
    });
  }

  // Interactive 2-Sauce Wing Combo Selector
  function initSaucePicker() {
    const grid = document.getElementById('sauce-grid');
    const status = document.getElementById('sauce-status');
    const clearBtn = document.getElementById('sauce-clear-btn');
    if (!grid || !status || !clearBtn) return;

    let selected = [];

    function render() {
      grid.querySelectorAll('.sauce-btn').forEach((btn) => {
        const name = btn.getAttribute('data-sauce');
        btn.classList.toggle('is-selected', selected.includes(name));
      });

      if (selected.length === 0) {
        status.textContent = 'Tap up to 2 flavors to build your combo';
        clearBtn.classList.remove('is-visible');
      } else if (selected.length === 1) {
        status.textContent = `Selected: ${selected[0]} — pick 1 more`;
        clearBtn.classList.add('is-visible');
      } else {
        status.textContent = `Your Combo: ${selected[0]} + ${selected[1]}`;
        clearBtn.classList.add('is-visible');
      }
    }

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.sauce-btn');
      if (!btn) return;
      const name = btn.getAttribute('data-sauce');

      if (selected.includes(name)) {
        selected = selected.filter((s) => s !== name);
      } else if (selected.length < 2) {
        selected.push(name);
      } else {
        selected = [selected[1], name];
      }
      render();
    });

    clearBtn.addEventListener('click', () => {
      selected = [];
      render();
    });
  }

  // Copy Address Button
  function initCopyAddress() {
    const btn = document.getElementById('copy-address-btn');
    if (!btn) return;
    const address = '965 E Van Buren St, Suite #123, Avondale, AZ 85323';

    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(address);
        showToast('Address copied to clipboard');
      } catch {
        showToast(address);
      }
    });
  }

  // Group Table / Event Inquiry Modal
  function initInquiryModal() {
    const modal = document.getElementById('inquiry-modal');
    const closeBtn = document.getElementById('inquiry-close-btn');
    const form = document.getElementById('inquiry-form');
    const output = document.getElementById('inquiry-output');
    const summaryText = document.getElementById('inquiry-summary-text');
    const emailBtn = document.getElementById('email-inquiry-btn');
    const copyBtn = document.getElementById('copy-inquiry-btn');
    const occasionSelect = document.getElementById('inq-occasion');

    if (!modal || !form) return;

    function openModal(preset) {
      if (preset && occasionSelect) {
        for (const opt of occasionSelect.options) {
          if (opt.value === preset) {
            occasionSelect.value = preset;
            break;
          }
        }
      }
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const firstInput = document.getElementById('inq-name');
      if (firstInput) firstInput.focus();
    }

    function closeModal() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    document.querySelectorAll('[data-open-inquiry]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        openModal(trigger.getAttribute('data-preset'));
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closeModal();
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('inq-name').value.trim();
      const guests = document.getElementById('inq-guests').value;
      const occasion = document.getElementById('inq-occasion').value;
      const date = document.getElementById('inq-date').value.trim();
      const notes = document.getElementById('inq-notes').value.trim();

      const lines = [
        `Hi Jupiter Rings Avondale!`,
        `Name: ${name}`,
        `Group: ${guests} · ${occasion}`,
        `When: ${date}`
      ];
      if (notes) lines.push(`Notes: ${notes}`);

      const body = lines.join('\n');
      summaryText.textContent = body;
      if (emailBtn) {
        const subject = `Jupiter Rings Avondale Inquiry — ${occasion} (${guests})`;
        emailBtn.href = `mailto:bookyourazevent@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }
      output.classList.add('is-visible');
      showToast('Group inquiry summary ready!');
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(summaryText.textContent);
          showToast('Inquiry summary copied');
        } catch {
          showToast('Ready to share when calling (623) 396-9985');
        }
      });
    }
  }

  // Interactive Photo Gallery & Lightbox Viewer
  function initGalleryAndLightbox() {
    const tabList = document.getElementById('gallery-tabs');
    const items = Array.from(document.querySelectorAll('[data-gallery-item]'));
    const lightbox = document.getElementById('lightbox');
    const lbImg = document.getElementById('lightbox-img');
    const lbCap = document.getElementById('lightbox-caption');
    const lbCounter = document.getElementById('lightbox-counter');
    const lbClose = document.getElementById('lightbox-close');
    const lbPrev = document.getElementById('lightbox-prev');
    const lbNext = document.getElementById('lightbox-next');

    if (tabList) {
      const tabs = tabList.querySelectorAll('.gallery-tab');
      tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          const filter = tab.getAttribute('data-gallery-filter');
          tabs.forEach((t) => {
            const active = t === tab;
            t.classList.toggle('is-active', active);
            t.setAttribute('aria-selected', String(active));
          });
          items.forEach((item) => {
            const cat = item.getAttribute('data-gallery-cat');
            item.classList.toggle('is-hidden', filter !== 'all' && cat !== filter);
          });
        });
      });
    }

    if (!lightbox || !lbImg) return;

    let visibleSlides = [];
    let currentIndex = 0;

    function collectVisibleSlides() {
      return items
        .filter((item) => !item.classList.contains('is-hidden'))
        .map((item) => {
          const img = item.querySelector('img');
          const trigger = item.matches('[data-lightbox-trigger]')
            ? item
            : item.querySelector('[data-lightbox-trigger]');
          return {
            item,
            src: img ? img.currentSrc || img.src : trigger?.getAttribute('data-src') || '',
            alt: img ? img.alt : '',
            caption: trigger?.getAttribute('data-caption') || (img ? img.alt : '')
          };
        });
    }

    function renderSlide() {
      const slide = visibleSlides[currentIndex];
      if (!slide) return;
      lbImg.src = slide.src;
      lbImg.alt = slide.alt;
      if (lbCap) lbCap.textContent = slide.caption;
      if (lbCounter) lbCounter.textContent = `${currentIndex + 1} / ${visibleSlides.length}`;
    }

    function openLightbox(targetItem) {
      visibleSlides = collectVisibleSlides();
      const idx = visibleSlides.findIndex((s) => s.item === targetItem);
      currentIndex = idx >= 0 ? idx : 0;
      renderSlide();
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    function stepSlide(delta) {
      if (!visibleSlides.length) return;
      currentIndex = (currentIndex + delta + visibleSlides.length) % visibleSlides.length;
      renderSlide();
    }

    document.querySelectorAll('[data-lightbox-trigger]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const hostItem = trigger.closest('[data-gallery-item]');
        if (hostItem) openLightbox(hostItem);
      });
    });

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', () => stepSlide(-1));
    if (lbNext) lbNext.addEventListener('click', () => stepSlide(1));

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepSlide(-1);
      if (e.key === 'ArrowRight') stepSlide(1);
    });
  }

  // Subtle scroll reveal
  function initScrollReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-inview'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }

  // Footer year
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Initialize
  updateLiveHours();
  setInterval(updateLiveHours, 60000);
  initMobileNav();
  initMenuTabs();
  initSaucePicker();
  initCopyAddress();
  initInquiryModal();
  initGalleryAndLightbox();
  initScrollReveal();
})();
