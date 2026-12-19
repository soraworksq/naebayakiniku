/* YAKINIKU ULTRA — visitor menu, language and local meal planner. */
(() => {
  'use strict';

  const items = Array.isArray(window.MENU_DATA) ? window.MENU_DATA : [];
  const byId = new Map(items.map(item => [item.id, item]));
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const yen = value => `¥${Number(value).toLocaleString('ja-JP')}`;
  // Base amounts are tax-exclusive; match the grand menu's whole-yen round-down.
  const withTax = base => Math.floor(base * 110 / 100);
  const taxCaption = value => t(`（税込${yen(value)}）`, `(${yen(value)} incl. tax)`, `（含税${yen(value)}）`, `（含稅${yen(value)}）`);
  const pricePair = base => `${yen(base)}<small class="with-tax">${taxCaption(withTax(base))}</small>`;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, Number.isFinite(Number(value)) ? Math.floor(Number(value)) : min));
  const storageKey = 'naeba-meal-list-v1';
  const languageKey = 'naeba-language-v1';
  const categories = [
  [
    "all",
    "すべて",
    "All"
  ],
  [
    "recommended",
    "おすすめ",
    "Highlights"
  ],
  [
    "beef",
    "牛肉・盛り合わせ",
    "Beef & platters"
  ],
  [
    "pork-chicken",
    "豚肉・鶏肉",
    "Pork & chicken"
  ],
  [
    "tongue",
    "タン",
    "Tongue"
  ],
  [
    "hormone",
    "ホルモン",
    "Offal"
  ],
  [
    "grill",
    "その他の焼き物",
    "Other grill items"
  ],
  [
    "side",
    "サラダ・一品",
    "Salads & sides"
  ],
  [
    "rice",
    "ご飯",
    "Rice"
  ],
  [
    "soup",
    "スープ",
    "Soups"
  ],
  [
    "noodles",
    "麺",
    "Noodles"
  ],
  [
    "dessert",
    "デザート",
    "Desserts"
  ],
  [
    "drinks",
    "ドリンク",
    "Drinks"
  ]
];
  const photoURL = file => 'assets/' + file;
  document.querySelectorAll('[data-food]').forEach(img => { img.src = photoURL(img.dataset.food); });
  const plus = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const minus = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 12h14"/></svg>';
  const remove = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6"/></svg>';
  const detailEnglish = {
    'ロック／水割り／ソーダ割り': 'On the rocks, with water or with soda',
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
  const tagEnglish = { 'ノンアルコール': 'Alcohol-free', '新潟県産': 'From Niigata' };
  const chinese = {
  "On the rocks, with water or with soda": [
    "可加冰、兑水或兑苏打",
    "可加冰、加水或加蘇打水"
  ],
  "Skip to content": [
    "跳转到正文",
    "跳至主要內容"
  ],
  "Our story": [
    "我们的烤肉",
    "我們的燒肉"
  ],
  "Menu": [
    "菜单",
    "菜單"
  ],
  "To share": [
    "拼盘",
    "拼盤"
  ],
  "Visit us": [
    "店铺与交通",
    "店舖與交通"
  ],
  "My picks": [
    "想吃清单",
    "想吃清單"
  ],
  "After the slopes,": [
    "滑雪之后，",
    "滑雪之後，"
  ],
  "fire up your night.": [
    "就吃烤肉吧。",
    "就吃燒肉吧。"
  ],
  "A delicious reward for a day well spent.\nOne more plate. One more reason to gather.": [
    "尽兴游玩一天，用美味犒劳自己。\n轻松点一盘，大家围一桌。",
    "盡興遊玩一天，用美味犒勞自己。\n輕鬆點一盤，大家圍一桌。"
  ],
  "Explore the menu": [
    "查看菜单",
    "查看菜單"
  ],
  "Start with a classic.": [
    "先来这一盘。",
    "先來這一盤。"
  ],
  "incl. tax": [
    "含税",
    "含稅"
  ],
  "From snowy slopes to a warm table.": [
    "雪山畅玩一天，围坐温暖餐桌。",
    "雪山暢玩一天，圍坐溫暖餐桌。"
  ],
  "Illustrative image": [
    "图片仅供参考",
    "圖片僅供參考"
  ],
  "yen+": [
    "日元起",
    "日圓起"
  ],
  "Everyday-priced beef kalbi": [
    "轻松享用牛五花",
    "輕鬆享用牛五花"
  ],
  " dishes": [
    "款",
    "款"
  ],
  "Meat, sides, rice & drinks": [
    "烤肉、米饭，还有举杯的快乐",
    "燒肉、米飯，還有舉杯的快樂"
  ],
  "Together in Naeba.": [
    "一起，相聚苗场。",
    "一起，相聚苗場。"
  ],
  "With friends. With family. After the snow.": [
    "与朋友、与家人，滑雪归来相聚。",
    "與朋友、與家人，滑雪歸來相聚。"
  ],
  "Start with something good.": [
    "美味，就从这里开始。",
    "美味，就從這裡開始。"
  ],
  "Your first bite sets the mood.\nLet the good times begin.": [
    "肚子饿了，就先来一盘。\n美味时光，就此开始。",
    "肚子餓了，就先來一盤。\n美味時光，就此開始。"
  ],
  "OUR CLASSIC": [
    "招牌美味",
    "招牌美味"
  ],
  "Rich, savory and made for a bowl of rice.\nAn easy-going yakiniku favorite.": [
    "裹上浓郁酱汁，米饭的好搭档。\n轻松享用，经典烤肉滋味。",
    "裹上濃郁醬汁，米飯的好搭檔。\n輕鬆享用，經典燒肉滋味。"
  ],
  "View details +": [
    "查看详情 ＋",
    "查看詳情 ＋"
  ],
  "THE FIRST BITE": [
    "烤肉的第一口",
    "燒肉的第一口"
  ],
  "ONE LAST BOWL": [
    "美味直到最后",
    "美味直到最後"
  ],
  "1 serving": [
    "1人份",
    "1人份"
  ],
  "MADE TO": [
    "大家一起",
    "大家一起"
  ],
  "SHARE": [
    "分享",
    "分享"
  ],
  "Good food.": [
    "美味，",
    "美味，"
  ],
  "Great company.": [
    "越分享越多。",
    "越分享越多。"
  ],
  "Beef, pork and chicken on one generous platter.\nSet it in the middle.\nShare the food, share the stories.": [
    "牛五花、猪肉、鸡肉，一盘尽享。\n满足“每样都想尝”的丰盛拼盘。\n摆在桌子中间，美食与欢笑一起分享。",
    "牛五花、豬肉、雞肉，一盤盡享。\n滿足「每樣都想嚐」的豐盛拼盤。\n擺在桌子中間，美食與歡笑一起分享。"
  ],
  "Explore the platter": [
    "查看拼盘详情",
    "查看拼盤詳情"
  ],
  "What are you craving?": [
    "今天，想烤什么？",
    "今天，想烤什麼？"
  ],
  "All prices include tax": [
    "所有标价均含税",
    "所有標價均含稅"
  ],
  "Pick dishes & check your budget": [
    "挑选菜品，查看预算",
    "挑選餐點，查看預算"
  ],
  "Tap + to add to your picks": [
    "点 ＋ 加入想吃清单",
    "點 ＋ 加入想吃清單"
  ],
  "No dishes matched your search.": [
    "未找到您要找的菜品。",
    "找不到您要找的餐點。"
  ],
  "Try a different keyword.": [
    "请尝试其他关键词。",
    "請嘗試其他關鍵字。"
  ],
  "Clear search": [
    "清除搜索",
    "清除搜尋"
  ],
  "A day to remember.": [
    "特别的一天，",
    "特別的一天，"
  ],
  "A table to return to.": [
    "也能轻松相聚。",
    "也能輕鬆相聚。"
  ],
  "Your favorites, your way.": [
    "喜欢什么，就点什么。",
    "喜歡什麼，就點什麼。"
  ],
  "From kalbi to a little wagyu indulgence. Order à la carte to suit your appetite.": [
    "从牛五花，到犒劳自己的和牛。单点自由选择，刚好满足今天的食欲。",
    "從牛五花，到犒勞自己的和牛。單點自由選擇，剛好滿足今天的食慾。"
  ],
  "Share a platter and the day's best runs. Even the time spent grilling becomes part of the trip.": [
    "分享一盘烤肉，聊聊今天滑雪的精彩瞬间。烤肉和等待的时光，也成为旅途的回忆。",
    "分享一盤燒肉，聊聊今天滑雪的精彩瞬間。燒肉和等待的時光，也成為旅途的回憶。"
  ],
  "Save room for the finale.": [
    "美味，不止烤肉。",
    "美味，不只燒肉。"
  ],
  "Cheers to a day well spent.": [
    "为今天的滑雪时光，干杯。",
    "為今天的滑雪時光，乾杯。"
  ],
  "Highballs and sours, too.": [
    "还有威士忌苏打和沙瓦。",
    "還有威士忌蘇打和沙瓦。"
  ],
  "Explore drinks": [
    "查看饮品菜单",
    "查看飲品菜單"
  ],
  "A ¥500 appetizer charge applies to each guest who orders alcohol.": ["点酒精饮品的顾客每位收取500日元小菜费。", "點酒精飲品的顧客每位收取500日圓小菜費。"],
  "Soft drinks are also on the menu.": [
    "也提供软饮料。",
    "也提供無酒精飲料。"
  ],
  "Meet us in Naeba.": [
    "雪山旁，等你来。",
    "雪山旁，等你來。"
  ],
  "Naeba, Niigata": [
    "新潟县・苗场",
    "新潟縣・苗場"
  ],
  "J-TRIP Main Building, 2F": [
    "J-TRIP 主楼2层",
    "J-TRIP 主樓2樓"
  ],
  "View on Google Maps": [
    "在Google地图中查看位置",
    "在Google地圖中查看位置"
  ],
  "Illustration of the region, not a route map": [
    "插画仅为区域示意，并非路线图",
    "插畫僅為區域示意，並非路線圖"
  ],
  "STORE INFORMATION": [
    "店铺信息",
    "店舖資訊"
  ],
  "Yakiniku Ultra": [
    "焼肉うるとら",
    "焼肉うるとら"
  ],
  "Address": [
    "地址",
    "地址"
  ],
  "J-TRIP Main Building, 2F\n181-1 Mikuni, Yuzawa, Niigata 949-6212": [
    "〒949-6212 日本新潟县南鱼沼郡汤泽町\n三国181-1 J-TRIP 主楼2层",
    "〒949-6212 日本新潟縣南魚沼郡湯澤町\n三國181-1 J-TRIP 主樓2樓"
  ],
  "Copy address": [
    "复制地址",
    "複製地址"
  ],
  "To be announced": [
    "确定后另行公布",
    "確定後另行公布"
  ],
  "Hours": [
    "营业时间",
    "營業時間"
  ],
  "By car": [
    "驾车到店",
    "開車到店"
  ],
  "Before you visit.": [
    "到店之前。",
    "到店之前。"
  ],
  "Is this an all-you-can-eat restaurant?": [
    "这里是自助不限量烤肉店吗？",
    "這裡是燒肉吃到飽嗎？"
  ],
  "What about food allergies?": [
    "可以确认过敏原信息吗？",
    "可以確認過敏原資訊嗎？"
  ],
  "Does My picks place an order?": [
    "“想吃清单”可以下单吗？",
    "「想吃清單」可以點餐嗎？"
  ],
  "My picks helps you plan dishes and estimate your budget. It does not send an order or reservation. Add dishes to see the tax-inclusive total and approximate cost per person.": [
    "想吃清单用于到店前挑选菜品和估算预算，不会发送订单或预约。添加菜品后，可查看含税总额及按人数平摊的参考金额。",
    "想吃清單用於到店前挑選餐點和估算預算，不會傳送訂單或訂位。加入餐點後，可查看含稅總額及按人數平攤的參考金額。"
  ],
  "Make yakiniku part of your Naeba trip.": [
    "下一次苗场之旅，别忘了烤肉。",
    "下一次苗場之旅，別忘了燒肉。"
  ],
  "Open my picks": [
    "打开想吃清单",
    "開啟想吃清單"
  ],
  "About this site": [
    "关于本网站",
    "關於本網站"
  ],
  "Location": [
    "交通",
    "交通"
  ],
  "Plan your meal and check your budget.": [
    "挑选菜品，查看今天的预算。",
    "挑選餐點，查看今天的預算。"
  ],
  "Choose your first plate.": [
    "选好第一盘吧。",
    "選好第一盤吧。"
  ],
  "Tap + on any dish to add it here.": [
    "点击菜品旁的 ＋，即可添加到这里。",
    "點選餐點旁的 ＋，即可加入這裡。"
  ],
  "Back to menu": [
    "返回菜单",
    "返回菜單"
  ],
  "Total (incl. tax)": [
    "合计（含税）",
    "合計（含稅）"
  ],
  "How many people?": [
    "几位一起用餐？",
    "幾位一起用餐？"
  ],
  "people": [
    "人",
    "人"
  ],
  "Approx. per person": [
    "每人参考金额",
    "每人參考金額"
  ],
  "Estimated by adding the tax-inclusive price of each selected item. Extra orders and charges such as the appetizer charge are not included.": [
    "按每件商品的含税价格合计估算，不含追加点单和小菜费等。",
    "按每件商品的含稅價格合計估算，不含追加點餐和小菜費等。"
  ],
  "Copy my picks": [
    "复制清单",
    "複製清單"
  ],
  "Clear my picks": [
    "清空清单",
    "清空清單"
  ],
  "Saved on this device only. No order or reservation is sent.": [
    "清单仅保存在本设备中，不会发送订单或预约。",
    "清單僅儲存在本裝置中，不會傳送訂單或訂位。"
  ],
  "Your picks and language preference are stored locally in this browser. We do not ask for names or phone numbers, or send order or reservation data. You can clear your picks in the list.": [
    "“想吃清单”和语言设置保存在当前浏览器的本地存储中。无需输入姓名、电话号码等信息，也不会发送订单或预约数据。您可以在清单中清除已选商品。",
    "「想吃清單」和語言設定儲存在目前瀏覽器的本機儲存空間中。無需輸入姓名、電話號碼等資訊，也不會傳送訂單或訂位資料。您可以在清單中清除已選商品。"
  ],
  "External services such as Google Maps have their own privacy policies.": [
    "Google地图等外部链接服务适用各自的隐私政策。",
    "Google地圖等外部連結服務適用各自的隱私權政策。"
  ],
  "Menu categories": [
    "菜单分类",
    "菜單分類"
  ],
  " concept image": [
    "示意图",
    "示意圖"
  ],
  ": view details": [
    "：查看详情",
    "：查看詳情"
  ],
  ": add to my meal list": [
    "：加入想吃清单",
    "：加入想吃清單"
  ],
  "Add to my meal list": [
    "加入想吃清单",
    "加入想吃清單"
  ],
  "The meal list uses the regular-size price.": [
    "加入想吃清单时按普通份价格计算。",
    "加入想吃清單時按一般份量價格計算。"
  ],
  "You can add up to 99 of each item.": [
    "每种商品最多可添加99份。",
    "每種商品最多可加入99份。"
  ],
  ": remove": [
    "：删除",
    "：刪除"
  ],
  ": decrease quantity": [
    "：减少数量",
    "：減少數量"
  ],
  "Quantity": [
    "数量",
    "數量"
  ],
  ": increase quantity": [
    "：增加数量",
    "：增加數量"
  ],
  "Search kalbi, noodles, beer…": [
    "牛五花、冷面、啤酒…",
    "牛五花、冷麵、啤酒…"
  ],
  "Search the menu": [
    "搜索菜单",
    "搜尋菜單"
  ],
  "Toggle navigation": [
    "展开或收起导航",
    "展開或收起導覽"
  ],
  "Main navigation": [
    "主导航",
    "主要導覽"
  ],
  "Close": [
    "关闭",
    "關閉"
  ],
  "YAKINIKU ULTRA | My meal list": [
    "焼肉うるとら｜想吃清单",
    "焼肉うるとら｜想吃清單"
  ],
  "Meal list copied": [
    "已复制想吃清单",
    "已複製想吃清單"
  ],
  "Copy is unavailable. You can take a screenshot of your list.": [
    "无法复制，请使用清单页面的截图。",
    "無法複製，請使用清單頁面的螢幕截圖。"
  ],
  "Your list is now empty": [
    "清单已清空",
    "清單已清空"
  ],
  "Address copied": [
    "地址已复制",
    "地址已複製"
  ],
  "Copy is unavailable. Select and copy the displayed address instead.": [
    "无法复制，请选中页面上的地址后复制。",
    "無法複製，請選取頁面上的地址後複製。"
  ],
  "All": [
    "全部",
    "全部"
  ],
  "Highlights": [
    "推荐",
    "推薦"
  ],
  "Beef & platters": [
    "牛肉与拼盘",
    "牛肉與拼盤"
  ],
  "Pork & chicken": [
    "猪肉与鸡肉",
    "豬肉與雞肉"
  ],
  "Offal": [
    "内脏",
    "內臟"
  ],
  "Salads & sides": [
    "沙拉与小菜",
    "沙拉與小菜"
  ],
  "Drinks": [
    "饮品",
    "飲品"
  ],
  "One plate": [
    "1盘",
    "1盤"
  ],
  "Onion, cabbage, green pepper & mushrooms": [
    "洋葱、卷心菜、青椒、蘑菇",
    "洋蔥、高麗菜、青椒、菇類"
  ],
  "Two prawns": [
    "2只",
    "2隻"
  ],
  "Two pieces": [
    "2个",
    "2個"
  ],
  "Small bowl": [
    "小碗",
    "小碗"
  ],
  "Cabbage, radish & cucumber": [
    "白菜、白萝卜、黄瓜",
    "白菜、白蘿蔔、小黃瓜"
  ],
  "Bean sprouts, spinach & carrots": [
    "豆芽、菠菜、胡萝卜",
    "豆芽、菠菜、紅蘿蔔"
  ],
  "Sharing plate": [
    "分享盘",
    "分享盤"
  ],
  "Small plate": [
    "小碟",
    "小碟"
  ],
  "One plate of lettuce for wrapping": [
    "包肉用生菜1盘",
    "包肉用生菜1盤"
  ],
  "One serving": [
    "1人份",
    "1人份"
  ],
  "Small bowl · non-spicy": [
    "小碗・不辣",
    "小碗・不辣"
  ],
  "Regular mug ¥649 · large mug ¥999": [
    "中杯649日元／大杯999日元",
    "中杯649日圓／大杯999日圓"
  ],
  "One medium bottle": [
    "中瓶1瓶",
    "中瓶1瓶"
  ],
  "One small bottle or can": [
    "小瓶或罐装1份",
    "小瓶或罐裝1份"
  ],
  "Regular ¥549 · mega ¥899": [
    "普通杯549日元／超大杯899日元",
    "一般杯549日圓／超大杯899日圓"
  ],
  "Regular ¥499 · mega ¥799": [
    "普通杯499日元／超大杯799日元",
    "一般杯499日圓／超大杯799日圓"
  ],
  "Regular glass": [
    "普通杯",
    "一般杯"
  ],
  "One glass": [
    "1杯",
    "1杯"
  ],
  "180ml · chilled or warm": [
    "1合（180ml）・冷／温",
    "1合（180ml）・冷／溫"
  ],
  "On the rocks, with water or hot water": [
    "加冰、兑水或兑热水",
    "加冰、加水或加熱水"
  ],
  "On the rocks or with soda": [
    "加冰或兑苏打水",
    "加冰或加蘇打水"
  ],
  "180ml": [
    "1合（180ml）",
    "1合（180ml）"
  ],
  "One cup · hot or iced": [
    "1杯・热／冷",
    "1杯・熱／冷"
  ],
  "Signature": [
    "招牌",
    "招牌"
  ],
  "Limited": [
    "限量",
    "限量"
  ],
  "From Niigata": [
    "新潟县产",
    "新潟縣產"
  ],
  "¥499": [
    "499日元",
    "499日圓"
  ],
  "For 2–3": [
    "适合2～3人",
    "適合2～3人"
  ],
  "For 2": [
    "适合2人",
    "適合2人"
  ],
  "Non-spicy": [
    "不辣",
    "不辣"
  ],
  "Alcohol-free": [
    "无酒精",
    "無酒精"
  ],
  "Beef kalbi": [
    "牛五花",
    "牛五花"
  ],
  "Per plate": [
    "每盘",
    "每盤"
  ],
  "Salted beef tongue": [
    "盐烤牛舌",
    "鹽烤牛舌"
  ],
  "Grill until fragrant and take a bite.\nA perfect start to the meal.": [
    "烤至飘香，尝上一口。\n从第一片起，尽享美好时光。",
    "烤至飄香，嚐上一口。\n從第一片起，盡享美好時光。"
  ],
  "Bibimbap": [
    "韩式拌饭",
    "韓式拌飯"
  ],
  "Mix colorful namul and kimchi with rice.\nEnjoy every flavor in a single bite.": [
    "把各色拌菜和泡菜拌入米饭，\n一口尝遍丰富滋味。",
    "將各色拌菜和泡菜拌入白飯，\n一口嚐遍豐富滋味。"
  ],
  "Some images are AI-generated. Products, portions and presentation may vary.": [
    "部分图片由AI生成。实际菜品、分量和摆盘可能有所不同。",
    "部分圖片由AI生成。實際餐點、份量和擺盤可能有所不同。"
  ],
  "Platter A": [
    "拼盘A",
    "拼盤A"
  ],
  "Three cuts of beef, pork & chicken": [
    "牛、猪、鸡三种烤肉",
    "牛、豬、雞三種燒肉"
  ],
  "Beef kalbi, Japanese pork belly & chicken neck": [
    "牛五花、日本产猪五花、鸡颈肉",
    "牛五花、日本產豬五花、雞頸肉"
  ],
  "56 dishes and 47 drinks. 103 choices in all.": [
    "56款菜品，47款饮品，共103款。",
    "56款餐點，47款飲品，共103款。"
  ],
  "Platters are priced per plate.": [
    "※拼盘按盘计价。",
    "※拼盤按盤計價。"
  ],
  "Bibimbap, Morioka cold noodles, ice cream and almond jelly. Something for everyone until the last bite.": [
    "韩式拌饭、盛冈冷面、冰淇淋和杏仁豆腐。直到最后一口，每个人都能尽兴。",
    "韓式拌飯、盛岡冷麵、冰淇淋和杏仁豆腐。直到最後一口，每個人都能盡興。"
  ],
  "There is no all-you-can-eat plan. Choose individual cuts or share Platter A or B.": [
    "本店不提供自助不限量套餐。可以单点喜欢的肉类，也可以选择拼盘A或B。",
    "本店沒有吃到飽方案。可單點喜歡的肉類，也可選擇拼盤A或B。"
  ],
  "What can children enjoy?": [
    "有哪些适合孩子的菜品？",
    "有哪些適合小朋友的餐點？"
  ],
  "There is no separate kids’ menu. Options include small rice, egg drop soup, sausages and ice cream.": [
    "没有单独的儿童菜单，可选择小份米饭、蛋花汤、香肠或冰淇淋等。",
    "沒有獨立的兒童菜單，可選擇小碗白飯、蛋花湯、香腸或冰淇淋等。"
  ],
  " plate": [
    "盘",
    "盤"
  ],
  "Tongue": [
    "牛舌与猪舌",
    "牛舌與豬舌"
  ],
  "Other grill items": [
    "其他烤物",
    "其他烤物"
  ],
  "Rice": [
    "米饭",
    "飯類"
  ],
  "Soups": [
    "汤类",
    "湯品"
  ],
  "Noodles": [
    "面食",
    "麵食"
  ],
  "Desserts": [
    "甜品",
    "甜點"
  ],
  "Draft beer": [
    "生啤酒",
    "生啤酒"
  ],
  "Naeba · Friday, December 18, 2026": [
    "2026年12月18日（周五）苗场开业",
    "2026年12月18日（週五）苗場開幕"
  ],
  "Opening date": [
    "开业日期",
    "開幕日期"
  ],
  "Friday, December 18, 2026": [
    "2026年12月18日（周五）",
    "2026年12月18日（週五）"
  ],
  "Menu items and prices may change depending on availability.": [
    "※菜品和价格可能因供货情况而变动。",
    "※餐點與價格可能因供貨狀況而變動。"
  ],
  "After a day at Naeba Ski Resort\nor a quiet afternoon at your lodge,\ngather around the grill for dinner.": [
    "在苗场滑雪场尽情滑雪，\n或在旅馆悠闲度过午后，\n晚餐一起吃日式烤肉吧。",
    "在苗場滑雪場盡情滑雪，\n或在旅館悠閒度過午後，\n晚餐一起吃日式燒肉吧。"
  ],
  "Use Google Maps for directions from Naeba Ski Resort or your accommodation.": [
    "从苗场滑雪场或住宿地点出发，请使用 Google 地图查看路线。",
    "從苗場滑雪場或住宿地點出發，請使用 Google 地圖查看路線。"
  ],
  "Good times belong around the grill.": [
    "围着同一块烤盘，吃得更开心。",
    "圍著同一塊烤盤，吃得更開心。"
  ],
  "If you have a food allergy, ask our staff before ordering. Shared kitchen equipment means we cannot rule out cross-contact.": [
    "如有食物过敏，请在点餐前向店员确认。由于共用厨房和炊具，无法完全避免过敏原交叉接触。",
    "如有食物過敏，請在點餐前向店員確認。由於共用廚房與烹調器具，無法完全避免過敏原交叉接觸。"
  ],
  "How can I reserve a table?": [
    "如何订位？",
    "如何訂位？"
  ],
  "Reservations are by phone only. Use the call button below to reserve a table.": [
    "仅接受电话预约。请点击下方的电话预约按钮。",
    "僅接受電話訂位。請點選下方的電話訂位按鈕。"
  ],
  "Call to book": [
    "电话预约",
    "電話訂位"
  ],
  "Call +81 50-1786-1515": [
    "电话预约 +81 50-1786-1515",
    "電話訂位 +81 50-1786-1515"
  ],
  "Yakiniku Ultra in Naeba, Yuzawa, Niigata. Some images are AI-generated.": [
    "焼肉うるとら位于新潟县汤泽町苗场。部分图片由 AI 生成。",
    "焼肉うるとら位於新潟縣湯澤町苗場。部分圖片由 AI 生成。"
  ],
  "This is the official website of Yakiniku Ultra, a Japanese BBQ restaurant in Naeba, Yuzawa, Niigata.": [
    "这里是新潟县汤泽町苗场日式烤肉店「焼肉うるとら」的官方网站。",
    "這裡是新潟縣湯澤町苗場日式燒肉店「焼肉うるとら」的官方網站。"
  ],
  "4:30–11:30 pm (last orders at 11 pm)": [
    "16:30–23:30（最后点餐 23:00）",
    "16:30–23:30（最後點餐 23:00）"
  ],
  "Reservations by phone only": [
    "仅接受电话预约",
    "僅接受電話訂位"
  ],
  "Phone reservations": [
    "电话预约",
    "電話訂位"
  ],
  "+81 50-1786-1515": [
    "+81 50-1786-1515",
    "+81 50-1786-1515"
  ],
  "This list does not place an order or reservation.": [
    "此清单不会提交订单或预约。",
    "此清單不會送出訂單或訂位。"
  ],
  "Photos are illustrative. Please check with staff about allergies before ordering.": [
    "图片仅供参考。如有食物过敏，请在点餐前向店员确认。",
    "圖片僅供參考。如有食物過敏，請在點餐前向店員確認。"
  ],
  "Season": [
    "营业季节",
    "營業期間"
  ],
  "Open daily during ski season only": [
    "仅在滑雪季营业，期间每天营业",
    "僅於滑雪季營業，期間天天營業"
  ],
  "Payment": [
    "支付方式",
    "付款方式"
  ],
  "Credit cards, electronic payments and QR code payments": [
    "信用卡、电子支付、扫码支付",
    "信用卡、電子支付、掃碼支付"
  ],
  "Parking": [
    "停车场",
    "停車場"
  ],
  "You can park in the gravel lot at nearby Guest House Heidi (ゲストハウスハイジ).": [
    "可使用附近「ゲストハウスハイジ」的碎石停车场。",
    "可使用附近「ゲストハウスハイジ」的碎石停車場。"
  ],
  "Open daily during ski season only.\n4:30–11:30 pm · Last orders at 11 pm. Phone bookings only.": [
    "仅在滑雪季营业，期间每天营业。\n16:30–23:30（最后点餐 23:00），仅接受电话预约。",
    "僅於滑雪季營業，期間天天營業。\n16:30–23:30（最後點餐 23:00），僅接受電話訂位。"
  ]
};
  const languages = ['ja', 'en', 'zh-Hans', 'zh-Hant'];
  // A shared language URL takes precedence over any previous preference.
  const lang = languages.includes(document.documentElement.lang) ? document.documentElement.lang : 'ja';
  let activeCategory = 'beef';
  let query = '';
  let meal = {};
  let people = 2;
  let activeProduct = null;
  let toastTimer;
  let opener = null;
  let observer;

  try {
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

  const t = (ja, en, hans, hant) => {
    if (lang === 'ja') return ja;
    if (lang === 'en') return en;
    return (lang === 'zh-Hans' ? hans : hant) ?? chinese[en]?.[lang === 'zh-Hans' ? 0 : 1] ?? en;
  };
  const nameOf = item => ({ en: item.en, 'zh-Hans': item.zhHans, 'zh-Hant': item.zhHant }[lang] || item.name);
  const portionOf = item => item.id === 'F022'
    ? t(item.detail, 'Wagyu kalbi, wasabi rib meat, deluxe kalbi & premium lean wagyu', '和牛五花、山葵牛肋条、特上和牛五花、上等和牛瘦肉', '和牛五花、山葵牛肋條、特上和牛五花、上等和牛赤身')
    : t(item.detail, detailEnglish[item.detail] || item.detail);
  const tagOf = item => t(item.tag, tagEnglish[item.tag] || item.tag);
  const categoryOf = key => {
    const category = categories.find(c => c[0] === key);
    return category ? t(category[1], category[2]) : '';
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
    target.innerHTML = categories.map(([key, ja, en]) => `<button class="menu-tab${activeCategory === key ? ' is-active' : ''}" type="button" data-category="${key}" aria-pressed="${activeCategory === key}">${esc(t(ja, en))}</button>`).join('');
  }

  function filteredItems() {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (words.length) {
      return items.filter(item => {
        const haystack = normalize([item.name, item.en, item.zhHans, item.zhHant, item.detail, portionOf(item), item.tag, tagOf(item), categoryOf(item.category), item.price].join(' '));
        return words.every(word => haystack.includes(word));
      });
    }
    if (activeCategory === 'all') return items;
    if (activeCategory === 'recommended') return items.filter(item => item.tag || ['F004','F008','F009','F021','F022','F027','F055','F068'].includes(item.id));
    return items.filter(item => item.category === activeCategory);
  }

  function renderMenu() {
    const target = $('menu-results');
    if (!target) return;
    const visible = filteredItems();
    target.innerHTML = visible.map(item => {
      const label = item.tag ? `<span class="menu-item-label">${esc(tagOf(item))}</span>` : '';
      const photo = item.image ? `<img class="menu-item-photo" src="${photoURL(item.image)}" alt="${esc(nameOf(item))}${t('のイメージ', ' concept image')}" loading="lazy" width="720" height="480">` : '';
      return `<article class="menu-item${item.category === 'drinks' ? '' : ' food'}${item.image ? ' has-photo' : ''}">
        <button class="item-main" type="button" data-detail="${esc(item.id)}" aria-label="${esc(nameOf(item))}${t('の詳細を見る', ': view details')}">
          ${photo}<span class="menu-item-body">${label}<span class="menu-item-title">${esc(nameOf(item))}</span>
          <span class="menu-item-en" lang="${lang === 'en' ? 'ja' : 'en'}">${esc(lang === 'en' ? item.name : item.en)}</span>
          <span class="menu-item-detail">${esc(portionOf(item))}</span>
          <span class="menu-item-bottom"><span class="menu-item-price">${pricePair(item.price)}</span></span></span>
        </button>
        <button class="item-add" type="button" data-add="${esc(item.id)}" aria-label="${esc(nameOf(item))}${t('を食べたいリストに追加', ': add to my meal list')}">${plus}</button>
      </article>`;
    }).join('');
    if ($('menu-empty')) $('menu-empty').hidden = visible.length > 0;
    if ($('menu-count')) $('menu-count').textContent = query.trim()
      ? t(`全メニューから ${visible.length} 品`, `${visible.length} results across all categories`, `全部菜单中找到 ${visible.length} 项`, `全部菜單中找到 ${visible.length} 項`)
      : t(`${categoryOf(activeCategory)} · ${visible.length} 品`, `${categoryOf(activeCategory)} · ${visible.length} items`, `${categoryOf(activeCategory)} · ${visible.length} 项`, `${categoryOf(activeCategory)} · ${visible.length} 項`);
    if ($('clear-search')) $('clear-search').hidden = !query.trim();
  }

  function renderProduct() {
    const item = byId.get(activeProduct);
    const target = $('product-content');
    if (!item || !target) return;
    target.innerHTML = `${item.image ? `<img class="product-image${item.category === 'drinks' ? '' : ' food-photo'}" src="${photoURL(item.image)}" alt="${esc(nameOf(item))}${t('のイメージ', ' concept image')}" width="720" height="480">` : ''}
      <div class="product-info"><span class="product-kicker">${esc(categoryOf(item.category))}</span>
      <h2 class="product-name" id="product-title">${esc(nameOf(item))}</h2>
      <p class="product-english" lang="${lang === 'en' ? 'ja' : 'en'}">${esc(lang === 'en' ? item.name : item.en)}</p>
      <p class="product-detail">${esc(portionOf(item))}</p>

      <p class="product-price">${pricePair(item.price)}</p>
      <button class="product-add btn btn-red" type="button" data-add="${esc(item.id)}">${plus}<span>${t('食べたいリストに追加', 'Add to my meal list')}</span></button>
      <p class="product-note">${t('写真はイメージです。アレルギーのある方はご注文前にご確認ください。', 'Photos are illustrative. Please check with staff about allergies before ordering.')}</p>
      ${item.category === 'drinks' && /大|メガ/.test(item.detail) ? `<p class="product-note">${t('食べたいリストには通常サイズの価格で追加されます。', 'The meal list uses the regular-size price.')}</p>` : ''}</div>`;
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
    toast(t(`${byId.get(id).name}をリストに追加しました`, `${byId.get(id).en} added to your list`, `已将${nameOf(byId.get(id))}加入想吃清单`, `已將${nameOf(byId.get(id))}加入想吃清單`));
  }

  function total() {
    return Object.entries(meal).reduce((sum, [id, quantity]) => sum + withTax(byId.get(id)?.price || 0) * quantity, 0);
  }

  function renderList() {
    const entries = Object.entries(meal).filter(([id, quantity]) => byId.has(id) && quantity > 0);
    const count = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
    document.querySelectorAll('.list-count').forEach(badge => { badge.textContent = count; badge.setAttribute('aria-label', t(`${count}点`, `${count} items`, `${count} 项`, `${count} 項`)); });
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
      return `<div class="list-item" data-list-item="${esc(id)}"><div class="list-item-info"><h3 class="list-item-name">${esc(nameOf(item))}</h3><p class="list-item-detail">${item.detail ? esc(portionOf(item)) + ' · ' : ''}${yen(item.price)} ${taxCaption(withTax(item.price))}</p></div>
      <button class="remove-item" type="button" data-remove="${esc(id)}" aria-label="${esc(nameOf(item))}${t('を削除', ': remove')}">${remove}</button>
      <div class="quantity-control"><button class="quantity-button" type="button" data-decrement="${esc(id)}" aria-label="${esc(nameOf(item))}${t('の数量を減らす', ': decrease quantity')}">${minus}</button><span aria-label="${t('数量', 'Quantity')}">${quantity}</span><button class="quantity-button" type="button" data-increment="${esc(id)}" ${quantity >= 99 ? 'disabled' : ''} aria-label="${esc(nameOf(item))}${t('の数量を増やす', ': increase quantity')}">${plus}</button></div><strong class="list-item-price">${yen(withTax(item.price) * quantity)}</strong></div>`;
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
      element.textContent = t(element.dataset.ja, element.dataset.en);
    });
    document.querySelectorAll('[data-placeholder-ja][data-placeholder-en]').forEach(element => {
      element.placeholder = t(element.dataset.placeholderJa, element.dataset.placeholderEn);
    });
    document.querySelectorAll('[data-aria-ja][data-aria-en]').forEach(element => {
      element.setAttribute('aria-label', t(element.dataset.ariaJa, element.dataset.ariaEn));
    });
    document.querySelectorAll('[data-alt-ja]').forEach(element => {
      element.alt = t(element.dataset.altJa, element.dataset.altEn, element.dataset.altHans, element.dataset.altHant);
    });
    document.querySelectorAll('.brand').forEach(element => element.setAttribute('aria-label', t('焼肉うるとら ホーム', 'Yakiniku Ultra home', '焼肉うるとら 首页', '焼肉うるとら 首頁')));
    if ($('menu-search')) {
      $('menu-search').placeholder = t('カルビ、冷麺、ビール…', 'Search kalbi, noodles, beer…');
      $('menu-search').setAttribute('aria-label', t('メニューを検索', 'Search the menu'));
    }
    if ($('lang-toggle')) {
      $('lang-toggle').value = lang;
      $('lang-label').textContent = { ja: 'JP', en: 'EN', 'zh-Hans': '简', 'zh-Hant': '繁' }[lang];
      $('lang-toggle').setAttribute('aria-label', t('言語を選択', 'Choose language', '选择语言', '選擇語言'));
    }
    if ($('clear-search')) $('clear-search').setAttribute('aria-label', t('検索をクリア', 'Clear search'));
    if ($('mobile-menu-toggle')) $('mobile-menu-toggle').setAttribute('aria-label', t('ナビゲーションを開閉', 'Toggle navigation'));
    $('main-nav')?.setAttribute('aria-label', t('メインナビゲーション', 'Main navigation'));
    document.querySelectorAll('.dialog-close').forEach(button => button.setAttribute('aria-label', t('閉じる', 'Close')));
    document.querySelectorAll('.list-open').forEach(button => button.setAttribute('aria-label', t('食べたいリストを開く', 'Open my picks')));
    document.querySelectorAll('[data-display-price]').forEach(element => {
      const item = byId.get(element.dataset.displayPrice);
      if (item) element.textContent = yen(item.price);
    });
    document.querySelectorAll('[data-base-number]').forEach(element => {
      const item = byId.get(element.dataset.baseNumber);
      if (item) element.textContent = item.price.toLocaleString('ja-JP');
    });
    document.querySelectorAll('[data-tax-amount]').forEach(element => {
      const item = byId.get(element.dataset.taxAmount);
      if (item) element.textContent = taxCaption(withTax(item.price));
    });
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
    const lines = [t('焼肉うるとら｜食べたいリスト', 'YAKINIKU ULTRA | My meal list')];
    Object.entries(meal).forEach(([id, quantity]) => {
      const item = byId.get(id);
      if (item) lines.push(`${nameOf(item)} × ${quantity}  ${yen(withTax(item.price) * quantity)}`);
    });
    lines.push('', t(`合計目安（税込）：${yen(total())}`, `Estimated total (incl. tax): ${yen(total())}`, `预计合计（含税）：${yen(total())}`, `預估合計（含稅）：${yen(total())}`));
    lines.push(t(`${people}人で1人あたり約${yen(Math.ceil(total() / people))}`, `For ${people}: approx. ${yen(Math.ceil(total() / people))} per person`, `${people}人分享，每人约${yen(Math.ceil(total() / people))}`, `${people}人分享，每人約${yen(Math.ceil(total() / people))}`));
    lines.push(t("商品ごとの税込価格を合計した目安です。追加注文やお通し代などは含みません。", "Estimated by adding the tax-inclusive price of each selected item. Extra orders and charges such as the appetizer charge are not included.", "按每件商品的含税价格合计估算，不含追加点单和小菜费等。", "按每件商品的含稅價格合計估算，不含追加點餐和小菜費等。"));
    lines.push(t('※注文・予約は送信されません。', 'This list does not place an order or reservation.'));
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
  $('lang-toggle')?.addEventListener('change', event => {
    if (!languages.includes(event.target.value)) return;
    const paths = { ja: './', en: 'en.html', 'zh-Hans': 'zh-hans.html', 'zh-Hant': 'zh-hant.html' };
    const next = event.target.value;
    if (next === lang) return;
    // Store the selection, but a direct localized URL must always control rendering.
    try { localStorage.setItem(languageKey, next); } catch (_) {}
    const destination = new URL(paths[next], window.location.href);
    destination.hash = window.location.hash;
    window.location.assign(destination.href);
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
    const address = '〒949-6212 新潟県南魚沼郡湯沢町三国181-1 J-TRIP 本館2F';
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
