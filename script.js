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

  currentModel = { name, category, instagram, bio: card.dataset.bio || '', images };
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

let toastTimer = null;
function showToast(message, duration = 3200) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  if (duration) toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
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

/* ---------- Z-Card (agency comp card) as an A4 PDF, built with html2pdf.js ---------- */

// Edit these once and every card updates
const AGENCY_CONTACT = {
  email: 'booking@novatalent.co.za',
  whatsapp: '+27 71 658 8202',
  instagram: '@talent_nova',
  website: 'novatalent.co.za',
  location: 'Johannesburg, South Africa'
};

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Crops a photo to an exact size (face-friendly, from the top) and shrinks it, so big phone photos stay light
async function cropPhoto(src, w, h) {
  try {
    const img = await loadImage(src);
    const S = 2, c = document.createElement('canvas');
    c.width = w * S; c.height = h * S;
    const scale = Math.max(c.width / img.width, c.height / img.height);
    const sw = c.width / scale, sh = c.height / scale;
    c.getContext('2d').drawImage(img, (img.width - sw) / 2, 0, sw, sh, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9);
  } catch (e) {
    console.error(e);
    return null;
  }
}

function buildZCard(model, pics) {
  const GOLD = '#B5832F', INK = '#1E1A17', MUTED = '#7A7167';
  const SERIF = 'Fraunces,Georgia,serif', SANS = 'Inter,Arial,sans-serif';
  const C = AGENCY_CONTACT;

  const rows = [], notes = [];
  model.bio.split('\n').map(s => s.trim()).filter(Boolean).forEach(line => {
    const i = line.indexOf(':');
    if (i > 0 && i < 24) rows.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    else notes.push(line);
  });
  try {
    if (model.instagram) {
      const handle = new URL(model.instagram).pathname.split('/').filter(Boolean)[0];
      if (handle) rows.push(['Instagram', '@' + handle]);
    }
  } catch (e) { /* ignore a link that is not a full URL */ }

  const photo = (data, w, h) => data
    ? `<img src="${data}" width="${w}" height="${h}" style="display:block;width:${w}px;height:${h}px">`
    : `<div style="width:${w}px;height:${h}px;background:#E4DDD3"></div>`;
  const label = t => `<div style="margin-bottom:10px;font-size:10px;font-weight:500;letter-spacing:4px;text-transform:uppercase;color:${MUTED}">${t}</div>`;
  const nameSize = model.name.length > 22 ? 32 : 42;
  const foot = (t, body) => `<div><div style="margin-bottom:2px;font-size:8px;font-weight:500;letter-spacing:3px;text-transform:uppercase;color:${MUTED}">${t}</div>${body}</div>`;

  return `<div style="width:794px;height:1122px;box-sizing:border-box;padding:40px 44px;background:#F5F2EE;color:${INK};display:flex;flex-direction:column;overflow:hidden;font-family:${SANS}">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;height:56px">
      <div style="font-family:${SERIF};font-size:34px;font-weight:300;letter-spacing:10px;color:${GOLD};line-height:1">NOVA
        <div style="font-family:${SANS};font-size:8px;font-weight:500;letter-spacing:4px;color:${MUTED};margin-top:6px">TALENT MANAGEMENT</div></div>
      <div style="font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${MUTED}">${escapeHtml(model.category || '')}</div>
    </div>
    <div style="height:84px;padding-top:20px;box-sizing:border-box">
      <div style="font-family:${SERIF};font-size:${nameSize}px;font-weight:300;letter-spacing:3px;line-height:1.05;color:${GOLD};text-transform:uppercase">${escapeHtml(model.name)}</div>
      <div style="width:60px;height:2px;background:${GOLD};margin-top:12px"></div>
    </div>
    <div style="display:flex;gap:30px;margin-top:10px;height:${pics.mainH}px">
      ${photo(pics.main, 450, pics.mainH)}
      <div style="flex:1;overflow:hidden">
        ${label('Statistics')}
        ${rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;align-items:baseline;padding:9px 0;border-bottom:1px solid #D9D0C4"><span style="font-size:9px;letter-spacing:2px;text-transform:uppercase;color:${MUTED}">${escapeHtml(k)}</span><span style="font-family:${SERIF};font-size:17px;font-weight:300">${escapeHtml(v)}</span></div>`).join('')}
        ${notes.length ? `<div style="margin-top:14px;font-size:11px;line-height:1.6;color:${MUTED}">${notes.map(escapeHtml).join('<br>')}</div>` : ''}
      </div>
    </div>
    ${pics.shots.length ? `<div style="margin-top:22px">${label('Portfolio')}<div style="display:flex;gap:10px">${pics.shots.map(s => photo(s, pics.shotW, 262)).join('')}</div></div>` : ''}
    <div style="flex:1"></div>
    <div style="height:92px;margin-top:18px;padding-top:14px;box-sizing:border-box;border-top:1px solid ${GOLD};display:flex;justify-content:space-between;font-size:10px;line-height:1.7">
      ${foot('Bookings', `${escapeHtml(C.email)}<br>WhatsApp ${escapeHtml(C.whatsapp)}`)}
      ${foot('Follow', `${escapeHtml(C.instagram)}<br>${escapeHtml(C.website)}`)}
      ${foot('Based in', escapeHtml(C.location))}
    </div>
  </div>`;
}

async function renderZCardPdf() {
  if (typeof html2pdf === 'undefined') {
    throw new Error('the PDF tool did not load (check your internet connection)');
  }
  try { await withTimeout(document.fonts.ready, 1500); } catch (e) { /* use fallback fonts */ }

  const imgs = currentModel.images;
  const n = Math.min(4, Math.max(0, imgs.length - 1));       // 3 to 4 portfolio shots when available
  const mainH = n ? 470 : 690;
  const shotW = n ? Math.floor((706 - 10 * (n - 1)) / n) : 0;
  const [main, ...shots] = await Promise.all([
    cropPhoto(imgs[0], 450, mainH),
    ...imgs.slice(1, 1 + n).map(src => cropPhoto(src, shotW, 262))
  ]);

  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none';
  stage.innerHTML = buildZCard(currentModel, { main, shots, mainH, shotW });
  document.body.appendChild(stage);

  try {
    await Promise.all(Array.from(stage.querySelectorAll('img')).map(i => i.decode ? i.decode().catch(() => {}) : null));
    const work = html2pdf().set({
      margin: 0,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#F5F2EE', logging: false },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all'] }
    }).from(stage.firstElementChild).outputPdf('blob');
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('it took too long, please try again')), 45000));
    return await Promise.race([work, timeout]);
  } finally {
    stage.remove();
  }
}

async function downloadModelCard() {
  if (!currentModel) return;
  try {
    showToast('Preparing the Z-Card… this can take a few seconds', 0);
    const blob = await renderZCardPdf();
    downloadBlob(blob, safeFileName(currentModel.name) + '-Nova-Z-Card.pdf');
    showToast('Z-Card downloaded ✓');
  } catch (err) {
    console.error(err);
    showToast('Could not create the Z-Card: ' + err.message, 9000);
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
    showToast('Preparing the folder… this can take up to 30 seconds', 0);
    const folder = safeFileName(currentModel.name);
    const files = [];

    const card = await renderZCardPdf();
    files.push({ name: `${folder}/${folder}-Nova-Z-Card.pdf`, data: new Uint8Array(await card.arrayBuffer()) });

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
    showToast('Folder downloaded ✓');
  } catch (err) {
    console.error(err);
    showToast('Could not create the folder: ' + err.message, 9000);
  }
}


/* ---------- Photo folders: data-folder="name" pulls every photo in images/name ---------- */

function probeImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

/* Fallback when there is no gallery.json (for example when testing on your own computer):
   looks for photos numbered 1, 2, 3... inside the folder, with or without a prefix. */
async function findNumberedPhotos(folder, prefix) {
  const exts = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'];
  const prefixes = prefix ? [prefix, ''] : [''];
  for (const pre of prefixes) {
    const found = [];
    for (let n = 1; n <= 30; n++) {
      let hit = null;
      for (const ext of exts) {
        const src = `images/${folder}/${pre}${n}.${ext}`;
        if (await probeImage(src)) { hit = src; break; }
      }
      if (!hit) break;
      found.push(hit);
    }
    if (found.length) return found;
  }
  return [];
}

async function applyGalleryFolders() {
  const cards = document.querySelectorAll('.model-card[data-folder]');
  if (!cards.length) return;

  let manifest = {};
  try {
    const res = await fetch('gallery.json', { cache: 'no-cache' });
    if (res.ok) manifest = await res.json();
  } catch (e) { manifest = {}; } // no gallery.json (e.g. opened from your computer)

  await Promise.all(Array.from(cards).map(async card => {
    const folder = (card.dataset.folder || '').trim();
    let list = manifest[folder.toLowerCase()];
    if (!list || !list.length) list = await findNumberedPhotos(folder, (card.dataset.prefix || '').trim());
    if (!list.length) return;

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
  }));
}
