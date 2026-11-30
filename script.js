function showPage(pageId) {
  const sections = document.querySelectorAll('.page-section');
  sections.forEach(section => section.classList.remove('active'));

  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => link.classList.remove('active'));

  const targetSection = document.getElementById(pageId);
  if (targetSection) {
    targetSection.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const activeLink = Array.from(navLinks).find(
    link => link.dataset.page === pageId
  );
  if (activeLink) activeLink.classList.add('active');

  // Auto-play the Our Work reel when that tab opens, pause it otherwise
  const workVideo = document.getElementById('workVideo');
  if (workVideo) {
    if (pageId === 'work') {
      workVideo.currentTime = 0;
      workVideo.play().catch(() => {}); // browser may block autoplay; controls still let them hit play
    } else {
      workVideo.pause();
    }
  }

  // Close mobile nav after navigating
  document.getElementById('siteNav').classList.remove('open');

  // Reflect page in the URL hash without adding history spam
  history.replaceState(null, '', `#${pageId}`);
}

function filterModels(category) {
  const groups = document.querySelectorAll('.model-category');
  groups.forEach(group => {
    const matches = category === 'all' || group.dataset.categoryGroup === category;
    group.classList.toggle('hidden', !matches);
  });

  document.querySelectorAll('.nav-link[data-cat]').forEach(l => {
    l.classList.toggle('active', l.dataset.cat === category);
  });

  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.category === category);
  });
}

function toggleNav() {
  document.getElementById('siteNav').classList.toggle('open');
}

/* ---------- Hero slideshow ---------- */
/* Pulls its images straight from the model cards, so it stays in sync
   automatically as models/photos are added. Each model-card can list
   multiple photos via data-images="img1.jpg, img2.jpg" — all of them
   get folded into the rotation. */

function buildHeroSlideshow() {
  const container = document.getElementById('heroSlideshow');
  if (!container) return;

  const cards = document.querySelectorAll('#models .model-card');
  const slides = [];

  cards.forEach(card => {
    const img = card.querySelector('.model-img');
    if (!img) return; // still a placeholder, nothing to show yet

    const name = card.dataset.name || card.querySelector('h3')?.textContent || '';
    const imagesAttr = card.dataset.images;
    const sources = imagesAttr
      ? imagesAttr.split(',').map(s => s.trim()).filter(Boolean)
      : [img.getAttribute('src')];

    sources.forEach(src => slides.push({ src, name }));
  });

  if (slides.length === 0) {
    container.remove();
    return;
  }

  container.innerHTML = slides.map((s, i) => `
    <figure class="slide${i === 0 ? ' active' : ''}">
      <img src="${s.src}" alt="${s.name}">
      ${s.name ? `<figcaption>${s.name}</figcaption>` : ''}
    </figure>
  `).join('');

  if (slides.length > 1) {
    let current = 0;
    setInterval(() => {
      const allSlides = container.querySelectorAll('.slide');
      allSlides[current].classList.remove('active');
      current = (current + 1) % allSlides.length;
      allSlides[current].classList.add('active');
    }, 5000); // time each slide stays fully visible before the next fade begins
  }
}

/* ---------- Model profile modal ---------- */

let modalSlideInterval = null;
let currentModel = null;

function initModelCards() {
  document.querySelectorAll('.model-card').forEach(card => {
    if (card.querySelector('.model-img')) {
      card.classList.add('has-photo');
    }
  });
}

