const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(0\d{9}|\+84\d{9})$/;
const go = user => location.replace(SC.HOME[user.role] || SC.HOME.customer);
const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const VIEWS = ['intro', 'about', 'contact', 'login', 'register'];
let toastTimer;

function showToast(message) {
  const toast = $('#portalToast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

/* Show a non-blocking banner if a session already exists when visiting #login */
function renderSessionNote() {
  const box = $('#sessionNote');
  if (!box) return;
  const user = SC.session();
  if (!user) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  const roleLabel = user.role === 'owner' ? 'Chủ sân' : 'Khách đặt sân';
  const target = SC.HOME[user.role] || SC.HOME.customer;
  box.innerHTML = '';
  const text = document.createElement('div');
  text.append('Bạn đang có phiên đăng nhập ', Object.assign(document.createElement('strong'), { textContent: `${roleLabel} (${user.id})` }), '. Bạn vẫn có thể đăng nhập tài khoản khác bên dưới.');
  const actions = document.createElement('div');
  actions.className = 'session-note-actions';
  const cont = document.createElement('a');
  cont.className = 'sn-go';
  cont.href = target;
  cont.textContent = 'Vào trang của bạn';
  const out = document.createElement('button');
  out.type = 'button';
  out.className = 'sn-out';
  out.textContent = 'Đăng xuất';
  out.addEventListener('click', () => {
    try { localStorage.removeItem('sc_user'); } catch {}
    renderSessionNote();
    showToast('Đã đăng xuất phiên hiện tại.');
  });
  actions.append(cont, out);
  box.append(text, actions);
  box.hidden = false;
}

function route() {
  const requested = (location.hash || '#intro').slice(1);
  const isIntroAnchor = requested.startsWith('intro-') && document.getElementById(requested);
  const isAboutAnchor = requested.startsWith('about-') && document.getElementById(requested);
  const view = isIntroAnchor ? 'intro' : isAboutAnchor ? 'about' : (VIEWS.includes(requested) ? requested : 'intro');

  document.body.dataset.view = view;
  $$('.portal-view').forEach(section => section.classList.toggle('active', section.id === view));
  $$('.portal-nav a[href^="#"]').forEach(link => {
    const active = link.getAttribute('href') === `#${view}`;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  $('#err').textContent = '';
  $('#regErr').textContent = '';
  $('#contactMsg').textContent = '';
  $('#contactMsg').className = 'form-msg';

  /* Never auto-redirect away from #login or #register; always show the requested view */
  if (view === 'login') renderSessionNote();

  updateScrollChrome();

  if (isIntroAnchor || isAboutAnchor) {
    requestAnimationFrame(() => {
      document.getElementById(requested)?.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
    });
  } else {
    window.scrollTo(0, 0);
  }

  if (view === 'intro' || view === 'about') {
    revealVisibleNow();
  }
}

/* Header scroll shadow + top progress bar */
function updateScrollChrome() {
  const nav = $('.portal-nav');
  const bar = $('#scrollProgress');
  const y = window.scrollY || document.documentElement.scrollTop;
  if (nav) nav.classList.toggle('scrolled', y > 8);
  if (bar) {
    if (!['intro', 'about'].includes(document.body.dataset.view)) {
      bar.style.width = '0%';
      return;
    }
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    bar.style.width = `${Math.min(100, Math.max(0, (y / max) * 100)).toFixed(2)}%`;
  }
}

/* Scroll reveal with subtle sibling stagger */
function revealVisibleNow() {
  $$('[data-reveal]').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.94 && r.bottom > 0) {
      el.classList.add('revealed');
    }
  });
}

function initReveals() {
  const items = $$('[data-reveal]');
  if (!items.length) return;
  if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('revealed'));
    return;
  }
  const parents = new Map();
  items.forEach(el => {
    const p = el.parentElement;
    const idx = parents.get(p) || 0;
    if (p && (p.classList.contains('bento-grid') || p.classList.contains('howto-grid') || p.classList.contains('reviews-grid') || p.classList.contains('values-grid') || p.classList.contains('vision-grid'))) {
      el.style.transitionDelay = `${Math.min(idx * 75, 300)}ms`;
    }
    parents.set(p, idx + 1);
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });
  items.forEach(el => io.observe(el));
}

