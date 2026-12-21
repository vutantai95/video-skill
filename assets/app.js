(function () {
  'use strict';

  const cfg = window.SITE_CONFIG;
  if (!cfg) return;

  const fmtVnd = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0)) + 'đ';

  // Generate or restore a short persistent 4-digit order suffix per browser session
  const ORDER_KEY = 'vskill_order_suffix';
  let orderSuffix = sessionStorage.getItem(ORDER_KEY);
  if (!orderSuffix || !/^\d{4}$/.test(orderSuffix)) {
    orderSuffix = String(Math.floor(1000 + Math.random() * 9000));
    sessionStorage.setItem(ORDER_KEY, orderSuffix);
  }

  let selectedPkg = cfg.packages[0];
  let currentMemo = '';
  let currentQrDataUri = '';

  function getMemo(pkg) {
    return `${pkg.memoPrefix} ${orderSuffix}`;
  }

  function renderPricing() {
    const grid = document.getElementById('pricingGrid');
    grid.innerHTML = cfg.packages
      .map((pkg, idx) => {
        const isFeatured = idx === 1;
        return `
          <article class="price-card ${isFeatured ? 'featured' : ''}">
            <div>
              <span class="price-badge">${pkg.badge}</span>
              <h3>${pkg.name}</h3>
              <p class="price-tagline">${pkg.tagline}</p>
              <div class="price-amount-row">
                <span class="price-now">${fmtVnd(pkg.price)}</span>
                ${pkg.originalPrice ? `<span class="price-old">${fmtVnd(pkg.originalPrice)}</span>` : ''}
              </div>
              <ul class="price-features">
                ${pkg.features.map((f) => `<li>${f}</li>`).join('')}
              </ul>
            </div>
            <button type="button" class="btn ${isFeatured ? 'btn-primary' : 'btn-secondary'} btn-full select-pkg-btn" data-pkg-id="${pkg.id}">
              Chọn ${pkg.shortName} &amp; Thanh toán →
            </button>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('.select-pkg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectPackage(btn.dataset.pkgId);
        document.getElementById('thanh-toan').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function renderTabs() {
    const tabs = document.getElementById('pkgTabs');
    tabs.innerHTML = cfg.packages
      .map(
        (pkg) => `
        <button type="button" class="pkg-tab ${pkg.id === selectedPkg.id ? 'active' : ''}" data-pkg-id="${pkg.id}">
          <strong>${pkg.shortName}</strong>
          <span>${fmtVnd(pkg.price)}</span>
        </button>
      `
      )
      .join('');

    tabs.querySelectorAll('.pkg-tab').forEach((btn) => {
      btn.addEventListener('click', () => selectPackage(btn.dataset.pkgId));
    });
  }

  function buildConfirmMessage() {
    const email = (document.getElementById('buyerEmail').value || '').trim() || '(chưa nhập email)';
    const contact = (document.getElementById('buyerContact').value || '').trim();
    const lines = [
      'XÁC NHẬN CHUYỂN KHOẢN MUA BỘ SKILL TẠO VIDEO AI (V13)',
      `- Gói đăng ký: ${selectedPkg.name}`,
      `- Số tiền: ${fmtVnd(selectedPkg.price)}`,
      `- Mã đơn / Nội dung CK: ${currentMemo}`,
      `- Email nhận bộ Skill: ${email}`,
    ];
    if (contact) lines.push(`- Zalo / Telegram hỗ trợ: ${contact}`);
    lines.push('- Đã chuyển khoản qua ngân hàng Techcombank (vui lòng đính kèm ảnh biên lai nếu có).');
    return lines.join('\n');
  }

  function syncConfirmLinks() {
    const subject = `[AI Video Skill] Xac nhan don ${currentMemo} - ${selectedPkg.shortName}`;
    const body = buildConfirmMessage();
    const mailHref = `mailto:${cfg.supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    document.getElementById('confirmEmailBtn').href = mailHref;

    const zaloBtn = document.getElementById('confirmZaloBtn');
    if (cfg.zaloUrl) {
      zaloBtn.href = cfg.zaloUrl;
      zaloBtn.classList.remove('hidden');
    }
    const tgBtn = document.getElementById('confirmTgBtn');
    if (cfg.telegramUrl) {
      tgBtn.href = cfg.telegramUrl;
      tgBtn.classList.remove('hidden');
    }
  }

  function selectPackage(pkgId) {
    const found = cfg.packages.find((p) => p.id === pkgId);
    if (!found) return;
    selectedPkg = found;
    currentMemo = getMemo(selectedPkg);

    document.querySelectorAll('#pkgTabs .pkg-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.pkgId === selectedPkg.id);
    });

    document.getElementById('sumPkgName').textContent = selectedPkg.shortName;
    document.getElementById('sumOrderCode').textContent = currentMemo;
    document.getElementById('sumAmount').textContent = fmtVnd(selectedPkg.price);

    document.getElementById('qrBankTop').textContent = cfg.bankName.toUpperCase();
    document.getElementById('bankNameVal').textContent = cfg.bankName;
    document.getElementById('bankAccVal').textContent = cfg.accountDisplay;
    document.getElementById('bankOwnerVal').textContent = cfg.accountOwner;
    document.getElementById('bankAmtVal').textContent = fmtVnd(selectedPkg.price);
    document.getElementById('bankMemoVal').textContent = currentMemo;

    currentQrDataUri = window.VietQrOffline.toSvgDataUri(
      cfg.bankCode,
      cfg.accountNumber,
      selectedPkg.price,
      currentMemo
    );
    document.getElementById('vietqrImg').src = currentQrDataUri;

    syncConfirmLinks();
  }

  function copyText(text, triggerBtn) {
    navigator.clipboard.writeText(text).then(() => {
      if (triggerBtn) {
        const old = triggerBtn.textContent;
        triggerBtn.textContent = 'Đã copy ✓';
        triggerBtn.classList.add('copied');
        setTimeout(() => {
          triggerBtn.textContent = old;
          triggerBtn.classList.remove('copied');
        }, 1600);
      }
    });
  }

  function downloadQrPng() {
    if (!currentQrDataUri) return;
    const img = new Image();
    img.onload = function () {
      const w = 720;
      const h = 900;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VIETQR · ' + cfg.bankName.toUpperCase(), w / 2, 58);

      ctx.drawImage(img, 90, 90, 540, 540);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 30px monospace';
      ctx.fillText(cfg.accountDisplay, w / 2, 686);

      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(cfg.accountOwner, w / 2, 728);

      ctx.fillStyle = '#e04d3a';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText(fmtVnd(selectedPkg.price), w / 2, 782);

      ctx.fillStyle = '#475569';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('Noi dung CK: ' + currentMemo, w / 2, 830);

      const link = document.createElement('a');
      link.download = `VietQR_${currentMemo.replace(/\s+/g, '_')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = currentQrDataUri;
  }

  // Wire events
  renderPricing();
  renderTabs();
  selectPackage(cfg.packages[0].id);

  document.getElementById('footerEmailLink').textContent = cfg.supportEmail;
  document.getElementById('footerEmailLink').href = `mailto:${cfg.supportEmail}`;

  document.getElementById('buyerEmail').addEventListener('input', syncConfirmLinks);
  document.getElementById('buyerContact').addEventListener('input', syncConfirmLinks);

  document.querySelectorAll('.copy-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.copyTarget;
      if (target === 'acc') copyText(cfg.accountNumber, btn);
      else if (target === 'amt') copyText(String(selectedPkg.price), btn);
      else if (target === 'memo') copyText(currentMemo, btn);
    });
  });

  document.getElementById('downloadQrBtn').addEventListener('click', downloadQrPng);

  document.getElementById('confirmEmailBtn').addEventListener('click', (e) => {
    const emailInput = document.getElementById('buyerEmail');
    const fb = document.getElementById('confirmFeedback');
    if (!emailInput.value.trim()) {
      e.preventDefault();
      emailInput.focus();
      fb.style.color = '#fbbf24';
      fb.textContent = 'Vui lòng nhập Email nhận bộ Skill ở mục số 2 trước khi gửi xác nhận.';
      return;
    }
    syncConfirmLinks();
    fb.style.color = '#34d399';
    fb.textContent = 'Đang mở ứng dụng Email với thông tin đơn hàng điền sẵn. Bạn cũng có thể bấm "Copy tin nhắn xác nhận" bên cạnh.';
  });

  document.getElementById('copyConfirmBtn').addEventListener('click', () => {
    const fb = document.getElementById('confirmFeedback');
    copyText(buildConfirmMessage(), document.getElementById('copyConfirmBtn'));
    fb.style.color = '#34d399';
    fb.textContent = `Đã copy mẫu xác nhận cho mã đơn ${currentMemo}. Bạn hãy dán gửi về ${cfg.supportEmail} nhé!`;
  });
})();