function openModelProfile(card) {
  const img = card.querySelector('.model-img');
  if (!img) return; // no photo added for this model yet

  const name = card.dataset.name || card.querySelector('h3')?.textContent || '';
  const category = card.dataset.category || '';
  const bio = card.dataset.bio || 'Bio coming soon.';
  const video = card.dataset.video || '';
  const instagram = card.dataset.instagram || '';
  const tiktok = card.dataset.tiktok || '';
  const website = card.dataset.website || '';
  const imagesAttr = card.dataset.images;
  const images = imagesAttr
    ? imagesAttr.split(',').map(s => s.trim()).filter(Boolean)
    : [img.getAttribute('src')];

  currentModel = { name, bio: card.dataset.bio || '', images };
  document.getElementById('modalName').textContent = name;
  document.getElementById('modalCategory').textContent = category;
  document.getElementById('modalBio').textContent = bio;

  // Photo gallery: one photo visible at a time, slowly cross-fading to the next
  const gallery = document.getElementById('modalGallery');
  gallery.innerHTML = images.map((src, i) => `
    <div class="modal-slide${i === 0 ? ' active' : ''}">
      <img src="${src}" alt="${name}">
    </div>
  `).join('');

  if (modalSlideInterval) clearInterval(modalSlideInterval);
  if (images.length > 1) {
    let current = 0;
    modalSlideInterval = setInterval(() => {
      const slides = gallery.querySelectorAll('.modal-slide');
      slides[current].classList.remove('active');
      current = (current + 1) % slides.length;
      slides[current].classList.add('active');
    }, 3500);
  }

  // Intro video, only shown if this model has one
  const videoWrap = document.getElementById('modalVideoWrap');
  videoWrap.innerHTML = video
    ? `<video class="modal-video" src="${video}" controls playsinline></video>`
    : '';

  // Social links, only shown for the platforms this model has provided
  const socials = [
    { url: instagram, label: 'Instagram' },
    { url: tiktok, label: 'TikTok' },
    { url: website, label: 'Portfolio' }
  ].filter(s => s.url);

  const socialsWrap = document.getElementById('modalSocials');
  socialsWrap.innerHTML = socials
    .map(s => `<a href="${s.url}" target="_blank" rel="noopener" class="social-link">${s.label}</a>`)
    .join('');

  document.getElementById('modelModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModelProfile() {
  document.getElementById('modelModal').classList.remove('open');
  document.body.style.overflow = '';
  if (modalSlideInterval) {
    clearInterval(modalSlideInterval);
    modalSlideInterval = null;
  }
}

function closeModelProfileOnOverlay(event) {
  if (event.target.id === 'modelModal') closeModelProfile();
}

/* ---------- Our Work photo lightbox ---------- */

function initWorkPhotos() {
  document.querySelectorAll('.work-photo').forEach(tile => {
    if (tile.querySelector('img')) {
      tile.classList.add('has-photo');
    }
  });
}

function openWorkPhoto(tile) {
  const img = tile.querySelector('img');
  if (!img) return; // still a placeholder, nothing to open yet

  const lightboxImg = document.getElementById('lightboxImg');
  lightboxImg.src = img.getAttribute('src');
  lightboxImg.alt = img.getAttribute('alt') || '';

  document.getElementById('workLightbox').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeWorkLightbox() {
  document.getElementById('workLightbox').classList.remove('open');
  document.body.style.overflow = '';
}

function closeWorkLightboxOnOverlay(event) {
  if (event.target.id === 'workLightbox') closeWorkLightbox();
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeModelProfile();
    closeWorkLightbox();
  }
});

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

function handleContact(event) {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);

  fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data).toString()
  })
    .then(response => {
      if (!response.ok) throw new Error('Form submission failed: ' + response.status);
      showToast("Thanks for reaching out — we'll be in touch shortly.");
      form.reset();
    })
    .catch(() => {
      showToast("Something went wrong — please email us directly instead.");
    });
}

function handleApply(event) {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);

  fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data).toString()
  })
    .then(response => {
      if (!response.ok) throw new Error('Form submission failed: ' + response.status);
      showToast("Application received — our scouting team will review it soon.");
      form.reset();
    })
    .catch(() => {
      showToast("Something went wrong — please email us directly instead.");
    });
}

// Load whichever page matches the URL hash on first visit (defaults to home)
document.addEventListener('DOMContentLoaded', async () => {
  const initial = window.location.hash.replace('#', '');
  const valid = ['home', 'about', 'work', 'models', 'join', 'contact'];
  showPage(valid.includes(initial) ? initial : 'home');

  await applyGalleryFolders();
  initModelCards();
  initWorkPhotos();
  buildHeroWall();
  buildCatTiles();
  initReveal();
});