/* Section 3: Scrollytelling 5 bước (scroll-driven sequential focal line) */
function initScrolly() {
  const steps = $$('.scrolly-step');
  const panels = $$('.stage-panel');
  const dots = $$('#stageDots button');
  const badge = $('#stageBadge');
  const fill = $('#stageProgressFill');
  if (!steps.length || !panels.length) return;

  let activeIndex = -1;
  let manualLockUntil = 0;
  let ticking = false;

  function setStep(idx) {
    if (idx < 0 || idx >= steps.length || idx === activeIndex) return;
    activeIndex = idx;
    steps.forEach((s, i) => s.classList.toggle('active', i === idx));
    panels.forEach((p, i) => p.classList.toggle('active', i === idx));
    dots.forEach((d, i) => {
      d.classList.toggle('active', i === idx);
      d.setAttribute('aria-selected', String(i === idx));
    });
    if (badge) badge.textContent = `Tính năng ${String(idx + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}`;
    if (fill) fill.style.width = `${((idx + 1) / steps.length) * 100}%`;
  }

  function syncByScroll() {
    ticking = false;
    if (document.body.dataset.view !== 'intro') return;
    if (performance.now() < manualLockUntil) return;
    if (window.innerWidth <= 1024) return;

    const focalY = window.innerHeight * 0.45;
    let bestIdx = 0;
    let bestDist = Infinity;

    steps.forEach((step, idx) => {
      const rect = step.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const dist = Math.abs(center - focalY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    setStep(bestIdx);
  }

  function requestSync() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(syncByScroll);
  }

  function selectManually(idx, scrollToStep) {
    manualLockUntil = performance.now() + 550;
    setStep(idx);
    if (scrollToStep && window.innerWidth > 1024) {
      steps[idx].scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'center' });
    }
  }

  steps.forEach((step, idx) => {
    step.addEventListener('click', () => selectManually(idx, false));
    step.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectManually(idx, false);
      }
    });
  });

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => selectManually(idx, true));
  });

  window.addEventListener('scroll', requestSync, { passive: true });
  window.addEventListener('resize', requestSync, { passive: true });

  setStep(0);
  requestSync();
}

/* Section 5: Count-up stats */
function initCountUps() {
  const nums = $$('.stat-num[data-target]');
  if (!nums.length) return;
  const formatVal = (val, decimals, suffix) => {
    if (decimals > 0) return `${val.toFixed(decimals)}${suffix}`;
    return `${Math.round(val).toLocaleString('vi-VN')}${suffix}`;
  };

  function animate(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const target = Number(el.dataset.target);
    const decimals = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || '';
    if (REDUCED_MOTION) {
      el.textContent = formatVal(target, decimals, suffix);
      return;
    }
    const dur = 1100;
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatVal(target * eased, decimals, suffix);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = formatVal(target, decimals, suffix);
    }
    requestAnimationFrame(tick);
  }

  if (!('IntersectionObserver' in window)) {
    nums.forEach(animate);
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animate(entry.target);
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.45 });
  nums.forEach(el => io.observe(el));
}

