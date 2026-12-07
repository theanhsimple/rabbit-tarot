/* Rabbit Tarot — trang lập lá số Tử Vi.
   Lá số tính bằng tu-vi-engine.js ngay trên trình duyệt. Phần luận giải đầy đủ đi qua máy chủ
   RT_TUVI_API (worker/): tạo đơn → mã QR chuyển khoản → SePay báo tiền về → máy chủ viết bài. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const CHI = TuVi.CHI;
  const POS = {5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4], 9: [2, 4], 10: [3, 4], 11: [4, 4], 0: [4, 3], 1: [4, 2], 2: [4, 1], 3: [3, 1], 4: [2, 1]};
  const BRIGHT = {M: 'miếu', V: 'vượng', 'Đ': 'đắc', B: 'bình', H: 'hãm'};
  const HOA = {'Lộc': 'loc', 'Quyền': 'quyen', 'Khoa': 'khoa', 'Kỵ': 'ky'};
  const API = (window.RT_TUVI_API || '').replace(/\/+$/, '');
  const ZALO = '/#zalo';

  const form = $('#tvForm'), err = $('#tvFormErr');
  let chart = null, input = null, sel = 0, cells = {}, curDv = -1;

  /* ---------------- form ---------------- */
  form.lich.forEach(r => r.addEventListener('change', () => { $('#fNhuanWrap').hidden = form.lich.value !== 'am'; }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    err.textContent = '';
    const ngay = +form.ngay.value, thang = +form.thang.value, nam = +form.nam.value, gio = form.gio.value;
    if (!ngay || !thang || !nam) return fail('Bạn nhập đủ ngày, tháng, năm sinh nhé.', form.ngay);
    if (!/^\d{2}:\d{2}$/.test(gio)) return fail('Bạn nhập giờ sinh nhé. Nếu không nhớ phút, chọn giờ tròn.', form.gio);
    const next = {
      ten: form.ten.value.trim(), gioiTinh: form.gt.value, amLich: form.lich.value === 'am', thangNhuan: $('#fNhuan').checked,
      ngay, thang, nam, gio: TuVi.chiGioTuDongHo(+gio.slice(0, 2)), gioDongHo: gio,
    };
    try { show(next, true); } catch (ex) { fail(ex.message || 'Ngày giờ sinh chưa hợp lệ.', form.ngay); }
  });
  function fail(msg, el) { err.textContent = msg; if (el) el.focus(); }

  /* ---------------- render ---------------- */
  function show(inp, scroll) {
    const c = TuVi.lapLaSo(inp);
    chart = c; input = inp;
    writeUrl(inp);
    const now = new Date();
    const namXem = TuVi.solarToLunar(now.getDate(), now.getMonth() + 1, now.getFullYear())[2];
    curDv = TuVi.daiVanHienTai(c, namXem).cung;
    const tuoi = namXem - c.am.nam + 1;

    $('#resH').textContent = inp.ten || `${c.input.gioiTinh} mệnh, sinh ${c.label.duong}`;
    const facts = [
      ['Dương lịch', `${c.label.duong}${inp.gioDongHo ? ', ' + inp.gioDongHo : ''}`],
      ['Âm lịch', `${c.label.am}, giờ ${CHI[inp.gio - 1]}`],
      ['Tứ trụ', `${c.canChi.nam} · ${c.canChi.thang} · ${c.canChi.ngay} · ${c.canChi.gio}`],
      ['Bản mệnh', `${c.banMenh}`],
      ['Cục', `${c.cuc} (${c.menhCuc})`],
      ['Mệnh · Thân', `Mệnh tại ${CHI[c.menh]} · Thân cư ${c.thanCu}`],
      ['Âm dương', `${c.amDuong} · ${c.amDuongMenh}`],
      ['Đại vận hiện tại', curDv >= 0 ? `${c.palaces[curDv].dv} tuổi, cung ${c.palaces[curDv].fn}` : `Chưa vào vận (${tuoi} tuổi)`],
    ];
    $('#tvFacts').innerHTML = facts.map(([k, v]) => `<div><dt class="label">${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#tvCName').textContent = inp.ten || 'Lá số Tử Vi';
    $('#tvCLines').innerHTML = [
      `${c.input.gioiTinh} · ${inp.gioDongHo ? inp.gioDongHo + ', ' : ''}${c.label.duong}`,
      `Âm lịch ${c.label.am}, giờ ${c.canChi.gio}`,
      `${c.banMenh} · ${c.cuc}`,
    ].map(l => `<p>${esc(l)}</p>`).join('');

    const grid = $('#tvGrid');
    grid.querySelectorAll('.tv-cell').forEach(n => n.remove());
    cells = {};
    for (let i = 0; i < 12; i++) {
      const p = c.palaces[i], [r, col] = POS[i];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tv-cell' + (i === c.menh ? ' is-menh' : '') + (i === curDv ? ' is-dv' : '');
      b.style.gridRow = r; b.style.gridColumn = col;
      b.setAttribute('aria-label', `${p.fn}, cung ${p.can} ${CHI[i]}`);
      const main = p.chinh.length ? p.chinh.map(s => starLine(s)).join('') : '<span class="tv-empty">Vô chính diệu</span>';
      const minor = [...p.phu.filter(s => s.hoa || IMPORTANT.has(s.n)).map(s => esc(s.n) + (s.hoa ? ` <span class="hoa ${HOA[s.hoa]}">${s.hoa}</span>` : '')),
        ...p.sat.map(s => `<span class="sat">${esc(s.n)}</span>`)].join(', ');
      const tags = [i === c.than ? '<span class="tv-tag than">Thân</span>' : '', ...p.tt.map(t => `<span class="tv-tag">${t}</span>`)].join('');
      b.innerHTML = `<span class="tv-top"><span class="tv-fn">${esc(p.fn)}</span><span class="tv-chi">${p.can} ${CHI[i]}</span></span>
        <span class="tv-main">${main}</span>
        <span class="tv-minor">${minor}</span>
        <span class="tv-foot">${tags ? `<span class="tv-tags">${tags}</span>` : ''}<span class="tv-bottom"><span>ĐV ${p.dv}</span><span>${esc(p.ts)}</span></span></span>`;
      b.addEventListener('click', () => select(i, true));
      grid.appendChild(b);
      cells[i] = b;
    }
    $('#tvResult').hidden = false;
    select(c.menh, false);
    renderPay();
    if (scroll) $('#tvResult').scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  const IMPORTANT = new Set(['Tả Phù', 'Hữu Bật', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt', 'Lộc Tồn', 'Thiên Mã', 'Đào Hoa', 'Hồng Loan']);
  const hoaBadge = h => h ? `<span class="hoa ${HOA[h]}">${h}</span>` : '';
  const starLine = (s, long) => `<span class="tv-star">${esc(s.n)}<sup>${s.b ? (long ? BRIGHT[s.b] : s.b) : ''}</sup>${hoaBadge(s.hoa)}</span>`;

  function select(i, fromUser) {
    sel = i;
    const trio = [(i + 4) % 12, (i + 8) % 12], opp = (i + 6) % 12;
    for (let k = 0; k < 12; k++) {
      cells[k].classList.toggle('is-sel', k === i);
      cells[k].classList.toggle('is-trio', trio.includes(k));
      cells[k].classList.toggle('is-opp', k === opp);
      cells[k].setAttribute('aria-pressed', k === i);
    }
    const p = chart.palaces[i];
    const name = k => `${chart.palaces[k].fn} (${CHI[k]})`;
    const minorLine = list => list.map(s => esc(s.n) + (s.b && s.b !== 'B' ? ` <small>${BRIGHT[s.b]}</small>` : '') + (s.hoa ? ' ' + hoaBadge(s.hoa) : '')).join(', ');
    $('#tvPanelFn').textContent = p.fn + (i === chart.than ? ' · Thân' : '');
    $('#tvPanelSub').textContent = `${p.can} ${CHI[i]} · Đại vận ${p.dv}${i === curDv ? ' (hiện tại)' : ''} · ${p.ts}`;
    $('#tvPanelStars').innerHTML = `
      <dt>Chính tinh</dt><dd>${p.chinh.length ? p.chinh.map(s => starLine(s, true)).join('') : '<span class="tv-empty">Vô chính diệu</span>'}</dd>
      <dt>Phụ tinh</dt><dd>${minorLine(p.phu) || '—'}</dd>
      ${p.sat.length ? `<dt>Sát tinh</dt><dd><span class="sat">${minorLine(p.sat)}</span></dd>` : ''}
      ${p.tt.length ? `<dt>Tuần, Triệt</dt><dd>${p.tt.join(', ')}</dd>` : ''}
      <dt>Tam hợp</dt><dd>${trio.map(name).join(', ')}</dd>
      <dt>Xung chiếu</dt><dd>${name(opp)}</dd>`;
    const box = $('#tvPanelReading');
    box.innerHTML = `<h4>Giải nghĩa cơ bản</h4>${TuViNghia.cungHtml(chart, i)}`;
    if (fromUser) { box.classList.remove('fade-in'); void box.offsetWidth; box.classList.add('fade-in'); }
    if (fromUser && matchMedia('(max-width:1000px)').matches) $('#tvPanel').scrollIntoView({behavior: 'smooth', block: 'start'});
  }
  $('#tvPrev').addEventListener('click', () => select((sel + 11) % 12, true));
  $('#tvNext').addEventListener('click', () => select((sel + 1) % 12, true));

  /* ---------------- URL ---------------- */
  const pad = n => String(n).padStart(2, '0');
  function writeUrl(i) {
    const q = new URLSearchParams(location.search);
    q.set('ns', `${i.nam}-${pad(i.thang)}-${pad(i.ngay)}`);
    q.set('gs', i.gioDongHo); q.set('gt', i.gioiTinh);
    i.amLich ? q.set('al', i.thangNhuan ? 'nhuan' : '1') : q.delete('al');
    i.ten ? q.set('ten', i.ten) : q.delete('ten');
    history.replaceState(null, '', '?' + q.toString() + location.hash);
  }
  function readUrl() {
    const q = new URLSearchParams(location.search);
    const m = (q.get('ns') || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), g = q.get('gs') || '';
    if (!m || !/^\d{2}:\d{2}$/.test(g)) return null;
    const i = {nam: +m[1], thang: +m[2], ngay: +m[3], gioDongHo: g, gio: TuVi.chiGioTuDongHo(+g.slice(0, 2)),
      gioiTinh: q.get('gt') === 'nam' ? 'nam' : 'nu', amLich: !!q.get('al'), thangNhuan: q.get('al') === 'nhuan', ten: q.get('ten') || ''};
    form.ten.value = i.ten; form.gt.value = i.gioiTinh; form.lich.value = i.amLich ? 'am' : 'duong';
    $('#fNhuanWrap').hidden = !i.amLich; $('#fNhuan').checked = i.thangNhuan;
    form.ngay.value = i.ngay; form.thang.value = i.thang; form.nam.value = i.nam; form.gio.value = g;
    return i;
  }

  /* ---------------- paid reading ---------------- */
  const pay = $('#tvPay');
  const fmt = n => Number(n).toLocaleString('vi-VN') + 'đ';
  const keyOf = i => [i.nam, i.thang, i.ngay, i.gio, i.gioiTinh, i.amLich ? 1 : 0, i.thangNhuan ? 1 : 0].join('-');
  const store = {
    get: () => { try { return JSON.parse(localStorage.getItem('rt-tuvi-orders') || '{}'); } catch { return {}; } },
    put(k, v) { const all = store.get(); all[k] = v; try { localStorage.setItem('rt-tuvi-orders', JSON.stringify(all)); } catch {} },
  };
  let pollTimer = null;

  function renderPay() {
    clearTimeout(pollTimer);
    $('#tvRead').hidden = true;
    if (!API) {
      pay.innerHTML = `<div class="tv-offer"><div><h3>Luận giải chi tiết cho lá số này</h3>
        <p>Rabbit Tarot đọc trọn lá số và viết riêng cho bạn mười chủ đề, kèm đại vận và hai năm tới.</p></div>
        <a class="btn btn-primary" href="${ZALO}">Đặt luận giải qua Zalo</a></div>`;
      return;
    }
    const q = new URLSearchParams(location.search);
    const saved = store.get()[keyOf(input)];
    const order = q.get('don') && q.get('k') ? {id: q.get('don'), token: q.get('k')} : saved;
    if (order) return track(order);
    pay.innerHTML = `<div class="tv-offer"><div><h3>Luận giải đầy đủ · 50.000đ</h3>
      <p>Khoảng 2.000 từ, viết riêng cho lá số này. Chuyển khoản bằng mã QR, bài luận giải tự hiện ra sau khi tiền về, thường trong vòng một phút. Bạn lưu được đường link để đọc lại.</p></div>
      <div class="tv-offer-act"><button class="btn btn-primary" type="button" id="tvBuy">Xem luận giải đầy đủ</button><p class="err" role="alert"></p></div></div>`;
    $('#tvBuy').addEventListener('click', buy);
  }

  async function buy(e) {
    const btn = e.currentTarget, perr = btn.parentNode.querySelector('.err');
    btn.disabled = true; btn.textContent = 'Đang tạo đơn…'; perr.textContent = '';
    try {
      const r = await fetch(API + '/orders', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({input})});
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Chưa tạo được đơn.');
      const order = {id: d.id, token: d.token, qr: d.qr, bank: d.bank, amount: d.amount};
      store.put(keyOf(input), order);
      track(order);
    } catch (ex) {
      perr.textContent = ex.message || 'Chưa tạo được đơn, bạn thử lại nhé.';
      btn.disabled = false; btn.textContent = 'Xem luận giải đầy đủ';
    }
  }

  function orderLink(o) {
    const q = new URLSearchParams(location.search);
    q.set('don', o.id); q.set('k', o.token);
    return location.origin + location.pathname + '?' + q.toString() + '#luan-giai';
  }

  function showQr(o) {
    const link = orderLink(o);
    pay.innerHTML = `<div class="tv-qr">
      ${o.qr ? `<img src="${esc(o.qr)}" alt="Mã QR chuyển khoản ${fmt(o.amount)}, nội dung ${esc(o.id)}" width="280" height="280">` : ''}
      <div class="tv-qr-info">
        <h3>Quét mã để thanh toán</h3>
        <dl class="tv-kv">
          ${o.bank ? `<dt>Ngân hàng</dt><dd>${esc(o.bank.name)}</dd><dt>Số tài khoản</dt><dd>${esc(o.bank.account)}</dd><dt>Chủ tài khoản</dt><dd>${esc(o.bank.holder)}</dd>` : ''}
          <dt>Số tiền</dt><dd>${fmt(o.amount || 50000)}</dd>
          <dt>Nội dung</dt><dd><b class="tv-memo">${esc(o.id)}</b></dd>
        </dl>
        <p class="tv-hint">Giữ đúng nội dung <b>${esc(o.id)}</b> để hệ thống nhận ra đơn của bạn. Trang này tự cập nhật khi tiền về.</p>
        <p class="tv-wait"><span class="tv-dot"></span>Đang chờ thanh toán…</p>
        <p class="tv-hint">Lưu đường link này để mở lại bài luận giải bất cứ lúc nào: <a href="${esc(link)}">${esc(link)}</a></p>
      </div></div>`;
  }

  async function track(o) {
    clearTimeout(pollTimer);
    let s;
    try {
      const r = await fetch(`${API}/orders/${encodeURIComponent(o.id)}?k=${encodeURIComponent(o.token)}`);
      s = await r.json();
      if (r.status === 404) { store.put(keyOf(input), undefined); return renderPayFresh(); }
      if (!r.ok) throw new Error(s.error);
    } catch {
      if (!pay.querySelector('.tv-qr')) showQr(o);
      pollTimer = setTimeout(() => track(o), 8000);
      return;
    }
    if (s.status === 'pending') {
      if (!pay.querySelector('.tv-qr')) showQr({...o, amount: s.amount});
      if (s.paid > 0) pay.querySelector('.tv-wait').innerHTML = `<span class="tv-dot"></span>Đã nhận ${fmt(s.paid)}, còn thiếu ${fmt(s.amount - s.paid)}.`;
      pollTimer = setTimeout(() => track(o), 4000);
    } else if (s.status === 'ready') {
      showReading(s.reading, o);
    } else if (s.status === 'writing') {
      showWriting();
      pollTimer = setTimeout(() => track(o), 6000);
    } else {
      write(o, s);
    }
  }
  function renderPayFresh() { const u = new URL(location.href); u.searchParams.delete('don'); u.searchParams.delete('k'); history.replaceState(null, '', u); renderPay(); }

  function showWriting() {
    pay.innerHTML = `<div class="tv-offer tv-writing"><div><h3>Đã nhận thanh toán. Đang viết luận giải…</h3>
      <p>Bài viết riêng cho lá số của bạn, thường mất một đến ba phút. Bạn cứ để trang mở.</p></div><span class="tv-spin" aria-hidden="true"></span></div>`;
  }

  async function write(o, s) {
    if (s && s.status === 'failed' && s.error) {
      pay.innerHTML = `<div class="tv-offer"><div><h3>Chưa viết xong bài luận giải</h3><p>${esc(s.error)} Bạn đã thanh toán, nên bấm thử lại không mất thêm phí.</p></div>
        <div class="tv-offer-act"><button class="btn btn-primary" type="button">Viết lại</button><a class="nav-link" href="${ZALO}">Nhắn Zalo cho Rabbit Tarot</a></div></div>`;
      pay.querySelector('button').addEventListener('click', () => write(o, null));
      return;
    }
    showWriting();
    try {
      const r = await fetch(`${API}/orders/${encodeURIComponent(o.id)}/write?k=${encodeURIComponent(o.token)}`, {method: 'POST'});
      const d = await r.json();
      if (d.status === 'ready') return showReading(d.reading, o);
      if (d.status === 'writing') { pollTimer = setTimeout(() => track(o), 6000); return; }
      write(o, d);
    } catch {
      pollTimer = setTimeout(() => track(o), 8000);
    }
  }

  function showReading(rd, o) {
    const link = orderLink(o);
    pay.innerHTML = `<div class="tv-summary"><p class="tv-lead">${esc(rd.summary || '')}</p>
      <p class="tv-hint">Đường link để đọc lại: <a href="${esc(link)}">${esc(link)}</a></p></div>`;
    const ids = rd.topics.map((t, k) => 'cd-' + (k + 1));
    $('#tvToc').innerHTML = rd.topics.map((t, k) => `<li><a href="#${ids[k]}"><b>${k + 1}</b>${esc(t.title)}</a></li>`).join('');
    $('#tvArticle').innerHTML = rd.topics.map((t, k) => `<section id="${ids[k]}" aria-labelledby="${ids[k]}-h"><span class="label">Luận giải</span>
      <h3 id="${ids[k]}-h">${esc(t.title)}</h3>${t.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}</section>`).join('')
      + '<p class="tv-note">Tử Vi mô tả xu hướng, không phải sự kiện chắc chắn. Luận giải mang tính tham khảo, không thay thế tư vấn y tế, pháp lý hay tài chính.</p>';
    $('#tvRead').hidden = false;
    const links = [...$('#tvToc').querySelectorAll('a')];
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.setAttribute('aria-current', a.hash === '#' + e.target.id));
    }), {rootMargin: '-30% 0px -60% 0px'});
    $('#tvArticle').querySelectorAll('section').forEach(sec => io.observe(sec));
  }

  /* ---------------- start ---------------- */
  const fromUrl = readUrl();
  if (fromUrl) { try { show(fromUrl, false); if (location.hash === '#luan-giai') $('#luan-giai').scrollIntoView(); } catch { /* ignore bad links */ } }
})();