/* ---------- Home redesign: photo wall, category tiles, scroll reveal ---------- */

function allModelPhotos() {
  const out = [];
  document.querySelectorAll('#models .model-card').forEach(card => {
    if (!card.querySelector('.model-img')) return;
    const list = card.dataset.images
      ? card.dataset.images.split(',').map(s => s.trim()).filter(Boolean)
      : [card.querySelector('.model-img').getAttribute('src')];
    list.forEach(src => out.push(src));
  });
  return out;
}

function buildHeroWall() {
  const wall = document.getElementById('heroWall');
  if (!wall) return;
  const photos = allModelPhotos().concat(
    Array.from(document.querySelectorAll('.work-photo img')).map(i => i.getAttribute('src'))
  );
  const tile = i => `<div class="wall-tile">${photos.length ? `<img src="${photos[i % photos.length]}" alt="">` : ''}</div>`;
  wall.innerHTML = [0, 1, 2, 3, 4].map(col => {
    const tiles = Array.from({ length: 8 }, (_, i) => tile(i + col * 2)).join('');
    return `<div class="wall-col"><div class="wall-track">${tiles}${tiles}</div></div>`;
  }).join('');
}

function buildCatTiles() {
  document.querySelectorAll('.cat-tile').forEach(t => {
    const img = document.querySelector(`.model-category[data-category-group="${t.dataset.cat}"] .model-img`);
    if (img) t.style.backgroundImage = `url("${img.getAttribute('src')}")`;
  });
}

function openCategory(cat) {
  showPage('models');
  filterModels(cat);
}

function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  els.forEach(e => io.observe(e));
}


/* ---------- Downloadable model card + per-model folder (ZIP) ---------- */

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  words.forEach(w => {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
    else line = test;
  });
  if (line) lines.push(line);
  return lines;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('could not load the photo ' + src));
    img.src = src;
  });
}

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise(resolve => setTimeout(resolve, ms))]);
}

function safeFileName(name) {
  return (name || 'Model').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'Model';
}

function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

async function renderModelCard() {
  try {
    await withTimeout(Promise.all([
      document.fonts.load('300 64px Fraunces'),
      document.fonts.load('400 30px Inter')
    ]), 1500);
  } catch (e) { /* fall back to system fonts */ }

  // Use the photo currently showing in the profile
  const active = document.querySelector('#modalGallery .modal-slide.active img');
  const src = active ? active.getAttribute('src') : currentModel.images[0];
  const img = await loadImage(src);

  const W = 1600, H = 900, S = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * S; canvas.height = H * S;
  const ctx = canvas.getContext('2d');
  ctx.scale(S, S);

  const gold = '#B5832F', ink = '#1E1A17', muted = '#7A7167';
  const setSpacing = v => { if ('letterSpacing' in ctx) ctx.letterSpacing = v; };

  ctx.fillStyle = '#F5F2EE';
  ctx.fillRect(0, 0, W, H);

  // Photo: 3:4 box, cropped from the top so faces stay in frame
  const px = 200, py = 90, pw = 540, ph = 720;
  const scale = Math.max(pw / img.width, ph / img.height);
  const sw = pw / scale, sh = ph / scale;
  ctx.drawImage(img, (img.width - sw) / 2, 0, sw, sh, px, py, pw, ph);

  // Name
  const x = 830;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = gold;
  ctx.font = '300 64px Fraunces, Georgia, serif';
  setSpacing('3px');
  let y = 190;
  wrapText(ctx, currentModel.name.toUpperCase(), 700).forEach(l => { ctx.fillText(l, x, y); y += 74; });
  ctx.fillRect(x, y - 38, 80, 3);

  // Details, one per line (Age, Location, Height, Weight...)
  ctx.fillStyle = muted;
  ctx.font = '400 32px Inter, Arial, sans-serif';
  setSpacing('1px');
  y += 40;
  currentModel.bio.split('\n').map(s => s.trim()).filter(Boolean).forEach(line => {
    wrapText(ctx, line.toUpperCase(), 700).forEach(l => { ctx.fillText(l, x, y); y += 50; });
  });

  // Brand, bottom right corner
  ctx.textAlign = 'right';
  ctx.fillStyle = gold;
  ctx.font = '300 96px Fraunces, Georgia, serif';
  setSpacing('14px');
  ctx.fillText('NOVA', W - 80 + 14, 770);
  ctx.fillStyle = ink;
  ctx.font = '500 28px Inter, Arial, sans-serif';
  setSpacing('7px');
  ctx.fillText('TALENT MANAGEMENT', W - 80 + 7, 820);

  return new Promise((resolve, reject) => {
    canvas.toBlob(b => b ? resolve(b) : reject(new Error('the image could not be created')), 'image/png');
  });
}

