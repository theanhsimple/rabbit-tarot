/* Rabbit Tarot — Tử Vi reading page.
   The chart (#tvChart) is public. The reading (#tvVault) is AES-GCM encrypted with a key
   derived from the password (PBKDF2-SHA256); it is decrypted in the browser only. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const chart = JSON.parse($('#tvChart').textContent);
  const vault = JSON.parse($('#tvVault').textContent);
  const P = chart.palaces;                       // indexed by chi: 0 = Tý … 11 = Hợi
  const CHI = ['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
  // traditional 4×4 layout: [row, col] for each chi
  const POS = {5:[1,1],6:[1,2],7:[1,3],8:[1,4],9:[2,4],10:[3,4],11:[4,4],0:[4,3],1:[4,2],2:[4,1],3:[3,1],4:[2,1]};
  const BRIGHT = {M:'miếu', V:'vượng', 'Đ':'đắc', B:'bình', H:'hãm'};
  const HOA = {'Lộc':'loc','Quyền':'quyen','Khoa':'khoa','Kỵ':'ky'};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const hoaBadge = h => h ? `<span class="hoa ${HOA[h]}">${h}</span>` : '';
  const starLine = (s, long) => `<span class="tv-star">${esc(s.n)}<sup>${long ? BRIGHT[s.b] : s.b}</sup>${hoaBadge(s.hoa)}</span>`;
  const minorHtml = p => [...p.phu.map(esc), ...p.sat.map(s => `<span class="sat">${esc(s)}</span>`)].join(', ');

  let reading = null;      // decrypted { cung, topics }
  let sel = chart.menh;

  /* ---------- chart ---------- */
  const grid = $('#tvGrid');
  const cells = {};
  for (let i = 0; i < 12; i++) {
    const p = P[i], [r, c] = POS[i];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tv-cell' + (i === chart.menh ? ' is-menh' : '');
    b.style.gridRow = r; b.style.gridColumn = c;
    b.dataset.i = i;
    b.setAttribute('aria-label', `${p.fn}, cung ${p.can} ${CHI[i]}`);
    const main = p.chinh.length ? p.chinh.map(s => starLine(s)).join('') : '<span class="tv-empty">Vô chính diệu</span>';
    const tags = [i === chart.than ? '<span class="tv-tag than">Thân</span>' : '', ...(p.tt || []).map(t => `<span class="tv-tag">${t}</span>`)].join('');
    b.innerHTML = `<span class="tv-top"><span class="tv-fn">${esc(p.fn)}</span><span class="tv-chi">${p.can} ${CHI[i]}</span></span>
      <span class="tv-main">${main}</span>
      <span class="tv-minor">${minorHtml(p)}</span>
      <span class="tv-foot">${tags ? `<span class="tv-tags">${tags}</span>` : ''}<span class="tv-bottom"><span>${p.dv ? 'ĐV ' + p.dv : ''}</span><span>${esc(p.ts)}</span></span></span>`;
    b.addEventListener('click', () => select(i, true));
    grid.appendChild(b);
    cells[i] = b;
  }

  function select(i, fromUser) {
    sel = i;
    const trio = [(i + 4) % 12, (i + 8) % 12], opp = (i + 6) % 12;
    for (let k = 0; k < 12; k++) {
      const el = cells[k];
      el.classList.toggle('is-sel', k === i);
      el.classList.toggle('is-trio', trio.includes(k));
      el.classList.toggle('is-opp', k === opp);
      el.setAttribute('aria-pressed', k === i);
    }
    renderPanel();
    if (fromUser && matchMedia('(max-width:1000px)').matches) $('#tvPanel').scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  /* ---------- panel ---------- */
  function renderPanel() {
    const i = sel, p = P[i];
    const trio = [(i + 4) % 12, (i + 8) % 12], opp = (i + 6) % 12;
    const name = k => `${P[k].fn} (${CHI[k]})`;
    $('#tvPanelFn').textContent = p.fn + (i === chart.than ? ' · Thân' : '');
    $('#tvPanelSub').textContent = `${p.can} ${CHI[i]}${p.dv ? ' · Đại vận ' + p.dv : ''} · ${p.ts}`;
    const main = p.chinh.length
      ? p.chinh.map(s => starLine(s, true)).join('')
      : '<span class="tv-empty">Vô chính diệu</span> <span class="label">mượn sao cung ' + CHI[opp] + '</span>';
    $('#tvPanelStars').innerHTML = `
      <dt>Chính tinh</dt><dd>${main}</dd>
      <dt>Phụ tinh</dt><dd>${p.phu.map(esc).join(', ') || '—'}</dd>
      ${p.sat.length ? `<dt>Sát tinh</dt><dd><span class="sat">${p.sat.map(esc).join(', ')}</span></dd>` : ''}
      ${p.tt && p.tt.length ? `<dt>Tuần, Triệt</dt><dd>${p.tt.join(', ')}</dd>` : ''}
      <dt>Tam hợp</dt><dd>${trio.map(name).join(', ')}</dd>
      <dt>Xung chiếu</dt><dd>${name(opp)}</dd>`;
    const box = $('#tvPanelReading');
    if (reading) {
      box.innerHTML = `<h4>Luận giải</h4>${reading.cung[i]}`;
      box.classList.remove('fade-in'); void box.offsetWidth; box.classList.add('fade-in');
    } else {
      box.innerHTML = '';
      box.appendChild(lockBox(false));
    }
  }
  $('#tvPrev').addEventListener('click', () => select((sel + 11) % 12));
  $('#tvNext').addEventListener('click', () => select((sel + 1) % 12));

  /* ---------- lock ---------- */
  const LOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>';
  let lockN = 0;
  function lockBox(big) {
    const id = 'tvPw' + (++lockN);
    const wrap = document.createElement('div');
    wrap.className = 'tv-lock' + (big ? ' big' : '');
    wrap.innerHTML = `<div class="tv-lock-title">${LOCK_SVG}<span>${big ? 'Kết quả luận giải đã được khóa' : 'Luận giải cung này đã được khóa'}</span></div>
      <p>Nhập mật khẩu Rabbit Tarot gửi cho bạn để xem toàn bộ luận giải.</p>
      <form novalidate>
        <label class="sr-only" for="${id}">Mật khẩu</label>
        <input id="${id}" type="password" autocomplete="current-password" placeholder="Mật khẩu" required>
        <button class="btn btn-primary" type="submit">Mở khóa</button>
      </form>
      <p class="err" role="alert"></p>`;
    const form = $('form', wrap), input = $('input', wrap), btn = $('button', wrap), err = $('.err', wrap);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!input.value) { err.textContent = 'Bạn chưa nhập mật khẩu.'; input.focus(); return; }
      btn.disabled = true; btn.textContent = 'Đang mở…'; err.textContent = '';
      try {
        reading = await decrypt(input.value);
        onUnlocked();
      } catch (ex) {
        err.textContent = ex && ex.message === 'nocrypto'
          ? 'Trình duyệt này không hỗ trợ giải mã. Hãy mở trang bằng https trên trình duyệt mới.'
          : 'Mật khẩu chưa đúng. Kiểm tra lại chữ hoa, chữ thường và ký tự đặc biệt.';
        input.setAttribute('aria-invalid', 'true'); input.select();
        btn.disabled = false; btn.textContent = 'Mở khóa';
      }
    });
    input.addEventListener('input', () => input.removeAttribute('aria-invalid'));
    return wrap;
  }

  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function decrypt(password) {
    if (!(window.crypto && crypto.subtle)) throw new Error('nocrypto');
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: b64(vault.salt), iterations: vault.iter},
      base, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b64(vault.iv)}, key, b64(vault.ct));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  /* ---------- reading ---------- */
  function onUnlocked() {
    renderPanel();
    const toc = $('#tvToc'), art = $('#tvArticle');
    $('#tvReadLock').hidden = true;
    $('#tvRead').hidden = false;
    toc.innerHTML = reading.topics.map((t, k) => `<li><a href="#${t.id}"><b>${k + 1}</b>${esc(t.title)}</a></li>`).join('');
    art.innerHTML = reading.topics.map(t => `<section id="${t.id}" aria-labelledby="${t.id}-h"><span class="label">Kết quả luận giải</span><h3 id="${t.id}-h">${esc(t.title)}</h3>${t.html}</section>`).join('');
    art.classList.add('fade-in');
    const links = [...toc.querySelectorAll('a')];
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.setAttribute('aria-current', a.hash === '#' + e.target.id));
      const cur = links.find(a => a.hash === '#' + e.target.id);
      if (cur && matchMedia('(max-width:1000px)').matches) toc.scrollTo({left: cur.parentNode.offsetLeft - (toc.clientWidth - cur.offsetWidth) / 2, behavior: 'smooth'});
    }), {rootMargin: '-30% 0px -60% 0px'});
    art.querySelectorAll('section').forEach(s => io.observe(s));
    const h = location.hash.slice(1);
    if (h && document.getElementById(h)) document.getElementById(h).scrollIntoView();
  }

  $('#tvReadLock').appendChild(lockBox(true));
  select(chart.menh);
})();
