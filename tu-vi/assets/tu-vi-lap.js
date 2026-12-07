/* Rabbit Tarot — trang lập lá số Tử Vi.
   Lá số tính bằng tu-vi-engine.js ngay trên trình duyệt; không gửi dữ liệu đi đâu. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const CHI = TuVi.CHI;
  const POS = {5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4], 9: [2, 4], 10: [3, 4], 11: [4, 4], 0: [4, 3], 1: [4, 2], 2: [4, 1], 3: [3, 1], 4: [2, 1]};
  const BRIGHT = {M: 'miếu', V: 'vượng', 'Đ': 'đắc', B: 'bình', H: 'hãm'};
  const HOA = {'Lộc': 'loc', 'Quyền': 'quyen', 'Khoa': 'khoa', 'Kỵ': 'ky'};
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

  /* ---------------- luận giải chi tiết qua Zalo ---------------- */
  function renderPay() {
    $('#tvPay').innerHTML = `<div class="tv-offer"><div><h3>Luận giải chi tiết cho lá số này</h3>
      <p>Rabbit Tarot đọc trọn lá số và viết riêng cho bạn mười chủ đề: tính cách, sự nghiệp, tài chính, tình duyên, gia đình, sức khỏe, đại vận và hai năm tới.</p></div>
      <a class="btn btn-primary" href="${ZALO}">Đặt luận giải qua Zalo</a></div>`;
  }

  /* ---------------- start ---------------- */
  const fromUrl = readUrl();
  if (fromUrl) { try { show(fromUrl, false); } catch { /* ignore bad links */ } }
})();