async function downloadModelCard() {
  if (!currentModel) return;
  try {
    const blob = await renderModelCard();
    downloadBlob(blob, safeFileName(currentModel.name) + '-Nova-Card.png');
  } catch (err) {
    console.error(err);
    showToast('Could not create the card: ' + err.message);
  }
}

/* Minimal ZIP writer (no libraries): a folder per model with the card and photos */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function buildZip(files) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  const d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();

  files.forEach(f => {
    const name = enc.encode(f.name);
    const crc = crc32(f.data), size = f.data.length;

    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
    lh.setUint16(8, 0, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
    lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), name, f.data);

    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
    ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, time, true);
    ch.setUint16(14, date, true); ch.setUint32(16, crc, true); ch.setUint32(20, size, true);
    ch.setUint32(24, size, true); ch.setUint16(28, name.length, true);
    ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), name);

    offset += 30 + name.length + size;
  });

  const cdSize = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}

async function downloadModelFolder() {
  if (!currentModel) return;
  try {
    showToast('Preparing the folder…');
    const folder = safeFileName(currentModel.name);
    const files = [];

    const card = await renderModelCard();
    files.push({ name: `${folder}/${folder}-Nova-Card.png`, data: new Uint8Array(await card.arrayBuffer()) });

    for (let i = 0; i < currentModel.images.length; i++) {
      try {
        const src = currentModel.images[i];
        const res = await fetch(src);
        if (!res.ok) continue;
        const ext = (src.split('?')[0].split('.').pop() || 'jpg').toLowerCase();
        files.push({ name: `${folder}/photos/${folder}-${i + 1}.${ext}`, data: new Uint8Array(await res.arrayBuffer()) });
      } catch (e) { /* skip a photo that can't be fetched */ }
    }

    downloadBlob(buildZip(files), folder + '.zip');
  } catch (err) {
    console.error(err);
    showToast('Could not create the folder: ' + err.message);
  }
}


/* ---------- Photo folders: data-folder="name" pulls every photo in images/name ---------- */

async function applyGalleryFolders() {
  const cards = document.querySelectorAll('.model-card[data-folder]');
  if (!cards.length) return;

  let manifest = {};
  try {
    const res = await fetch('gallery.json', { cache: 'no-cache' });
    if (res.ok) manifest = await res.json();
  } catch (e) { return; } // no gallery.json: cards keep their own data-images

  cards.forEach(card => {
    const list = manifest[(card.dataset.folder || '').trim().toLowerCase()];
    if (!list || !list.length) return;

    let img = card.querySelector('.model-img');
    if (!img) {
      img = document.createElement('img');
      img.className = 'model-img';
      img.alt = card.dataset.name || '';
      const placeholder = card.querySelector('.img-placeholder');
      if (placeholder) placeholder.replaceWith(img);
      else card.prepend(img);
    }
    img.src = list[0]; // first photo in the folder is the main photo
    card.dataset.images = list.join(', ');
  });
}