/* Section 7: FAQ Accordion */
function initFaq() {
  const items = $$('#faqList .faq-item');
  if (!items.length) return;
  items.forEach(item => {
    const btn = item.querySelector('.faq-q');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('open');
      items.forEach(other => {
        other.classList.remove('open');
        const ob = other.querySelector('.faq-q');
        if (ob) ob.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

/* Gentle scroll-float parallax for image hero cards */
function initScrollFloat() {
  const items = $$('[data-scroll-float]');
  if (!items.length || REDUCED_MOTION) return;

  let ticking = false;
  function update() {
    ticking = false;
    const vh = window.innerHeight || 800;
    items.forEach(el => {
      const view = el.closest('.portal-view');
      if (view && !view.classList.contains('active')) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      const range = Number(el.dataset.floatRange || 20);
      const progress = Math.max(-1, Math.min(1, ((rect.top + rect.height / 2) - vh / 2) / (vh * 0.75)));
      const offset = (progress * range).toFixed(2);
      el.style.transform = `translate3d(0, ${offset}px, 0)`;
    });
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  window.addEventListener('hashchange', () => requestAnimationFrame(update));
  requestAnimationFrame(update);
}

/* Init routing, UI enhancements & existing auth handlers */
window.addEventListener('hashchange', route);
window.addEventListener('scroll', updateScrollChrome, { passive: true });
initReveals();
initScrolly();
initCountUps();
initFaq();
initScrollFloat();
route();

$$('[data-preselect-role="owner"]').forEach(link => {
  link.addEventListener('click', () => { $('#regRole').value = 'owner'; });
});

SC.DEMO.forEach(account => {
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML = `<span><b>${account.role === 'owner' ? 'Chủ sân' : 'Khách đặt sân'}</b><small>${account.id} · ${account.pw}</small></span><em>Vào →</em>`;
  button.addEventListener('click', () => {
    $('#id').value = account.id;
    $('#pw').value = account.pw;
    $('#f').requestSubmit();
  });
  $('#demos').append(button);
});

$('#eye').addEventListener('click', () => {
  const input = $('#pw');
  input.type = input.type === 'password' ? 'text' : 'password';
  $('#eye').textContent = input.type === 'password' ? 'Hiện' : 'Ẩn';
});

$('#f').addEventListener('submit', event => {
  event.preventDefault();
  const user = SC.login($('#id').value, $('#pw').value);
  if (!user) {
    $('#err').textContent = 'Tài khoản hoặc mật khẩu không chính xác.';
    return;
  }
  go(user);
});

$('#registerForm').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#regName').value.trim();
  const id = $('#regId').value.trim().toLowerCase().replace(/\s+/g, '');
  const password = $('#regPw').value;
  const role = $('#regRole').value;
  const validId = EMAIL_RE.test(id) || PHONE_RE.test(id);
  if (name.length < 2 || !id || !password) {
    $('#regErr').textContent = 'Họ tên cần ít nhất 2 ký tự và các trường còn lại không được để trống.';
    return;
  }
  if (!validId || password.length < 6) {
    $('#regErr').textContent = 'Email/số điện thoại không hợp lệ hoặc mật khẩu dưới 6 ký tự.';
    return;
  }
  if (!SC.register(name, id, password, role)) {
    $('#regErr').textContent = 'Tài khoản đã tồn tại hoặc không thể lưu. Vui lòng thử lại.';
    return;
  }
  event.currentTarget.reset();
  $('#regErr').textContent = '';
  $('#id').value = id;
  $('#pw').value = '';
  $('#err').textContent = '';
  location.hash = '#login';
  showToast('Đăng ký thành công. Hãy đăng nhập để tiếp tục.');
});

$('#contactForm').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#contactName').value.trim();
  const email = $('#contactEmail').value.trim();
  const message = $('#contactMessage').value.trim();
  const result = $('#contactMsg');
  if (!name || !EMAIL_RE.test(email) || !message) {
    result.className = 'form-msg error';
    result.textContent = 'Vui lòng nhập họ tên, email hợp lệ và nội dung liên hệ.';
    return;
  }
  const tickets = SC.getTickets();
  tickets.unshift({
    id: `contact-${Date.now().toString(36)}`, type: 'contact', role: 'guest',
    authorId: email, title: 'Liên hệ từ ' + name, content: message,
    status: 'new', createdAt: new Date().toISOString()
  });
  if (!SC.saveTickets(tickets)) {
    result.className = 'form-msg error';
    result.textContent = 'Không thể lưu lời nhắn. Vui lòng thử lại.';
    return;
  }
  event.currentTarget.reset();
  result.className = 'form-msg';
  result.textContent = '';
  showToast('Đã ghi nhận lời nhắn. Cảm ơn bạn đã liên hệ!');
});
