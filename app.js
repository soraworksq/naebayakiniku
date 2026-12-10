/* YAKINIKU NAEBA — visitor menu, language and local meal planner. */
(() => {
  'use strict';

  const items = Array.isArray(window.MENU_DATA) ? window.MENU_DATA : [];
  const byId = new Map(items.map(item => [item.id, item]));
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const yen = value => `¥${Number(value).toLocaleString('ja-JP')}`;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, Number.isFinite(Number(value)) ? Math.floor(Number(value)) : min));
  const storageKey = 'naeba-meal-list-v1';
  const languageKey = 'naeba-language-v1';
  const categories = [
    ['all', 'すべて', 'All'],
    ['recommended', 'おすすめ', 'Highlights'],
    ['beef', '牛肉・盛り合わせ', 'Beef & platters'],
    ['pork-chicken', '豚肉・鶏肉', 'Pork & chicken'],
    ['hormone', 'ホルモン', 'Offal'],
    ['seafood-vegetables', '海鮮・焼き野菜', 'Seafood & vegetables'],
    ['side', 'サラダ・一品', 'Salads & sides'],
    ['rice-soup', 'ご飯・麺・スープ', 'Rice, noodles & soup'],
    ['kids-dessert', 'お子様・デザート', 'Kids & desserts'],
    ['drinks', 'ドリンク', 'Drinks']
  ];
  const plus = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const minus = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 12h14"/></svg>';
  const remove = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6"/></svg>';
  const detailEnglish = {
    '肉90g＋ねぎ塩だれ': '90g beef with scallion & salt sauce',
    '肉80g＋卵1個': '80g beef with one egg',
    '肉80g＋ねぎ盛り': '80g beef with scallions',
    '90g・1本': 'One sausage · 90g',
    '450g・2〜3人向け': '450g · for 2–3 people',
    '300g・2人向け': '300g · for 2 people',
    '240g・2人向け': '240g · for 2 people',
    '1皿': 'One plate',
    '玉ねぎ・キャベツ・ピーマン・きのこ': 'Onion, cabbage, green pepper & mushrooms',
    '2尾': 'Two prawns',
    '2個': 'Two pieces',
    '小鉢': 'Small bowl',
    '白菜・大根・きゅうり': 'Cabbage, radish & cucumber',
    'もやし・ほうれん草・にんじん': 'Bean sprouts, spinach & carrots',
    'シェア皿': 'Sharing plate',
    '小皿': 'Small plate',
    '包み野菜1皿': 'One plate of lettuce for wrapping',
    '中200g／大300gは399円': 'Regular 200g · large 300g ¥399',
    '1人前': 'One serving',
    '肉80g＋ご飯200g': '80g beef with 200g rice',
    '肉60g＋ご飯150g': '60g beef with 150g rice',
    '肉60g＋スープ': '60g beef with soup',
    '肉60g＋麺': '60g beef with noodles',
    '小丼・辛味なし': 'Small bowl · non-spicy',
    '中ジョッキ649円／大ジョッキ999円': 'Regular mug ¥649 · large mug ¥999',
    '中瓶1本': 'One medium bottle',
    '小瓶または缶1本': 'One small bottle or can',
    '通常グラス549円／メガ899円': 'Regular ¥549 · mega ¥899',
    '通常グラス499円／メガ799円': 'Regular ¥499 · mega ¥799',
    '通常グラス': 'Regular glass',
    '1杯': 'One glass',
    '1合・冷／燗': '180ml · chilled or warm',
    'ロック・水割り・お湯割り': 'On the rocks, with water or hot water',
    'ロック・ソーダ割り': 'On the rocks or with soda',
    '1合': '180ml',
    '1杯・温／冷': 'One cup · hot or iced'
  };
  const tagEnglish = { '看板': 'Signature', '数量限定': 'Limited', '新潟県産': 'From Niigata', '499円': '¥499', '2〜3人向け': 'For 2–3', '2人向け': 'For 2', '辛味なし': 'Non-spicy', 'ノンアルコール': 'Alcohol-free' };
  let lang = 'ja';
  let activeCategory = 'beef';
  let query = '';
  let meal = {};
  let people = 2;
  let activeProduct = null;
  let toastTimer;
  let opener = null;
  let observer;

  try {
    if (localStorage.getItem(languageKey) === 'en') lang = 'en';
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && typeof saved === 'object') {
      people = clamp(saved.people || 2, 1, 12);
      if (saved.items && typeof saved.items === 'object') {
        for (const [id, count] of Object.entries(saved.items)) {
          if (byId.has(id) && Number.isFinite(Number(count)) && Number(count) > 0) meal[id] = clamp(count, 1, 99);
        }
      }
    }
  } catch (_) { /* Browsing and estimation also work when storage is unavailable. */ }

  const t = (ja, en) => lang === 'en' ? en : ja;
  const nameOf = item => lang === 'en' ? item.en : item.name;
  const portionOf = item => lang === 'en' ? (detailEnglish[item.detail] || item.detail) : item.detail;
  const tagOf = item => lang === 'en' ? (tagEnglish[item.tag] || item.tag) : item.tag;
  const categoryOf = key => {
    const category = categories.find(c => c[0] === key);
    return category ? category[lang === 'en' ? 2 : 1] : '';
  };
  const normalize = value => String(value).normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).trim();

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({ items: meal, people })); } catch (_) { /* Session state remains available. */ }
  }

  function toast(message) {
    const target = $('toast');
    if (!target) return;
    placeToast();
    clearTimeout(toastTimer);
    target.textContent = message;
    target.classList.add('is-visible');
    toastTimer = setTimeout(() => target.classList.remove('is-visible'), 3000);
  }

  function placeToast() {
    const target = $('toast');
    const host = document.querySelector('dialog[open]') || document.body;
    if (target && target.parentElement !== host) host.append(target);
  }

  function scrollToMenu() {
    $('menu')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  }

  function renderTabs() {
    const target = $('menu-tabs');
    if (!target) return;
    target.setAttribute('aria-label', t('メニューのカテゴリー', 'Menu categories'));
    target.innerHTML = categories.map(([key, ja, en]) => `<button class="menu-tab${activeCategory === key ? ' is-active' : ''}" type="button" data-category="${key}" aria-pressed="${activeCategory === key}">${esc(lang === 'en' ? en : ja)}</button>`).join('');
  }

  function filteredItems() {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (words.length) {
      return items.filter(item => {
        const haystack = normalize([item.name, item.en, item.detail, item.tag, categoryOf(item.category), item.price].join(' '));
        return words.every(word => haystack.includes(word));
      });
    }
    if (activeCategory === 'all') return items;
    if (activeCategory === 'recommended') return items.filter(item => item.tag || ['A001', 'A003', 'A026', 'A007', 'A090'].includes(item.id));
    return items.filter(item => item.category === activeCategory);
  }

  function renderMenu() {
    const target = $('menu-results');
    if (!target) return;
    const visible = filteredItems();
    target.innerHTML = visible.map(item => {
      const label = item.tag ? `<span class="menu-item-label">${esc(tagOf(item))}</span>` : '';
      const photo = item.image ? `<img class="menu-item-photo" src="assets/${esc(item.image)}" alt="${esc(nameOf(item))}${t('のイメージ', ' concept image')}" loading="lazy" width="720" height="480">` : '';
      return `<article class="menu-item${item.image ? ' has-photo' : ''}">
        <button class="item-main" type="button" data-detail="${esc(item.id)}" aria-label="${esc(nameOf(item))}${t('の詳細を見る', ': view details')}">
          ${photo}<span class="menu-item-body">${label}<span class="menu-item-title">${esc(nameOf(item))}</span>
          <span class="menu-item-en" lang="${lang === 'en' ? 'ja' : 'en'}">${esc(lang === 'en' ? item.name : item.en)}</span>
          <span class="menu-item-detail">${esc(portionOf(item))}</span>
          <span class="menu-item-bottom"><span class="menu-item-price">${yen(item.price)}<small>${t('税込', 'incl. tax')}</small></span></span></span>
        </button>
        <button class="item-add" type="button" data-add="${esc(item.id)}" aria-label="${esc(nameOf(item))}${t('を食べたいリストに追加', ': add to my meal list')}">${plus}</button>
      </article>`;
    }).join('');
    if ($('menu-empty')) $('menu-empty').hidden = visible.length > 0;
    if ($('menu-count')) $('menu-count').textContent = query.trim()
      ? t(`全メニューから ${visible.length} 品`, `${visible.length} results across all categories`)
      : t(`${categoryOf(activeCategory)} · ${visible.length} 品`, `${categoryOf(activeCategory)} · ${visible.length} items`);
    if ($('clear-search')) $('clear-search').hidden = !query.trim();
  }

  function renderProduct() {
    const item = byId.get(activeProduct);
    const target = $('product-content');
    if (!item || !target) return;
    const description = item.id === 'A026'
      ? t('USカルビ・豚カルビ・国産鶏ももを各150g。みんなで楽しめる、牛・豚・鶏の450g盛り合わせ。', '150g each of US kalbi, pork belly and Japanese chicken thigh. A 450g platter made for sharing.')
      : item.id === 'A027'
        ? t('USカルビ120g、牛サガリ100g、和牛80g。3つのおいしさを楽しめる牛肉盛り合わせ。', 'US kalbi 120g, beef hanger steak 100g and wagyu 80g. Three beef cuts to enjoy together.')
        : '';
    target.innerHTML = `${item.image ? `<img class="product-image" src="assets/${esc(item.image)}" alt="${esc(nameOf(item))}${t('のイメージ', ' concept image')}" width="720" height="480">` : ''}
      <div class="product-info"><span class="product-kicker">${esc(categoryOf(item.category))}</span>
      <h2 class="product-name" id="product-title">${esc(nameOf(item))}</h2>
      <p class="product-english" lang="${lang === 'en' ? 'ja' : 'en'}">${esc(lang === 'en' ? item.name : item.en)}</p>
      <p class="product-detail">${esc(portionOf(item))}</p>
      ${description ? `<p class="product-description">${esc(description)}</p>` : ''}
      <p class="product-price">${yen(item.price)} <small>${t('税込', 'incl. tax')}</small></p>
      <button class="product-add btn btn-red" type="button" data-add="${esc(item.id)}">${plus}<span>${t('食べたいリストに追加', 'Add to my meal list')}</span></button>
      <p class="product-note">${t('表示価格は計画中の税込価格です。写真は盛り付けのイメージです。肉の重量は加熱前の目安です。アレルギー情報は提供開始前にご確認ください。', 'Prices are planned, tax-inclusive prices. Photos are serving concepts. Meat weights are approximate, before cooking. Confirm allergy information before service begins.')}</p>
      ${/大|メガ/.test(item.detail) ? `<p class="product-note">${t('食べたいリストには通常サイズの価格で追加されます。', 'The meal list uses the regular-size price.')}</p>` : ''}</div>`;
    $('product-dialog')?.setAttribute('aria-labelledby', 'product-title');
  }

  function showDialog(dialog, source) {
    if (!dialog) return;
    closeMobileMenu();
    const openDialog = document.querySelector('dialog[open]');
    if (openDialog && openDialog !== dialog) openDialog.close();
    opener = source || document.activeElement;
    if (!dialog.open) dialog.showModal();
    placeToast();
    document.body.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
  }

  function openProduct(id, source) {
    if (!byId.has(id)) return;
    activeProduct = id;
    renderProduct();
    showDialog($('product-dialog'), source);
  }

  function addItem(id) {
    if (!byId.has(id)) return;
    if ((meal[id] || 0) >= 99) {
      toast(t('同じ商品は99点まで追加できます。', 'You can add up to 99 of each item.'));
      return;
    }
    meal[id] = (meal[id] || 0) + 1;
    save();
    renderList();
    toast(t(`${byId.get(id).name}をリストに追加しました`, `${byId.get(id).en} added to your list`));
  }

  function total() {
    return Object.entries(meal).reduce((sum, [id, quantity]) => sum + (byId.get(id)?.price || 0) * quantity, 0);
  }

  function renderList() {
    const entries = Object.entries(meal).filter(([id, quantity]) => byId.has(id) && quantity > 0);
    const count = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
    document.querySelectorAll('.list-count').forEach(badge => { badge.textContent = count; badge.setAttribute('aria-label', t(`${count}点`, `${count} items`)); });
    if ($('list-total')) $('list-total').textContent = yen(total());
    if ($('list-per-person')) $('list-per-person').textContent = yen(Math.ceil(total() / people));
    if ($('people-count')) $('people-count').value = people;
    if ($('list-empty')) $('list-empty').hidden = count > 0;
    if ($('list-summary')) $('list-summary').hidden = count === 0;
    if ($('clear-list')) $('clear-list').disabled = count === 0;
    if ($('copy-list')) $('copy-list').disabled = count === 0;
    if (!$('list-items')) return;
    $('list-items').innerHTML = entries.map(([id, quantity]) => {
      const item = byId.get(id);
      return `<div class="list-item" data-list-item="${esc(id)}"><div class="list-item-info"><h3 class="list-item-name">${esc(nameOf(item))}</h3><p class="list-item-detail">${esc(portionOf(item))} · ${yen(item.price)}</p></div>
      <button class="remove-item" type="button" data-remove="${esc(id)}" aria-label="${esc(nameOf(item))}${t('を削除', ': remove')}">${remove}</button>
      <div class="quantity-control"><button class="quantity-button" type="button" data-decrement="${esc(id)}" aria-label="${esc(nameOf(item))}${t('の数量を減らす', ': decrease quantity')}">${minus}</button><span aria-label="${t('数量', 'Quantity')}">${quantity}</span><button class="quantity-button" type="button" data-increment="${esc(id)}" ${quantity >= 99 ? 'disabled' : ''} aria-label="${esc(nameOf(item))}${t('の数量を増やす', ': increase quantity')}">${plus}</button></div><strong class="list-item-price">${yen(item.price * quantity)}</strong></div>`;
    }).join('');
  }

  function changeQuantity(id, delta, source) {
    if (!byId.has(id)) return;
    meal[id] = clamp((meal[id] || 0) + delta, 0, 99);
    if (!meal[id]) delete meal[id];
    save();
    const action = source?.hasAttribute('data-increment') ? 'data-increment' : 'data-decrement';
    renderList();
    const replacement = $('list-items')?.querySelector(`[${action}="${id}"]`);
    if (replacement && !replacement.disabled) replacement.focus();
    else if (source) $('list-dialog')?.querySelector('[data-close]')?.focus();
  }

  function closeMobileMenu() {
    $('main-nav')?.classList.remove('is-open');
    $('mobile-menu-toggle')?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
  }

  function applyLanguage() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-ja][data-en]').forEach(element => {
      element.textContent = element.dataset[lang];
    });
    document.querySelectorAll('[data-placeholder-ja][data-placeholder-en]').forEach(element => {
      element.placeholder = element.dataset[lang === 'en' ? 'placeholderEn' : 'placeholderJa'];
    });
    document.querySelectorAll('[data-aria-ja][data-aria-en]').forEach(element => {
      element.setAttribute('aria-label', element.dataset[lang === 'en' ? 'ariaEn' : 'ariaJa']);
    });
    if ($('menu-search')) {
      $('menu-search').placeholder = t('カルビ、冷麺、ビール…', 'Search kalbi, noodles, beer…');
      $('menu-search').setAttribute('aria-label', t('メニューを検索', 'Search the menu'));
    }
    if ($('lang-toggle')) {
      $('lang-toggle').textContent = lang === 'ja' ? 'EN' : 'JP';
      $('lang-toggle').setAttribute('aria-label', lang === 'ja' ? 'Switch to English' : '日本語に切り替える');
    }
    if ($('clear-search')) $('clear-search').setAttribute('aria-label', t('検索をクリア', 'Clear search'));
    if ($('mobile-menu-toggle')) $('mobile-menu-toggle').setAttribute('aria-label', t('ナビゲーションを開閉', 'Toggle navigation'));
    $('main-nav')?.setAttribute('aria-label', t('メインナビゲーション', 'Main navigation'));
    document.querySelectorAll('.dialog-close').forEach(button => button.setAttribute('aria-label', t('閉じる', 'Close')));
    document.querySelectorAll('.list-open').forEach(button => button.setAttribute('aria-label', t('食べたいリストを開く', 'Open my picks')));
    renderTabs();
    renderMenu();
    document.querySelectorAll('[data-detail]').forEach(button => {
      const item = byId.get(button.dataset.detail);
      if (item) button.setAttribute('aria-label', `${nameOf(item)}${t('の詳細を見る', ': view details')}`);
    });
    renderList();
    if (activeProduct && $('product-dialog')?.open) renderProduct();
    try { localStorage.setItem(languageKey, lang); } catch (_) { /* Language stays active for this session. */ }
  }

  async function copyList() {
    if (!Object.keys(meal).length) return;
    const lines = [t('焼肉 苗場｜食べたいリスト', 'YAKINIKU NAEBA | My meal list')];
    Object.entries(meal).forEach(([id, quantity]) => {
      const item = byId.get(id);
      if (item) lines.push(`${nameOf(item)} × ${quantity}  ${yen(item.price * quantity)}`);
    });
    lines.push('', t(`合計目安（税込）：${yen(total())}`, `Estimated total (incl. tax): ${yen(total())}`));
    lines.push(t(`${people}人で1人あたり約${yen(Math.ceil(total() / people))}`, `For ${people}: approx. ${yen(Math.ceil(total() / people))} per person`));
    lines.push(t('※計画中のメニュー・価格です。注文・予約は送信されません。', 'Planned menu and prices. This list does not place an order or reservation.'));
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(lines.join('\n'));
      toast(t('食べたいリストをコピーしました', 'Meal list copied'));
    } catch (_) {
      toast(t('コピーできませんでした。リスト画面のスクリーンショットをご利用ください。', 'Copy is unavailable. You can take a screenshot of your list.'));
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button, a');
    if (!button) return;
    if (button.dataset.detail) {
      event.preventDefault();
      openProduct(button.dataset.detail, button);
    } else if (button.dataset.add) {
      event.preventDefault();
      addItem(button.dataset.add);
    } else if (button.dataset.category || button.dataset.menuCategory) {
      const next = button.dataset.category || button.dataset.menuCategory;
      if (!categories.some(category => category[0] === next)) return;
      activeCategory = next;
      query = '';
      if ($('menu-search')) $('menu-search').value = '';
      renderTabs();
      renderMenu();
      if (button.closest('#menu-tabs')) $('menu-tabs').querySelector(`[data-category="${next}"]`)?.focus({ preventScroll: true });
      if (button.dataset.menuCategory) scrollToMenu();
    } else if (button.matches('.list-open')) {
      event.preventDefault();
      renderList();
      showDialog($('list-dialog'), button);
    } else if (button.hasAttribute('data-close')) {
      button.closest('dialog')?.close();
      if (button.closest('#list-empty')) scrollToMenu();
    } else if (button.dataset.increment) {
      changeQuantity(button.dataset.increment, 1, button);
    } else if (button.dataset.decrement) {
      changeQuantity(button.dataset.decrement, -1, button);
    } else if (button.dataset.remove) {
      delete meal[button.dataset.remove];
      save();
      renderList();
      $('list-dialog')?.querySelector('[data-close]')?.focus();
    }
    if (button.closest('#main-nav') && button.tagName === 'A') closeMobileMenu();
  });

  $('menu-search')?.addEventListener('input', event => {
    query = event.target.value;
    renderMenu();
  });
  $('clear-search')?.addEventListener('click', () => {
    query = '';
    if ($('menu-search')) {
      $('menu-search').value = '';
      $('menu-search').focus();
    }
    renderMenu();
  });
  $('lang-toggle')?.addEventListener('click', () => {
    lang = lang === 'ja' ? 'en' : 'ja';
    applyLanguage();
  });
  $('mobile-menu-toggle')?.addEventListener('click', () => {
    const open = $('mobile-menu-toggle').getAttribute('aria-expanded') !== 'true';
    $('mobile-menu-toggle').setAttribute('aria-expanded', String(open));
    $('main-nav')?.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
  });
  $('people-count')?.addEventListener('change', event => {
    people = clamp(event.target.value || 1, 1, 12);
    save();
    renderList();
  });
  $('clear-list')?.addEventListener('click', () => {
    meal = {};
    save();
    renderList();
    toast(t('リストを空にしました', 'Your list is now empty'));
  });
  $('copy-list')?.addEventListener('click', copyList);
  $('privacy-button')?.addEventListener('click', event => showDialog($('about-dialog'), event.currentTarget));
  $('copy-address')?.addEventListener('click', async () => {
    const address = '〒949-6212 新潟県南魚沼郡湯沢町三国字下ヨリヘ181番地1 旧J TRIP 本館2F';
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(address);
      toast(t('住所をコピーしました', 'Address copied'));
    } catch (_) {
      toast(t('コピーできませんでした。表示されている住所を選択してコピーしてください。', 'Copy is unavailable. Select and copy the displayed address instead.'));
    }
  });

  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      placeToast();
      if (document.querySelector('dialog[open]')) return;
      document.body.classList.remove('modal-open');
      document.body.style.overflow = '';
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing && !document.querySelector('dialog[open]') && !event.target.closest('input, textarea, select, [contenteditable="true"]')) {
      event.preventDefault();
      closeMobileMenu();
      scrollToMenu();
      $('menu-search')?.focus({ preventScroll: true });
    }
    if (event.key === 'Escape' && $('main-nav')?.classList.contains('is-open')) {
      closeMobileMenu();
      $('mobile-menu-toggle')?.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!$('main-nav')?.classList.contains('is-open')) return;
    if (!event.target.closest('#main-nav') && !event.target.closest('#mobile-menu-toggle')) closeMobileMenu();
  });
  const desktop = window.matchMedia('(min-width: 1024px)');
  desktop.addEventListener?.('change', event => { if (event.matches) closeMobileMenu(); });

  applyLanguage();
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px 30px 0px' });
    document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  } else {
    document.querySelectorAll('.reveal').forEach(element => element.classList.add('is-visible'));
  }
})();
