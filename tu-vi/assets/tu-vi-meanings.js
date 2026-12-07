/* Rabbit Tarot — giải nghĩa cơ bản cho lá số Tử Vi (Nam phái).
   Lời văn do Rabbit Tarot tự viết, tóm tắt ý nghĩa phổ biến của cung và sao trong các sách Tử Vi
   tiếng Việt; không chép nguyên văn sách nào. Đây là gợi ý để đọc lá số, không phải luận đoán. */
(function (root) {
  'use strict';

  const CUNG = {
    'Mệnh': 'Cung gốc của lá số: tính cách, cách nghĩ, năng lực và hướng đi chung của cả đời người.',
    'Phụ Mẫu': 'Cha mẹ, người bề trên, sự che chở từ gia đình và mối quan hệ với cấp trên, thầy cô.',
    'Phúc Đức': 'Phúc phần của dòng họ, đời sống tinh thần, sự bình an trong lòng và tuổi thọ.',
    'Điền Trạch': 'Nhà cửa, đất đai, tài sản cố định và không khí trong gia đình.',
    'Quan Lộc': 'Công việc, học hành, sự nghiệp, cách làm việc và vị trí trong xã hội.',
    'Nô Bộc': 'Bạn bè, đồng nghiệp, cấp dưới, khách hàng và các mối quan hệ xã hội.',
    'Thiên Di': 'Đi xa, ra ngoài xã hội, cách người khác nhìn mình và cơ hội khi rời quê.',
    'Tật Ách': 'Sức khỏe, bệnh tật, tai nạn và những điều cần phòng tránh trong đời.',
    'Tài Bạch': 'Tiền bạc: cách kiếm, cách giữ và cách tiêu tiền.',
    'Tử Tức': 'Con cái, học trò, người mình nuôi dạy, và cả khả năng sáng tạo.',
    'Phu Thê': 'Tình duyên, hôn nhân, người bạn đời và cách mình yêu thương.',
    'Huynh Đệ': 'Anh chị em ruột và những người thân thiết như anh em.',
  };

  // tinh: bản chất; sang: khi miếu, vượng, đắc địa; ham: khi hãm địa
  const CHINH = {
    'Tử Vi': {
      tinh: 'Đế tinh, chủ về uy quyền, tự trọng và khả năng lãnh đạo. Người có Tử Vi thường điềm đạm, thích làm chủ và muốn được tôn trọng.',
      sang: 'Sáng sủa: phúc hậu, có uy tín, dễ được người khác giúp đỡ và giao trọng trách.',
      ham: 'Kém sáng: dễ cô độc, cố chấp, thích sĩ diện; cần các sao trợ giúp như Tả Hữu, Khôi Việt.',
    },
    'Liêm Trinh': {
      tinh: 'Chủ về nguyên tắc, kỷ luật và lòng tự trọng; vừa có tính chính trực vừa nhiều đam mê.',
      sang: 'Sáng sủa: liêm chính, quyết đoán, hợp với công việc pháp luật, quản lý, kỹ thuật.',
      ham: 'Kém sáng: nóng nảy, dễ vướng thị phi, kiện tụng; nên giữ chừng mực trong cảm xúc.',
    },
    'Thiên Đồng': {
      tinh: 'Phúc tinh, chủ về sự hiền hòa, dễ chịu, thích hưởng thụ và hay thay đổi.',
      sang: 'Sáng sủa: vui vẻ, nhân hậu, được hưởng phúc, cuộc sống tương đối êm.',
      ham: 'Kém sáng: thiếu kiên định, dễ bỏ dở, tuổi trẻ nhiều xáo trộn; càng về sau càng ổn.',
    },
    'Vũ Khúc': {
      tinh: 'Tài tinh, chủ về tiền bạc, ý chí và sự cứng cỏi; giỏi tính toán, làm việc thực tế.',
      sang: 'Sáng sủa: kiếm tiền giỏi, gan dạ, hợp kinh doanh, tài chính, kỹ thuật.',
      ham: 'Kém sáng: cứng nhắc, cô độc, tiền bạc vào ra thất thường; cần mềm mỏng hơn.',
    },
    'Thái Dương': {
      tinh: 'Mặt trời, chủ về danh tiếng, sự rộng lượng, bộc trực; liên quan tới cha và người nam trong nhà.',
      sang: 'Sáng sủa (sinh ban ngày càng tốt): thẳng thắn, hào phóng, có danh, dễ thành đạt.',
      ham: 'Kém sáng: vất vả, hao tâm tổn sức, dễ mang tiếng; nên chú ý mắt và huyết áp.',
    },
    'Thiên Cơ': {
      tinh: 'Chủ về trí tuệ, mưu lược, sự khéo léo và hay suy nghĩ; giỏi lập kế hoạch.',
      sang: 'Sáng sủa: thông minh, nhanh nhạy, hợp nghề cần tính toán, tư vấn, kỹ thuật.',
      ham: 'Kém sáng: nghĩ nhiều, lo xa, hay thay đổi nghề nghiệp; dễ mệt về thần kinh.',
    },
    'Thiên Phủ': {
      tinh: 'Kho tài lộc, chủ về sự ổn định, cẩn trọng, biết giữ gìn và tích lũy.',
      sang: 'Sáng sủa: phúc hậu, giữ được của, đời sống đầy đủ, được tin cậy.',
      ham: 'Kém sáng hoặc gặp Tuần Triệt: kho trống, dễ bảo thủ, tiền vào rồi ra.',
    },
    'Thái Âm': {
      tinh: 'Mặt trăng, chủ về điền sản, sự dịu dàng, tinh tế; liên quan tới mẹ và người nữ trong nhà.',
      sang: 'Sáng sủa (sinh ban đêm càng tốt): giàu cảm xúc, có nhà đất, tài chính vững.',
      ham: 'Kém sáng: đa sầu đa cảm, dễ thay đổi chỗ ở, cần giữ gìn sức khỏe và tâm trạng.',
    },
    'Tham Lang': {
      tinh: 'Chủ về ham muốn, tài giao tiếp, đa tài đa nghệ và sức hút với người khác.',
      sang: 'Sáng sủa: khéo léo, tháo vát, kiếm tiền giỏi, thành công muộn nhưng bền.',
      ham: 'Kém sáng: dễ sa đà vui chơi, tửu sắc, thiếu kiên nhẫn; cần kỷ luật bản thân.',
    },
    'Cự Môn': {
      tinh: 'Ám tinh, chủ về lời nói, tranh luận, sự nghi ngờ và khả năng phân tích.',
      sang: 'Sáng sủa: ăn nói sắc sảo, hợp nghề luật, giáo dục, truyền thông, tư vấn.',
      ham: 'Kém sáng: dễ thị phi, khẩu thiệt, hiểu lầm; nên cẩn trọng lời nói.',
    },
    'Thiên Tướng': {
      tinh: 'Ấn tinh, chủ về sự chính trực, trọng nghĩa, thích giúp người và có tinh thần trách nhiệm.',
      sang: 'Sáng sủa: được tin cậy, có địa vị, sống tử tế, hợp công việc phục vụ cộng đồng.',
      ham: 'Kém sáng: hay bao đồng, dễ chịu thiệt vì người khác, công việc không ổn định.',
    },
    'Thiên Lương': {
      tinh: 'Ấm tinh, chủ về sự che chở, lòng nhân hậu, tính hay khuyên bảo và giữ đạo lý.',
      sang: 'Sáng sủa: phúc thọ, gặp nạn có người giúp, hợp nghề y, giáo dục, tư vấn.',
      ham: 'Kém sáng: cô độc, phiêu bạt, hay lo chuyện người khác mà quên mình.',
    },
    'Thất Sát': {
      tinh: 'Tướng tinh, chủ về sự dũng mãnh, quyết liệt, dám nghĩ dám làm.',
      sang: 'Sáng sủa: có uy, gặp thời thì lập công lớn, hợp nghề cần bản lĩnh.',
      ham: 'Kém sáng: nóng vội, dễ gặp tai nạn, cuộc đời nhiều thăng trầm.',
    },
    'Phá Quân': {
      tinh: 'Hao tinh, chủ về phá cũ xây mới, thay đổi, mạo hiểm và tinh thần tiên phong.',
      sang: 'Sáng sủa: can đảm, đổi mới thành công, dám làm những việc người khác ngại.',
      ham: 'Kém sáng: bốc đồng, hao tán, quan hệ dễ đổ vỡ; cần suy nghĩ kỹ trước khi đổi.',
    },
  };

  const PHU = {
    'Tả Phù': 'Quý nhân trợ giúp, có người hỗ trợ, làm việc được người theo.',
    'Hữu Bật': 'Quý nhân trợ giúp, khéo cư xử, được người giúp đỡ âm thầm.',
    'Văn Xương': 'Văn tinh: học hành, thi cử, giấy tờ, khả năng viết lách.',
    'Văn Khúc': 'Văn tinh: tài ăn nói, nghệ thuật, sự mềm mại khéo léo.',
    'Thiên Khôi': 'Quý nhân dương: được người trên nâng đỡ, có cơ hội thăng tiến.',
    'Thiên Việt': 'Quý nhân âm: gặp người giúp đỡ đúng lúc, nhất là người khác giới.',
    'Lộc Tồn': 'Tài lộc bền, biết giữ của, tính cẩn thận; đi cùng Kình Đà nên hơi cô lập.',
    'Thiên Mã': 'Di chuyển, thay đổi, năng động; gặp Lộc thì "Lộc Mã giao trì", đi xa kiếm tiền.',
    'Kình Dương': 'Sát tinh: quyết liệt, cạnh tranh, dễ va chạm hoặc tai nạn do vật sắc.',
    'Đà La': 'Sát tinh: trì trệ, dây dưa, việc hay bị kéo dài; bền bỉ nếu đắc địa.',
    'Địa Không': 'Sát tinh: ý tưởng khác thường, dễ hao tán, mất mát bất ngờ.',
    'Địa Kiếp': 'Sát tinh: biến động mạnh, dễ phá sản hoặc thua lỗ nếu liều lĩnh.',
    'Hỏa Tinh': 'Sát tinh: nóng nảy, bộc phát, việc đến nhanh đi nhanh.',
    'Linh Tinh': 'Sát tinh: âm ỉ, bực bội trong lòng, trở ngại kéo dài.',
    'Đào Hoa': 'Duyên dáng, có sức hút, tình cảm phong phú.',
    'Hồng Loan': 'Tình duyên, hỷ sự, sự mềm mại, dễ mến.',
    'Thiên Hỷ': 'Niềm vui, tin mừng, hỷ sự trong nhà.',
    'Thiên Hình': 'Kỷ luật, pháp luật, phẫu thuật; hợp nghề y, quân đội, luật.',
    'Thiên Riêu': 'Đa tình, lãng mạn, đôi khi u uẩn; cần tiết chế.',
    'Cô Thần': 'Tính tự lập, dễ thấy cô đơn, thích một mình.',
    'Quả Tú': 'Ít chia sẻ, kín đáo, dễ thấy lẻ loi trong tình cảm.',
    'Long Trì': 'Học hành, tài hoa, thường đi đôi với Phượng Các báo tin vui.',
    'Phượng Các': 'Danh tiếng, nhà cửa đẹp, hỷ sự; cùng Long Trì là "Long Phượng".',
    'Ân Quang': 'Được ân huệ, được người giúp, quý nhân.',
    'Thiên Quý': 'Được quý nhân nâng đỡ, gặp nạn có người cứu.',
    'Tam Thai': 'Địa vị, sự thăng tiến, được tôn trọng.',
    'Bát Tọa': 'Địa vị, chỗ đứng vững, được nể trọng.',
    'Thai Phụ': 'Danh dự, bằng cấp, khen thưởng.',
    'Phong Cáo': 'Danh dự, được ghi nhận, khen thưởng.',
    'Quốc Ấn': 'Quyền hành, chức vụ, con dấu.',
    'Thiên Khốc': 'Buồn phiền, nước mắt; đắc địa lại chủ về danh tiếng.',
    'Thiên Hư': 'Hư hao, lo âu, trống trải; đắc địa thì bớt xấu.',
    'Tang Môn': 'Tang chế, buồn phiền; cần cẩn thận việc hiếu hỷ.',
    'Bạch Hổ': 'Nóng nảy, mạnh mẽ, dễ va chạm; đắc địa lại có uy.',
    'Thái Tuế': 'Lời nói có trọng lượng, nghiêm túc, dễ va chạm lời qua tiếng lại.',
    'Hoa Cái': 'Đẹp đẽ, có khiếu nghệ thuật, thích chưng diện, hướng nội.',
    'Thiên Quan': 'Quý nhân, phúc thiện, được che chở.',
    'Thiên Phúc': 'Quý nhân, phúc thiện, có duyên với tâm linh.',
    'Thiên Đức': 'Giải tinh: hóa giải điều xấu, lòng tốt được báo đáp.',
    'Nguyệt Đức': 'Giải tinh: hóa giải điều xấu, hiền hậu.',
    'Giải Thần': 'Giải tinh: gỡ rối, hóa giải tai họa nhỏ.',
    'Thiên Giải': 'Giải tinh: giảm nhẹ khó khăn.',
    'Địa Giải': 'Giải tinh: giảm nhẹ khó khăn về đất đai, nhà cửa.',
    'Thiên Tài': 'Năng khiếu, tài năng riêng.',
    'Thiên Thọ': 'Sống thọ, tính điềm đạm.',
    'Thiên Y': 'Liên quan y dược, chữa bệnh.',
    'Kiếp Sát': 'Rủi ro bất ngờ, cần đề phòng mất mát.',
    'Phá Toái': 'Hao tổn, đổ vỡ nhỏ, tính hay thay đổi.',
    'Lưu Hà': 'Cẩn thận sông nước, máu huyết.',
    'Thiên Trù': 'Ăn uống đầy đủ, có lộc ăn.',
    'Bác Sĩ': 'Thông minh, học rộng.',
    'Hỷ Thần': 'Tin vui, hỷ sự.',
    'Thanh Long': 'Tin vui, may mắn, nhất là khi gặp Lưu Hà.',
    'Tướng Quân': 'Uy dũng, thích chỉ huy.',
    'Bệnh Phù': 'Hay mệt mỏi, cần giữ sức khỏe.',
    'Đại Hao': 'Hao tán tiền bạc, chi tiêu lớn.',
    'Tiểu Hao': 'Hao tán nhỏ, tiêu xài vặt.',
    'Phục Binh': 'Bị người ngầm cản trở, cần cẩn trọng.',
    'Thiên La': 'Ràng buộc, vướng víu.',
    'Địa Võng': 'Ràng buộc, vướng víu.',
  };

  const HOA = {
    'Lộc': 'Hóa Lộc: tài lộc, thuận lợi, sinh sôi ở việc mà cung này chủ.',
    'Quyền': 'Hóa Quyền: quyền hành, chủ động, có tiếng nói ở việc mà cung này chủ.',
    'Khoa': 'Hóa Khoa: danh tiếng, học vấn, được người tin; gặp nạn hóa nhẹ.',
    'Kỵ': 'Hóa Kỵ: vướng mắc, ghen ghét, việc không trôi chảy; cũng là chỗ mình đeo đuổi.',
  };

  const TUAN_TRIET = {
    'Tuần': 'Tuần: làm giảm bớt cả cái tốt lẫn cái xấu của cung, rõ nhất trước khoảng 30 tuổi.',
    'Triệt': 'Triệt: chặn đứng, việc hay bị cản trở lúc đầu; ảnh hưởng mạnh thời trẻ.',
  };

  const VO_CHINH_DIEU = 'Cung không có chính tinh (vô chính diệu): mượn chính tinh ở cung đối diện để luận, việc của cung này thường thay đổi và phụ thuộc vào phụ tinh.';

  const BRIGHT = {M: 'miếu', V: 'vượng', 'Đ': 'đắc', B: 'bình', H: 'hãm'};

  /** Đoạn giải nghĩa cơ bản (HTML) cho một cung. */
  function cungHtml(chart, i) {
    const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const p = chart.palaces[i];
    const out = [`<p class="tv-m-cung">${esc(CUNG[p.fn] || '')}</p>`];
    let stars = p.chinh, borrowed = false;
    if (!stars.length) { stars = chart.palaces[(i + 6) % 12].chinh; borrowed = true; out.push(`<p>${VO_CHINH_DIEU}</p>`); }
    for (const s of stars) {
      const m = CHINH[s.n]; if (!m) continue;
      const good = s.b && 'MVĐ'.includes(s.b);
      out.push(`<p><b>${esc(s.n)}${s.b ? ' (' + BRIGHT[s.b] + ')' : ''}${borrowed ? ' · mượn' : ''}.</b> ${esc(m.tinh)} ${esc(s.b && s.b !== 'B' ? (good ? m.sang : m.ham) : '')}</p>`);
    }
    const notes = [];
    for (const s of [...p.chinh, ...p.phu, ...p.sat]) if (s.hoa) notes.push(HOA[s.hoa] + ` (đi cùng ${s.n})`);
    for (const s of [...p.sat, ...p.phu]) if (PHU[s.n] && ['Tả Phù', 'Hữu Bật', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt', 'Lộc Tồn', 'Thiên Mã', 'Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh', 'Đào Hoa', 'Hồng Loan', 'Thiên Hình', 'Thiên Riêu', 'Cô Thần', 'Quả Tú'].includes(s.n)) notes.push(`${s.n}: ${PHU[s.n]}`);
    for (const t of p.tt || []) notes.push(TUAN_TRIET[t]);
    if (notes.length) out.push(`<ul class="tv-m-list">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`);
    return out.join('');
  }

  const api = {CUNG, CHINH, PHU, HOA, TUAN_TRIET, VO_CHINH_DIEU, cungHtml};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TuViNghia = api;
})(typeof window !== 'undefined' ? window : globalThis);
