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
  const taxCaption = value => t(`（税込${yen(value)}）`, `(${yen(value)} incl. tax)`, `（含税${yen(value)}）`, `（含稅${yen(value)}）`, `(세금 포함 ${yen(value)})`, `(รวมภาษี ${yen(value)})`);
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
  document.querySelectorAll('img[data-dish]').forEach(img => {
    const item = byId.get(img.dataset.dish);
    if (item?.image && img.getAttribute('src') !== photoURL(item.image)) img.src = photoURL(item.image);
  });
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
  // English source key → Simplified Chinese, Traditional Chinese, Korean, Thai.
  const translations = {
    "Copy Japanese address": ["复制日文地址","複製日文地址","일본어 주소 복사","คัดลอกที่อยู่ภาษาญี่ปุ่น"],
    "You can use any map app to search for our Japanese name, 焼肉うるとら, or the Japanese address below. You can also show the address to a taxi driver.": ["不必使用 Google 地图。可在您常用的地图应用中搜索日文店名「焼肉うるとら」或复制下方的日文地址，也可直接给出租车司机看。","不必使用 Google 地圖。可以在您慣用的地圖 App 中搜尋日文店名「焼肉うるとら」或複製下方日文地址，也可直接出示給計程車司機。","Google 지도 외에도 원하는 지도 앱에서 일본어 상호 焼肉うるとら 또는 아래 일본어 주소로 검색할 수 있습니다. 택시 기사에게 주소를 보여 주셔도 됩니다.","ไม่จำเป็นต้องใช้ Google Maps ค้นหาชื่อร้านภาษาญี่ปุ่น 焼肉うるとら หรือที่อยู่ภาษาญี่ปุ่นด้านล่างในแอปแผนที่ที่สะดวก หรือแสดงที่อยู่ให้คนขับแท็กซี่ดูได้"],
    "Where is Yakiniku Ultra near Naeba Ski Resort?": ["苗场滑雪场附近的「焼肉うるとら」在哪里？","苗場滑雪場附近的「焼肉うるとら」在哪裡？","나에바 스키장 근처 야키니쿠 우루토라는 어디에 있나요?","ร้านยากินิกุอุรุโทระใกล้นาเอบะสกีรีสอร์ตอยู่ที่ไหน?"],
    "We are on the second floor of the J-TRIP Main Building at 181-1 Mikuni, Yuzawa, Niigata, near Naeba Ski Resort. Search for the Japanese restaurant name 焼肉うるとら and the address above in your map app.": ["本店位于日本新潟县南鱼沼郡汤泽町三国181-1，苗场滑雪场附近的 J-TRIP 主楼2层。请使用日文店名「焼肉うるとら」及上方日文地址查找路线。","本店位於日本新潟縣南魚沼郡湯澤町三國181-1，苗場滑雪場附近的 J-TRIP 主樓2樓。請使用日文店名「焼肉うるとら」與上方日文地址查找路線。","니가타현 유자와마치 미쿠니 181-1, 나에바 스키장 근처 J-TRIP 본관 2층입니다. 지도 앱에 일본어 상호 焼肉うるとら와 위 주소를 입력해 주세요.","ร้านอยู่ที่อาคารหลัก J-TRIP ชั้น 2 เลขที่ 181-1 มิกุนิ เมืองยูซาวะ จังหวัดนีงาตะ ใกล้นาเอบะสกีรีสอร์ต ค้นหาโดยใช้ชื่อร้านภาษาญี่ปุ่น 焼肉うるとら และที่อยู่ด้านบน"],
    "Is there a Chinese menu?": ["有中文菜单吗？","有中文菜單嗎？","중국어 메뉴가 있나요?","มีเมนูภาษาจีนไหม?"],
    "Yes. Our official website offers the menu in Simplified Chinese, Traditional Chinese, Japanese, English, Korean and Thai. Select your preferred language to see dish names and tax-inclusive prices.": ["有。官方网站提供简体中文、繁体中文、日文、英文、韩文和泰文菜单。选择菜单语言即可查看菜品名称和含税价格。","有。官方網站提供簡體中文、繁體中文、日文、英文、韓文及泰文菜單。選擇菜單語言即可查看餐點名稱與含稅價格。","네. 공식 웹사이트에서 중국어 간체·번체 외에도 일본어, 영어, 한국어, 태국어 메뉴를 제공합니다. 메뉴 언어를 선택해 음식 이름과 세금 포함 가격을 확인하실 수 있습니다.","มี เว็บไซต์ทางการมีเมนูภาษาจีนตัวย่อและตัวเต็ม ญี่ปุ่น อังกฤษ เกาหลี และไทย เลือกภาษาเพื่อดูชื่ออาหารและราคารวมภาษี"],
    "How much does dinner cost per person?": ["在苗场吃日式烤肉，人均大概多少钱？","在苗場吃日式燒肉，每人預算大概多少？","나에바에서 야키니쿠를 먹으면 1인당 얼마 정도인가요?","ทานปิ้งย่างที่นาเอบะราคาประมาณเท่าไรต่อคน?"],
    "Meat and platters are priced per plate, so the bill depends on your order. The menu lists tax-inclusive prices in Japanese yen. My picks can estimate your budget per person. A separate ¥500 appetizer charge applies to each guest who orders alcohol.": ["肉类和拼盘均按盘计价，每人花费取决于点餐内容。菜单标明含税日元价格，“想吃清单”可按人数估算预算。点酒精饮料的客人另收每人500日元的小菜费。","肉品及拼盤均按盤計價，每人花費依點餐內容而定。菜單標示含稅日圓價格，「想吃清單」可按人數估算預算。點酒精飲料的客人另收每人500日圓的小菜費。","고기와 모둠은 접시당 가격이며 주문에 따라 결제 금액이 달라집니다. 메뉴는 세금 포함 엔화 가격을 표시하며 찜 목록에서 1인당 예상 금액을 확인할 수 있습니다. 주류를 주문한 고객에게는 별도 오토시(기본 안주) 요금 500엔이 부과됩니다.","เนื้อและชุดรวมคิดราคาต่อจาน ยอดรวมขึ้นอยู่กับรายการที่สั่ง เมนูระบุราคาเป็นเงินเยนรวมภาษี และใช้รายการของฉันเพื่อคำนวณงบประมาณต่อคนได้ ผู้ที่สั่งเครื่องดื่มแอลกอฮอล์จะมีค่าอาหารเรียกน้ำย่อยเพิ่ม 500 เยนต่อคน"],
    "Can I pay with Alipay or WeChat Pay?": ["可以用支付宝或微信支付吗？","可以用支付寶或微信支付嗎？","알리페이나 위챗페이로 결제할 수 있나요?","จ่ายด้วย Alipay หรือ WeChat Pay ได้ไหม?"],
    "We accept credit cards, electronic payments and QR code payments. Please check individual services such as Alipay and WeChat Pay with the restaurant before you order.": ["本店接受信用卡、电子支付和二维码支付。支付宝、微信支付等具体支付应用是否可用，请在点餐前向店员确认。","本店接受信用卡、電子支付及 QR Code 支付。支付寶、微信支付等個別支付 App 是否適用，請在點餐前向店員確認。","신용카드, 전자결제, QR 코드 결제가 가능합니다. 알리페이, 위챗페이 등 개별 결제 서비스의 지원 여부는 주문 전에 매장에 확인해 주세요.","รับบัตรเครดิต การชำระเงินอิเล็กทรอนิกส์ และการชำระด้วย QR Code โปรดสอบถามร้านก่อนสั่งอาหารว่ารองรับบริการเฉพาะอย่าง Alipay หรือ WeChat Pay หรือไม่"],
    "On the rocks, with water or with soda": ["可加冰、兑水或兑苏打", "可加冰、加水或加蘇打水", "얼음·물·탄산수 중 선택", "ใส่น้ำแข็ง ผสมน้ำ หรือผสมโซดา"],
    "Skip to content": ["跳转到正文", "跳至主要內容", "본문 바로가기", "ข้ามไปที่เนื้อหา"],
    "Our story": ["我们的烤肉", "我們的燒肉", "매장 소개", "เรื่องราวของเรา"],
    "Menu": ["菜单", "菜單", "메뉴", "เมนู"],
    "To share": ["拼盘", "拼盤", "모둠 구이", "ชุดรวม"],
    "Visit us": ["店铺与交通", "店舖與交通", "오시는 길", "การเดินทาง"],
    "My picks": ["想吃清单", "想吃清單", "찜 목록", "รายการของฉัน"],
    "After the slopes,": ["滑雪之后，", "滑雪之後，", "스키를 즐긴 뒤엔", "หลังเล่นสกี"],
    "fire up your night.": ["就吃烤肉吧。", "就吃燒肉吧。", "불판 앞에서 따뜻한 저녁을.", "อุ่นใจกับมื้อปิ้งย่าง"],
    "A delicious reward for a day well spent.\nOne more plate. One more reason to gather.": ["尽兴游玩一天，用美味犒劳自己。\n轻松点一盘，大家围一桌。", "盡興遊玩一天，用美味犒勞自己。\n輕鬆點一盤，大家圍一桌。", "신나게 보낸 하루를 맛있게 마무리해 보세요.\n한 접시 더, 함께 나누는 이야기 한 자락 더.", "ให้รางวัลตัวเองหลังสนุกมาทั้งวัน\nชวนคนข้าง ๆ มาอร่อยด้วยกันอีกสักจาน"],
    "Explore the menu": ["查看菜单", "查看菜單", "메뉴 보기", "ดูเมนู"],
    "Start with a classic.": ["先来这一盘。", "先來這一盤。", "첫 접시는 기본부터.", "เริ่มด้วยจานคลาสสิก"],
    "incl. tax": ["含税", "含稅", "세금 포함", "รวมภาษี"],
    "From snowy slopes to a warm table.": ["雪山畅玩一天，围坐温暖餐桌。", "雪山暢玩一天，圍坐溫暖餐桌。", "눈 덮인 슬로프에서 따뜻한 식탁으로.", "จากลานสกีหิมะขาวสู่โต๊ะปิ้งย่างอุ่น ๆ"],
    "Illustrative image": ["图片仅供参考", "圖片僅供參考", "연출 이미지", "ภาพประกอบ"],
    "yen+": ["日元起", "日圓起", "엔부터", " เยนขึ้นไป"],
    "Everyday-priced beef kalbi": ["轻松享用牛五花", "輕鬆享用牛五花", "부담 없이 즐기는 소갈비", "เนื้อคารุบิในราคาสบายกระเป๋า"],
    " dishes": ["款", "款", "종", " รายการ"],
    "Meat, sides, rice & drinks": ["烤肉、米饭，还有举杯的快乐", "燒肉、米飯，還有舉杯的快樂", "고기·곁들임·식사·음료", "เนื้อย่าง เครื่องเคียง ข้าว และเครื่องดื่ม"],
    "Together in Naeba.": ["一起，相聚苗场。", "一起，相聚苗場。", "나에바에서 함께.", "พบกันที่นาเอบะ"],
    "With friends. With family. After the snow.": ["与朋友、与家人，滑雪归来相聚。", "與朋友、與家人，滑雪歸來相聚。", "눈밭에서 놀고 난 뒤, 친구와 가족이 한자리에.", "ชวนเพื่อนและครอบครัวมาล้อมเตาหลังเล่นหิมะ"],
    "Start with something good.": ["美味，就从这里开始。", "美味，就從這裡開始。", "맛있는 한 점으로 시작하세요.", "เริ่มมื้ออร่อยด้วยจานโปรด"],
    "Your first bite sets the mood.\nLet the good times begin.": ["肚子饿了，就先来一盘。\n美味时光，就此开始。", "肚子餓了，就先來一盤。\n美味時光，就此開始。", "첫 한 점부터 기분 좋게.\n즐거운 저녁이 시작됩니다.", "ความอร่อยคำแรก\nคือจุดเริ่มต้นของช่วงเวลาดี ๆ"],
    "OUR CLASSIC": ["招牌美味", "招牌美味", "대표 메뉴", "จานคลาสสิก"],
    "Rich, savory and made for a bowl of rice.\nAn easy-going yakiniku favorite.": ["裹上浓郁酱汁，米饭的好搭档。\n轻松享用，经典烤肉滋味。", "裹上濃郁醬汁，米飯的好搭檔。\n輕鬆享用，經典燒肉滋味。", "고소한 육즙이 가득해 따뜻한 밥과 잘 어울리는\n야키니쿠의 단골 메뉴입니다.", "รสเข้มข้น กินคู่กับข้าวสวยได้ลงตัว\nเมนูโปรดของคนรักปิ้งย่าง"],
    "View details +": ["查看详情 ＋", "查看詳情 ＋", "자세히 보기 +", "ดูรายละเอียด +"],
    "THE FIRST BITE": ["烤肉的第一口", "燒肉的第一口", "첫 한 점", "คำแรก"],
    "ONE LAST BOWL": ["美味直到最后", "美味直到最後", "마무리 한 그릇", "ปิดท้ายมื้อ"],
    "1 serving": ["1人份", "1人份", "1인분", "1 ที่"],
    "MADE TO": ["大家一起", "大家一起", "함께 즐기는", "จัดมา"],
    "SHARE": ["分享", "分享", "모둠 구이", "ให้แบ่งกัน"],
    "Good food.": ["美味，", "美味，", "맛있는 음식과", "อาหารอร่อย"],
    "Great company.": ["越分享越多。", "越分享越多。", "반가운 사람들.", "เมื่อได้กินด้วยกัน"],
    "Beef, pork and chicken on one generous platter.\nSet it in the middle.\nShare the food, share the stories.": ["牛五花、猪肉、鸡肉，一盘尽享。\n满足“每样都想尝”的丰盛拼盘。\n摆在桌子中间，美食与欢笑一起分享。", "牛五花、豬肉、雞肉，一盤盡享。\n滿足「每樣都想嚐」的豐盛拼盤。\n擺在桌子中間，美食與歡笑一起分享。", "소고기, 돼지고기, 닭고기를 한 접시에 푸짐하게.\n테이블 가운데 놓고\n이야기와 함께 나눠 드세요.", "เนื้อวัว หมู และไก่ จัดเต็มมาในจานเดียว\nวางไว้กลางโต๊ะ\nแบ่งกันชิม พลางเล่าเรื่องสนุก ๆ"],
    "Explore the platter": ["查看拼盘详情", "查看拼盤詳情", "모둠 메뉴 보기", "ดูชุดรวม"],
    "What are you craving?": ["今天，想烤什么？", "今天，想烤什麼？", "오늘은 뭘 드시겠어요?", "วันนี้อยากทานอะไร"],
    "All prices include tax": ["所有标价均含税", "所有標價均含稅", "모든 가격은 세금 포함", "ราคาทั้งหมดรวมภาษีแล้ว"],
    "Pick dishes & check your budget": ["挑选菜品，查看预算", "挑選餐點，查看預算", "메뉴를 고르고 예상 금액을 확인하세요", "เลือกเมนูและคำนวณค่าอาหาร"],
    "Tap + to add to your picks": ["点 ＋ 加入想吃清单", "點 ＋ 加入想吃清單", "+를 누르면 찜 목록에 추가됩니다", "แตะ + เพื่อเพิ่มในรายการ"],
    "No dishes matched your search.": ["未找到您要找的菜品。", "找不到您要找的餐點。", "검색 결과가 없습니다.", "ไม่พบเมนูที่ค้นหา"],
    "Try a different keyword.": ["请尝试其他关键词。", "請嘗試其他關鍵字。", "다른 검색어를 입력해 보세요.", "ลองใช้คำค้นอื่น"],
    "Clear search": ["清除搜索", "清除搜尋", "검색어 지우기", "ล้างคำค้น"],
    "A day to remember.": ["特别的一天，", "特別的一天，", "오래 기억에 남을 하루.", "วันที่น่าจดจำ"],
    "A table to return to.": ["也能轻松相聚。", "也能輕鬆相聚。", "다시 찾고 싶은 식탁.", "โต๊ะที่อยากกลับมานั่งอีก"],
    "Your favorites, your way.": ["喜欢什么，就点什么。", "喜歡什麼，就點什麼。", "좋아하는 부위를 취향대로.", "เลือกจานโปรดได้ตามใจ"],
    "From kalbi to a little wagyu indulgence. Order à la carte to suit your appetite.": ["从牛五花，到犒劳自己的和牛。单点自由选择，刚好满足今天的食欲。", "從牛五花，到犒勞自己的和牛。單點自由選擇，剛好滿足今天的食慾。", "소갈비부터 특별한 날을 위한 와규까지, 원하는 만큼 한 접시씩 주문하세요.", "ตั้งแต่คารุบิไปจนถึงเนื้อวากิว เลือกสั่งเป็นจานได้ตามชอบ"],
    "Share a platter and the day's best runs. Even the time spent grilling becomes part of the trip.": ["分享一盘烤肉，聊聊今天滑雪的精彩瞬间。烤肉和等待的时光，也成为旅途的回忆。", "分享一盤燒肉，聊聊今天滑雪的精彩瞬間。燒肉和等待的時光，也成為旅途的回憶。", "모둠 구이를 나눠 먹으며 오늘 가장 즐거웠던 코스 이야기를 나눠 보세요. 고기를 굽는 시간도 여행의 추억이 됩니다.", "แบ่งกันชิมชุดรวม พลางคุยกันถึงเส้นทางสกีที่ชอบที่สุดในวันนี้ ช่วงเวลาที่ได้ย่างเนื้อด้วยกันก็เป็นส่วนหนึ่งของทริป"],
    "Save room for the finale.": ["美味，不止烤肉。", "美味，不只燒肉。", "마무리 메뉴도 놓치지 마세요.", "อย่าลืมเผื่อท้องไว้ปิดท้ายมื้อ"],
    "Cheers to a day well spent.": ["为今天的滑雪时光，干杯。", "為今天的滑雪時光，乾杯。", "즐거운 하루를 위해 건배!", "ชนแก้วให้กับวันดี ๆ"],
    "Highballs and sours, too.": ["还有威士忌苏打和沙瓦。", "還有威士忌蘇打和沙瓦。", "하이볼과 사와도 준비되어 있습니다.", "มีไฮบอลและซาวร์ให้เลือกด้วย"],
    "Explore drinks": ["查看饮品菜单", "查看飲品菜單", "음료 메뉴 보기", "ดูเครื่องดื่ม"],
    "A ¥500 appetizer charge applies to each guest who orders alcohol.": ["点酒精饮品的顾客每位收取500日元小菜费。", "點酒精飲品的顧客每位收取500日圓小菜費。", "주류를 주문하신 분께는 1인당 기본 안주 요금 500엔이 부과됩니다.", "ผู้ที่สั่งเครื่องดื่มแอลกอฮอล์จะมีค่าอาหารเรียกน้ำย่อยคนละ ¥500"],
    "Soft drinks are also on the menu.": ["也提供软饮料。", "也提供無酒精飲料。", "무알코올 음료도 있습니다.", "มีเครื่องดื่มไม่มีแอลกอฮอล์ให้เลือกด้วย"],
    "Meet us in Naeba.": ["雪山旁，等你来。", "雪山旁，等你來。", "나에바에서 만나요.", "แล้วพบกันที่นาเอบะ"],
    "Naeba, Niigata": ["新潟县・苗场", "新潟縣・苗場", "니가타현 나에바", "นาเอบะ จังหวัดนีงาตะ"],
    "J-TRIP Main Building, 2F": ["J-TRIP 主楼2层", "J-TRIP 主樓2樓", "J-TRIP 본관 2층", "อาคารหลัก J-TRIP ชั้น 2"],
    "View on Google Maps": ["在Google地图中查看位置", "在Google地圖中查看位置", "Google 지도에서 보기", "ดูใน Google Maps"],
    "Illustration of the region, not a route map": ["插画仅为区域示意，并非路线图", "插畫僅為區域示意，並非路線圖", "주변을 그린 그림으로 실제 경로와 다릅니다", "ภาพประกอบบริเวณโดยรอบ ไม่ใช่แผนที่นำทาง"],
    "STORE INFORMATION": ["店铺信息", "店舖資訊", "매장 정보", "ข้อมูลร้าน"],
    "Yakiniku Ultra": ["焼肉うるとら", "焼肉うるとら", "야키니쿠 우루토라", "ยากินิกุ อุลตร้า"],
    "Address": ["地址", "地址", "주소", "ที่อยู่"],
    "J-TRIP Main Building, 2F\n181-1 Mikuni, Yuzawa, Niigata 949-6212": ["〒949-6212 日本新潟县南鱼沼郡汤泽町\n三国181-1 J-TRIP 主楼2层", "〒949-6212 日本新潟縣南魚沼郡湯澤町\n三國181-1 J-TRIP 主樓2樓", "J-TRIP 본관 2층\n〒949-6212 일본 니가타현 유자와마치 미쿠니 181-1", "อาคารหลัก J-TRIP ชั้น 2\n181-1 มิคุนิ เมืองยูซาวะ จังหวัดนีงาตะ 949-6212"],
    "Copy address": ["复制地址", "複製地址", "주소 복사", "คัดลอกที่อยู่"],
    "To be announced": ["确定后另行公布", "確定後另行公布", "추후 안내", "จะแจ้งให้ทราบภายหลัง"],
    "Hours": ["营业时间", "營業時間", "영업시간", "เวลาเปิดร้าน"],
    "By car": ["驾车到店", "開車到店", "자가용 이용 시", "เดินทางโดยรถยนต์"],
    "Before you visit.": ["到店之前。", "到店之前。", "방문 전 알아두세요.", "ก่อนไปที่ร้าน"],
    "Is this an all-you-can-eat restaurant?": ["这里是自助不限量烤肉店吗？", "這裡是燒肉吃到飽嗎？", "무한 리필이 가능한가요?", "มีบุฟเฟต์ไหม"],
    "What about food allergies?": ["可以确认过敏原信息吗？", "可以確認過敏原資訊嗎？", "식품 알레르기가 있으면 어떻게 하나요?", "หากมีอาการแพ้อาหารต้องทำอย่างไร"],
    "Does My picks place an order?": ["“想吃清单”可以下单吗？", "「想吃清單」可以點餐嗎？", "찜 목록에 담으면 주문이 되나요?", "การเพิ่มเมนูในรายการของฉันถือเป็นการสั่งอาหารไหม"],
    "My picks helps you plan dishes and estimate your budget. It does not send an order or reservation. Add dishes to see the tax-inclusive total and approximate cost per person.": ["想吃清单用于到店前挑选菜品和估算预算，不会发送订单或预约。添加菜品后，可查看含税总额及按人数平摊的参考金额。", "想吃清單用於到店前挑選餐點和估算預算，不會傳送訂單或訂位。加入餐點後，可查看含稅總額及按人數平攤的參考金額。", "찜 목록은 메뉴를 미리 고르고 예상 금액을 확인하는 기능입니다. 주문이나 예약이 접수되지는 않습니다. 메뉴를 담으면 세금 포함 합계와 1인당 예상 금액이 표시됩니다.", "รายการของฉันช่วยวางแผนมื้ออาหารและประเมินค่าใช้จ่าย เมื่อเพิ่มเมนูแล้วจะเห็นยอดรวมภาษีและค่าใช้จ่ายโดยประมาณต่อคน ระบบจะไม่ส่งคำสั่งอาหารหรือจองโต๊ะ"],
    "Make yakiniku part of your Naeba trip.": ["下一次苗场之旅，别忘了烤肉。", "下一次苗場之旅，別忘了燒肉。", "나에바 여행의 한 끼는 야키니쿠로.", "เติมความอร่อยให้ทริปนาเอบะด้วยมื้อปิ้งย่าง"],
    "Open my picks": ["打开想吃清单", "開啟想吃清單", "찜 목록 열기", "เปิดรายการของฉัน"],
    "About this site": ["关于本网站", "關於本網站", "사이트 안내", "เกี่ยวกับเว็บไซต์นี้"],
    "Location": ["交通", "交通", "위치", "ที่ตั้ง"],
    "Plan your meal and check your budget.": ["挑选菜品，查看今天的预算。", "挑選餐點，查看今天的預算。", "메뉴를 고르고 예상 금액을 확인하세요.", "วางแผนมื้ออาหารและคำนวณค่าใช้จ่าย"],
    "Choose your first plate.": ["选好第一盘吧。", "選好第一盤吧。", "첫 메뉴를 골라 보세요.", "เลือกจานแรกได้เลย"],
    "Tap + on any dish to add it here.": ["点击菜品旁的 ＋，即可添加到这里。", "點選餐點旁的 ＋，即可加入這裡。", "메뉴의 +를 누르면 이곳에 추가됩니다.", "แตะ + ที่เมนูเพื่อเพิ่มลงในรายการนี้"],
    "Back to menu": ["返回菜单", "返回菜單", "메뉴로 돌아가기", "กลับไปที่เมนู"],
    "Total (incl. tax)": ["合计（含税）", "合計（含稅）", "합계 (세금 포함)", "ยอดรวมภาษี"],
    "How many people?": ["几位一起用餐？", "幾位一起用餐？", "인원", "จำนวนผู้ทาน"],
    "people": ["人", "人", "명", "คน"],
    "Approx. per person": ["每人参考金额", "每人參考金額", "1인당 예상 금액", "เฉลี่ยต่อคนโดยประมาณ"],
    "Estimated by adding the tax-inclusive price of each selected item. Extra orders and charges such as the appetizer charge are not included.": ["按每件商品的含税价格合计估算，不含追加点单和小菜费等。", "按每件商品的含稅價格合計估算，不含追加點餐和小菜費等。", "선택한 메뉴의 세금 포함 가격을 합산한 예상 금액입니다. 추가 주문이나 기본 안주 요금 등은 포함되지 않습니다.", "ยอดประมาณการคำนวณจากราคารวมภาษีของแต่ละรายการที่เลือก ไม่รวมรายการที่สั่งเพิ่มหรือค่าใช้จ่ายอื่น เช่น ค่าอาหารเรียกน้ำย่อย"],
    "Copy my picks": ["复制清单", "複製清單", "찜 목록 복사", "คัดลอกรายการ"],
    "Clear my picks": ["清空清单", "清空清單", "찜 목록 비우기", "ล้างรายการ"],
    "Saved on this device only. No order or reservation is sent.": ["清单仅保存在本设备中，不会发送订单或预约。", "清單僅儲存在本裝置中，不會傳送訂單或訂位。", "이 기기에만 저장됩니다. 주문이나 예약은 접수되지 않습니다.", "บันทึกในอุปกรณ์นี้เท่านั้น ไม่มีการส่งคำสั่งอาหารหรือจองโต๊ะ"],
    "Your picks and language preference are stored locally in this browser. We do not ask for names or phone numbers, or send order or reservation data. You can clear your picks in the list.": ["“想吃清单”和语言设置保存在当前浏览器的本地存储中。无需输入姓名、电话号码等信息，也不会发送订单或预约数据。您可以在清单中清除已选商品。", "「想吃清單」和語言設定儲存在目前瀏覽器的本機儲存空間中。無需輸入姓名、電話號碼等資訊，也不會傳送訂單或訂位資料。您可以在清單中清除已選商品。", "찜 목록과 언어 설정은 이 브라우저에만 저장됩니다. 이름이나 전화번호를 요청하지 않으며, 주문이나 예약 정보를 전송하지 않습니다. 찜 목록은 목록 화면에서 비울 수 있습니다.", "รายการและภาษาที่เลือกจะเก็บไว้ในเบราว์เซอร์นี้เท่านั้น เราไม่ขอชื่อหรือเบอร์โทรศัพท์ และไม่ส่งข้อมูลการสั่งอาหารหรือจองโต๊ะ คุณล้างรายการได้ในหน้ารายการของฉัน"],
    "External services such as Google Maps have their own privacy policies.": ["Google地图等外部链接服务适用各自的隐私政策。", "Google地圖等外部連結服務適用各自的隱私權政策。", "Google 지도 등 외부 서비스에는 해당 서비스의 개인정보 처리방침이 적용됩니다.", "บริการภายนอก เช่น Google Maps มีนโยบายความเป็นส่วนตัวของตนเอง"],
    "Menu categories": ["菜单分类", "菜單分類", "메뉴 분류", "หมวดหมู่เมนู"],
    " concept image": ["示意图", "示意圖", " 연출 이미지", " (ภาพประกอบ)"],
    ": view details": ["：查看详情", "：查看詳情", " 상세 보기", " ดูรายละเอียด"],
    ": add to my meal list": ["：加入想吃清单", "：加入想吃清單", " 찜 목록에 추가", " เพิ่มในรายการของฉัน"],
    "Add to my meal list": ["加入想吃清单", "加入想吃清單", "찜 목록에 추가", "เพิ่มในรายการของฉัน"],
    "The meal list uses the regular-size price.": ["加入想吃清单时按普通份价格计算。", "加入想吃清單時按一般份量價格計算。", "찜 목록에는 기본 사이즈 가격이 적용됩니다.", "รายการของฉันใช้ราคาขนาดปกติ"],
    "You can add up to 99 of each item.": ["每种商品最多可添加99份。", "每種商品最多可加入99份。", "같은 메뉴는 최대 99개까지 담을 수 있습니다.", "เพิ่มแต่ละเมนูได้สูงสุด 99 รายการ"],
    ": remove": ["：删除", "：刪除", " 삭제", " ลบออก"],
    ": decrease quantity": ["：减少数量", "：減少數量", " 수량 줄이기", " ลดจำนวน"],
    "Quantity": ["数量", "數量", "수량", "จำนวน"],
    ": increase quantity": ["：增加数量", "：增加數量", " 수량 늘리기", " เพิ่มจำนวน"],
    "Search kalbi, noodles, beer…": ["牛五花、冷面、啤酒…", "牛五花、冷麵、啤酒…", "갈비, 냉면, 맥주 검색…", "ค้นหาคารุบิ บะหมี่ เบียร์…"],
    "Search the menu": ["搜索菜单", "搜尋菜單", "메뉴 검색", "ค้นหาเมนู"],
    "Toggle navigation": ["展开或收起导航", "展開或收起導覽", "메뉴 열기·닫기", "เปิดหรือปิดเมนูนำทาง"],
    "Main navigation": ["主导航", "主要導覽", "주요 메뉴", "เมนูนำทางหลัก"],
    "Close": ["关闭", "關閉", "닫기", "ปิด"],
    "YAKINIKU ULTRA | My meal list": ["焼肉うるとら｜想吃清单", "焼肉うるとら｜想吃清單", "야키니쿠 우루토라 | 찜 목록", "YAKINIKU ULTRA | รายการของฉัน"],
    "Meal list copied": ["已复制想吃清单", "已複製想吃清單", "찜 목록을 복사했습니다", "คัดลอกรายการแล้ว"],
    "Copy is unavailable. You can take a screenshot of your list.": ["无法复制，请使用清单页面的截图。", "無法複製，請使用清單頁面的螢幕截圖。", "복사할 수 없습니다. 찜 목록 화면을 캡처해 주세요.", "คัดลอกไม่ได้ ลองบันทึกภาพหน้าจอรายการแทน"],
    "Your list is now empty": ["清单已清空", "清單已清空", "찜 목록을 비웠습니다", "ล้างรายการแล้ว"],
    "Address copied": ["地址已复制", "地址已複製", "주소를 복사했습니다", "คัดลอกที่อยู่แล้ว"],
    "Copy is unavailable. Select and copy the displayed address instead.": ["无法复制，请选中页面上的地址后复制。", "無法複製，請選取頁面上的地址後複製。", "복사할 수 없습니다. 표시된 주소를 선택해 복사해 주세요.", "คัดลอกไม่ได้ กรุณาเลือกที่อยู่ที่แสดงแล้วคัดลอกด้วยตัวเอง"],
    "All": ["全部", "全部", "전체", "ทั้งหมด"],
    "Highlights": ["推荐", "推薦", "추천", "เมนูแนะนำ"],
    "Beef & platters": ["牛肉与拼盘", "牛肉與拼盤", "소고기·모둠", "เนื้อวัวและชุดรวม"],
    "Pork & chicken": ["猪肉与鸡肉", "豬肉與雞肉", "돼지고기·닭고기", "หมูและไก่"],
    "Offal": ["内脏", "內臟", "내장류", "เครื่องใน"],
    "Salads & sides": ["沙拉与小菜", "沙拉與小菜", "샐러드·곁들임", "สลัดและเครื่องเคียง"],
    "Drinks": ["饮品", "飲品", "음료·주류", "เครื่องดื่ม"],
    "One plate": ["1盘", "1盤", "한 접시", "1 จาน"],
    "Onion, cabbage, green pepper & mushrooms": ["洋葱、卷心菜、青椒、蘑菇", "洋蔥、高麗菜、青椒、菇類", "양파·양배추·피망·버섯", "หอมหัวใหญ่ กะหล่ำปลี พริกหวานเขียว และเห็ด"],
    "Two prawns": ["2只", "2隻", "새우 2마리", "กุ้ง 2 ตัว"],
    "Two pieces": ["2个", "2個", "2개", "2 ชิ้น"],
    "Small bowl": ["小碗", "小碗", "작은 그릇", "ถ้วยเล็ก"],
    "Cabbage, radish & cucumber": ["白菜、白萝卜、黄瓜", "白菜、白蘿蔔、小黃瓜", "배추·무·오이", "กะหล่ำปลี หัวไชเท้า และแตงกวา"],
    "Bean sprouts, spinach & carrots": ["豆芽、菠菜、胡萝卜", "豆芽、菠菜、紅蘿蔔", "콩나물·시금치·당근", "ถั่วงอก ผักโขม และแครอต"],
    "Sharing plate": ["分享盘", "分享盤", "여럿이 나누는 한 접시", "จานสำหรับแบ่งกัน"],
    "Small plate": ["小碟", "小碟", "작은 접시", "จานเล็ก"],
    "One plate of lettuce for wrapping": ["包肉用生菜1盘", "包肉用生菜1盤", "쌈용 상추 한 접시", "ผักกาดหอมสำหรับห่อเนื้อ 1 จาน"],
    "One serving": ["1人份", "1人份", "1인분", "1 ที่"],
    "Small bowl · non-spicy": ["小碗・不辣", "小碗・不辣", "작은 그릇 · 맵지 않음", "ถ้วยเล็ก · ไม่เผ็ด"],
    "Regular mug ¥649 · large mug ¥999": ["中杯649日元／大杯999日元", "中杯649日圓／大杯999日圓", "중간 잔 ¥649 · 큰 잔 ¥999", "แก้วปกติ ¥649 · แก้วใหญ่ ¥999"],
    "One medium bottle": ["中瓶1瓶", "中瓶1瓶", "중병 1병", "ขวดกลาง 1 ขวด"],
    "One small bottle or can": ["小瓶或罐装1份", "小瓶或罐裝1份", "소병 1병 또는 1캔", "ขวดเล็กหรือกระป๋อง 1 หน่วย"],
    "Regular ¥549 · mega ¥899": ["普通杯549日元／超大杯899日元", "一般杯549日圓／超大杯899日圓", "기본 ¥549 · 메가 ¥899", "ขนาดปกติ ¥549 · เมกะ ¥899"],
    "Regular ¥499 · mega ¥799": ["普通杯499日元／超大杯799日元", "一般杯499日圓／超大杯799日圓", "기본 ¥499 · 메가 ¥799", "ขนาดปกติ ¥499 · เมกะ ¥799"],
    "Regular glass": ["普通杯", "一般杯", "기본 잔", "แก้วขนาดปกติ"],
    "One glass": ["1杯", "1杯", "1잔", "1 แก้ว"],
    "180ml · chilled or warm": ["1合（180ml）・冷／温", "1合（180ml）・冷／溫", "180ml · 차갑게 또는 따뜻하게", "180 มล. · เย็นหรืออุ่น"],
    "On the rocks, with water or hot water": ["加冰、兑水或兑热水", "加冰、加水或加熱水", "얼음·물·따뜻한 물 중 선택", "ใส่น้ำแข็ง ผสมน้ำ หรือผสมน้ำร้อน"],
    "On the rocks or with soda": ["加冰或兑苏打水", "加冰或加蘇打水", "얼음·탄산수 중 선택", "ใส่น้ำแข็งหรือผสมโซดา"],
    "180ml": ["1合（180ml）", "1合（180ml）", "180ml", "180 มล."],
    "One cup · hot or iced": ["1杯・热／冷", "1杯・熱／冷", "1잔 · 따뜻하게 또는 차갑게", "1 แก้ว · ร้อนหรือเย็น"],
    "Signature": ["招牌", "招牌", "대표 메뉴", "เมนูเด่น"],
    "Limited": ["限量", "限量", "한정", "จำนวนจำกัด"],
    "From Niigata": ["新潟县产", "新潟縣產", "니가타현산", "จากจังหวัดนีงาตะ"],
    "¥499": ["499日元", "499日圓", "¥499", "¥499"],
    "For 2–3": ["适合2～3人", "適合2～3人", "2~3인용", "สำหรับ 2–3 คน"],
    "For 2": ["适合2人", "適合2人", "2인용", "สำหรับ 2 คน"],
    "Non-spicy": ["不辣", "不辣", "맵지 않음", "ไม่เผ็ด"],
    "Alcohol-free": ["无酒精", "無酒精", "논알코올", "ไม่มีแอลกอฮอล์"],
    "Beef kalbi": ["牛五花", "牛五花", "소갈비", "เนื้อคารุบิ"],
    "Per plate": ["每盘", "每盤", "한 접시 기준", "ต่อจาน"],
    "Salted beef tongue": ["盐烤牛舌", "鹽烤牛舌", "우설 소금구이", "ลิ้นวัวปรุงเกลือ"],
    "Grill until fragrant and take a bite.\nA perfect start to the meal.": ["烤至飘香，尝上一口。\n从第一片起，尽享美好时光。", "烤至飄香，嚐上一口。\n從第一片起，盡享美好時光。", "노릇하게 구워 한 점 드셔 보세요.\n첫 접시로 잘 어울립니다.", "ย่างจนหอมแล้วลองชิมสักคำ\nจานแรกที่เข้ากับมื้อปิ้งย่าง"],
    "Bibimbap": ["韩式拌饭", "韓式拌飯", "비빔밥", "บิบิมบับ"],
    "Mix colorful namul and kimchi with rice.\nEnjoy every flavor in a single bite.": ["把各色拌菜和泡菜拌入米饭，\n一口尝遍丰富滋味。", "將各色拌菜和泡菜拌入白飯，\n一口嚐遍豐富滋味。", "알록달록한 나물과 김치를 밥에 비벼\n한입에 조화로운 맛을 즐겨 보세요.", "คลุกข้าวกับนามุลหลากสีและกิมจิ\nอร่อยครบทุกรสในคำเดียว"],
    "Some images are AI-generated. Products, portions and presentation may vary.": ["部分图片由AI生成。实际菜品、分量和摆盘可能有所不同。", "部分圖片由AI生成。實際餐點、份量和擺盤可能有所不同。", "일부 이미지는 AI로 제작되었습니다. 실제 메뉴의 구성과 양, 담음새는 다를 수 있습니다.", "ภาพบางส่วนสร้างด้วย AI อาหารจริง ปริมาณ และการจัดจานอาจแตกต่างจากภาพ"],
    "Platter A": ["拼盘A", "拼盤A", "모둠 A", "ชุดรวม A"],
    "Three cuts of beef, pork & chicken": ["牛、猪、鸡三种烤肉", "牛、豬、雞三種燒肉", "소고기·돼지고기·닭고기 3종", "เนื้อย่าง 3 อย่าง ทั้งเนื้อวัว หมู และไก่"],
    "Beef kalbi, Japanese pork belly & chicken neck": ["牛五花、日本产猪五花、鸡颈肉", "牛五花、日本產豬五花、雞頸肉", "소갈비·일본산 삼겹살·닭목살", "เนื้อคารุบิ หมูสามชั้นญี่ปุ่น และเนื้อคอไก่"],
    "54 dishes and 45 drinks. 99 choices in all.": ["54款菜品，45款饮品，共99款。","54款餐點，45款飲品，共99款。","음식 54종과 음료·주류 45종, 총 99종입니다.","อาหาร 54 รายการ เครื่องดื่ม 45 รายการ รวม 99 รายการ"],
    "1 · Two signature dishes": ["1 · 两大招牌菜", "1 · 兩大招牌菜", "1 · 대표 메뉴 2종", "1 · สองเมนูขึ้นชื่อ"],
    "4 · Sharing platters": ["4 · 拼盘","4 · 拼盤","4 · 모둠 메뉴","4 · ชุดเนื้อรวม"],
    "2 · Kalbi, rosu and harami": ["2 · 牛五花、牛里脊和横膈膜","2 · 牛五花、牛里肌和橫膈膜","2 · 갈비·로스·안창살","2 · คารุบิ โรสุ และฮารามิ"],
    "3 · Wagyu beef": ["3 · 和牛","3 · 和牛","3 · 와규","3 · เนื้อวากิว"],
    "5 · Tongue and sausages": ["5 · 舌肉和香肠", "5 · 舌肉與香腸", "5 · 우설·돼지 혀·소시지", "5 · ลิ้นและไส้กรอก"],
    "7 · Chicken neck and pork": ["7 · 鸡颈肉和烤猪肉","7 · 雞頸肉與烤豬肉","7 · 닭목살·돼지고기","7 · เนื้อคอไก่และหมูย่าง"],
    "6 · Grilled offal": ["6 · 烤内脏","6 · 烤內臟","6 · 곱창·내장 구이","6 · เครื่องในย่าง"],
    "8 · Kimchi, salads and sides": ["8 · 泡菜、沙拉和小菜", "8 · 泡菜、沙拉與小菜", "8 · 김치·샐러드·곁들임 요리", "8 · กิมจิ สลัด และเครื่องเคียง"],
    "9 · Rice dishes and soups": ["9 · 米饭和汤", "9 · 飯類與湯品", "9 · 밥·국물 요리", "9 · ข้าวและซุป"],
    "10 · Noodles and desserts": ["10 · 面食和甜品", "10 · 麵食與甜點", "10 · 면·디저트", "10 · เมนูเส้นและของหวาน"],
    "View the in-store photo menu": ["查看店内图文菜单", "查看店內圖文菜單", "매장 사진 메뉴판 보기", "ดูเมนูพร้อมภาพของทางร้าน"],
    "Previous page": ["上一页", "上一頁", "이전 페이지", "หน้าก่อนหน้า"],
    "Next page": ["下一页", "下一頁", "다음 페이지", "หน้าถัดไป"],
    "Open full-size image": ["查看大图", "查看大圖", "크게 보기", "ดูภาพขนาดเต็ม"],
    "Close photo menu": ["收起图文菜单", "收合圖文菜單", "사진 메뉴판 닫기", "ปิดเมนูรูปภาพ"],
    "Platters are priced per plate.": ["※拼盘按盘计价。", "※拼盤按盤計價。", "모둠 메뉴는 한 접시 기준 가격입니다.", "ชุดรวมคิดราคาต่อจาน"],
    "Bibimbap, Morioka cold noodles, ice cream and almond jelly. Something for everyone until the last bite.": ["韩式拌饭、盛冈冷面、冰淇淋和杏仁豆腐。直到最后一口，每个人都能尽兴。", "韓式拌飯、盛岡冷麵、冰淇淋和杏仁豆腐。直到最後一口，每個人都能盡興。", "비빔밥, 모리오카 냉면, 아이스크림, 안닌도후까지. 마지막 한입도 취향에 맞게 골라 보세요.", "ปิดท้ายมื้อได้ตามใจ ทั้งบิบิมบับ บะหมี่เย็นโมริโอกะ ไอศกรีม และเต้าฮวยอัลมอนด์"],
    "There is no all-you-can-eat plan. Choose individual cuts or share Platter A or B.": ["本店不提供自助不限量套餐。可以单点喜欢的肉类，也可以选择拼盘A或B。", "本店沒有吃到飽方案。可單點喜歡的肉類，也可選擇拼盤A或B。", "무한 리필은 제공하지 않습니다. 원하는 부위를 한 접시씩 주문하시거나 모둠 A 또는 B를 함께 즐겨 보세요.", "ไม่มีบุฟเฟต์ เลือกสั่งเนื้อเป็นจาน หรือสั่งชุดรวม A หรือ B มาแบ่งกันได้"],
    "What can children enjoy?": ["有哪些适合孩子的菜品？", "有哪些適合小朋友的餐點？", "아이가 먹을 만한 메뉴도 있나요?", "มีเมนูอะไรสำหรับเด็กบ้าง"],
    "There is no separate kids’ menu. Options include small rice, egg drop soup, sausages and ice cream.": ["没有单独的儿童菜单，可选择小份米饭、蛋花汤、香肠或冰淇淋等。", "沒有獨立的兒童菜單，可選擇小碗白飯、蛋花湯、香腸或冰淇淋等。", "별도의 어린이 메뉴는 없습니다. 공깃밥(소), 달걀국, 소시지, 아이스크림 등을 주문하실 수 있습니다.", "ไม่มีเมนูเด็กแยกต่างหาก แต่มีข้าวสวยถ้วยเล็ก ซุปไข่ ไส้กรอก และไอศกรีม"],
    " plate": ["盘", "盤", "접시", " จาน"],
    "Tongue": ["牛舌与猪舌", "牛舌與豬舌", "우설·돼지 혀", "ลิ้นวัวและลิ้นหมู"],
    "Other grill items": ["其他烤物", "其他烤物", "기타 구이", "ของย่างอื่น ๆ"],
    "Rice": ["米饭", "飯類", "밥류", "ข้าว"],
    "Soups": ["汤类", "湯品", "국물 요리", "ซุป"],
    "Noodles": ["面食", "麵食", "면류", "เมนูเส้น"],
    "Desserts": ["甜品", "甜點", "디저트", "ของหวาน"],
    "Draft beer": ["生啤酒", "生啤酒", "생맥주", "เบียร์สด"],
    "Naeba · Friday, December 18, 2026": ["2026年12月18日（周五）苗场开业", "2026年12月18日（週五）苗場開幕", "나에바 · 2026년 12월 18일 금요일", "นาเอบะ · วันศุกร์ที่ 18 ธันวาคม 2026"],
    "Opening date": ["开业日期", "開幕日期", "개업일", "วันเปิดร้าน"],
    "Friday, December 18, 2026": ["2026年12月18日（周五）", "2026年12月18日（週五）", "2026년 12월 18일 금요일", "วันศุกร์ที่ 18 ธันวาคม 2026"],
    "Menu items and prices may change depending on availability.": ["※菜品和价格可能因供货情况而变动。", "※餐點與價格可能因供貨狀況而變動。", "식재료 수급 상황에 따라 메뉴와 가격이 변경될 수 있습니다.", "รายการอาหารและราคาอาจเปลี่ยนแปลงตามวัตถุดิบที่มี"],
    "After a day at Naeba Ski Resort\nor a quiet afternoon at your lodge,\ngather around the grill for dinner.": ["在苗场滑雪场尽情滑雪，\n或在旅馆悠闲度过午后，\n晚餐一起吃日式烤肉吧。", "在苗場滑雪場盡情滑雪，\n或在旅館悠閒度過午後，\n晚餐一起吃日式燒肉吧。", "나에바 스키장에서 신나는 하루를 보내셨나요?\n숙소에서 느긋하게 오후를 즐기셨나요?\n저녁에는 불판 앞에 모여 보세요.", "หลังสนุกที่นาเอบะสกีรีสอร์ต\nหรือพักผ่อนสบาย ๆ ที่ที่พักยามบ่าย\nมาล้อมเตาปิ้งย่างกันมื้อเย็น"],
    "Use Google Maps for directions from Naeba Ski Resort or your accommodation.": ["从苗场滑雪场或住宿地点出发，请使用 Google 地图查看路线。", "從苗場滑雪場或住宿地點出發，請使用 Google 地圖查看路線。", "나에바 스키장이나 숙소에서 출발하는 길은 Google 지도에서 확인하세요.", "ใช้ Google Maps เพื่อดูเส้นทางจากนาเอบะสกีรีสอร์ตหรือที่พักของคุณ"],
    "Good times belong around the grill.": ["围着同一块烤盘，吃得更开心。", "圍著同一塊烤盤，吃得更開心。", "불판 앞에 모이면 즐거움이 더해집니다.", "ช่วงเวลาดี ๆ รอบเตาปิ้งย่าง"],
    "If you have a food allergy, ask our staff before ordering. Shared kitchen equipment means we cannot rule out cross-contact.": ["如有食物过敏，请在点餐前向店员确认。由于共用厨房和炊具，无法完全避免过敏原交叉接触。", "如有食物過敏，請在點餐前向店員確認。由於共用廚房與烹調器具，無法完全避免過敏原交叉接觸。", "식품 알레르기가 있으시면 주문 전에 직원에게 알려 주세요. 조리 기구를 함께 사용하므로 알레르기 유발 물질이 섞일 수 있습니다.", "หากแพ้อาหาร โปรดสอบถามพนักงานก่อนสั่ง เนื่องจากครัวใช้อุปกรณ์ร่วมกัน จึงอาจมีสารก่อภูมิแพ้ปนเปื้อนได้"],
    "How can I reserve a table?": ["如何订位？", "如何訂位？", "예약은 어떻게 하나요?", "จองโต๊ะได้อย่างไร"],
    "Reservations are by phone only. Use the call button below to reserve a table.": ["仅接受电话预约。请点击下方的电话预约按钮。", "僅接受電話訂位。請點選下方的電話訂位按鈕。", "예약은 전화로만 받습니다. 아래 버튼을 눌러 전화해 주세요.", "รับจองทางโทรศัพท์เท่านั้น แตะปุ่มโทรด้านล่างเพื่อจองโต๊ะ"],
    "Call to book": ["电话预约", "電話訂位", "전화 예약", "โทรจองโต๊ะ"],
    "Call +81 50-1786-1515": ["电话预约 +81 50-1786-1515", "電話訂位 +81 50-1786-1515", "전화 +81 50-1786-1515", "โทร +81 50-1786-1515"],
    "Yakiniku Ultra in Naeba, Yuzawa, Niigata. Some images are AI-generated.": ["焼肉うるとら位于新潟县汤泽町苗场。部分图片由 AI 生成。", "焼肉うるとら位於新潟縣湯澤町苗場。部分圖片由 AI 生成。", "니가타현 유자와마치 나에바의 야키니쿠 우루토라입니다. 일부 이미지는 AI로 제작되었습니다.", "ยากินิกุ อุลตร้า นาเอบะ เมืองยูซาวะ จังหวัดนีงาตะ ภาพบางส่วนสร้างด้วย AI"],
    "This is the official website of Yakiniku Ultra, a Japanese BBQ restaurant in Naeba, Yuzawa, Niigata.": ["这里是新潟县汤泽町苗场日式烤肉店「焼肉うるとら」的官方网站。", "這裡是新潟縣湯澤町苗場日式燒肉店「焼肉うるとら」的官方網站。", "니가타현 유자와마치 나에바에 있는 일본식 고기구이 전문점 야키니쿠 우루토라의 공식 사이트입니다.", "เว็บไซต์ทางการของยากินิกุ อุลตร้า ร้านปิ้งย่างญี่ปุ่นในนาเอบะ เมืองยูซาวะ จังหวัดนีงาตะ"],
    "4:30–11:30 pm (last orders at 11 pm)": ["16:30–23:30（最后点餐 23:00）", "16:30–23:30（最後點餐 23:00）", "16:30~23:30 (주문 마감 23:00)", "16:30–23:30 น. (รับออเดอร์สุดท้าย 23:00 น.)"],
    "Reservations by phone only": ["仅接受电话预约", "僅接受電話訂位", "예약은 전화로만 받습니다", "รับจองทางโทรศัพท์เท่านั้น"],
    "Phone reservations": ["电话预约", "電話訂位", "예약 전화", "โทรจองโต๊ะ"],
    "+81 50-1786-1515": ["+81 50-1786-1515", "+81 50-1786-1515", "+81 50-1786-1515", "+81 50-1786-1515"],
    "This list does not place an order or reservation.": ["此清单不会提交订单或预约。", "此清單不會送出訂單或訂位。", "찜 목록으로 주문이나 예약이 접수되지는 않습니다.", "รายการนี้ไม่ใช่การสั่งอาหารหรือจองโต๊ะ"],
    "Photos are illustrative. Please check with staff about allergies before ordering.": ["图片仅供参考。如有食物过敏，请在点餐前向店员确认。", "圖片僅供參考。如有食物過敏，請在點餐前向店員確認。", "사진은 연출된 이미지입니다. 식품 알레르기가 있으시면 주문 전에 직원에게 알려 주세요.", "ภาพใช้เพื่อประกอบเท่านั้น หากแพ้อาหาร โปรดสอบถามพนักงานก่อนสั่ง"],
    "Season": ["营业季节", "營業期間", "영업 기간", "ช่วงเปิดให้บริการ"],
    "Open daily during ski season only": ["仅在滑雪季营业，期间每天营业", "僅於滑雪季營業，期間天天營業", "스키 시즌에만 매일 영업", "เปิดทุกวันเฉพาะช่วงฤดูสกี"],
    "Payment": ["支付方式", "付款方式", "결제 수단", "การชำระเงิน"],
    "Credit cards, electronic payments and QR code payments": ["信用卡、电子支付、扫码支付", "信用卡、電子支付、掃碼支付", "신용카드·전자결제·QR 코드 결제", "บัตรเครดิต การชำระเงินอิเล็กทรอนิกส์ และคิวอาร์โค้ด"],
    "Parking": ["停车场", "停車場", "주차", "ที่จอดรถ"],
    "You can park in the gravel lot at nearby Guest House Heidi (ゲストハウスハイジ).": ["可使用附近「ゲストハウスハイジ」的碎石停车场。", "可使用附近「ゲストハウスハイジ」的碎石停車場。", "인근 게스트하우스 하이디(ゲストハウスハイジ)의 자갈 주차장을 이용하실 수 있습니다.", "จอดรถได้ที่ลานกรวดของเกสต์เฮาส์ไฮดี้ (ゲストハウスハイジ) ใกล้ร้าน"],
    "Open daily during ski season only.\n4:30–11:30 pm · Last orders at 11 pm. Phone bookings only.": ["仅在滑雪季营业，期间每天营业。\n16:30–23:30（最后点餐 23:00），仅接受电话预约。", "僅於滑雪季營業，期間天天營業。\n16:30–23:30（最後點餐 23:00），僅接受電話訂位。", "스키 시즌에만 매일 영업합니다.\n16:30~23:30 · 주문 마감 23:00 · 전화 예약만 가능", "เปิดทุกวันเฉพาะช่วงฤดูสกี\n16:30–23:30 น. รับออเดอร์สุดท้าย 23:00 น. จองทางโทรศัพท์เท่านั้น"],
    "Beef kalbi on the grill, illustrative photo": [null, null, "불판 위에서 구워지는 소갈비 연출 사진", "ภาพประกอบเนื้อคารุบิบนเตาย่าง"],
    "Platter A (beef kalbi, Japanese pork belly & chicken neck)": [null, null, "모둠 A (소갈비·일본산 삼겹살·닭목살)", "ชุดรวม A (เนื้อคารุบิ หมูสามชั้นญี่ปุ่น และเนื้อคอไก่)"],
    "Chilled draft beer, illustrative photo": [null, null, "시원한 생맥주 연출 사진", "ภาพประกอบเบียร์สดเย็น ๆ"],
    "Yakiniku Ultra home": [null, null, "야키니쿠 우루토라 홈", "หน้าแรกของยากินิกุ อุลตร้า"],
    "Choose language": [null, null, "언어 선택", "เลือกภาษา"],
    "Dish details": [null, null, "메뉴 상세 정보", "รายละเอียดเมนู"],
    "Illustration of beef kalbi sizzling on a grill": [null, null, "불판 위에서 노릇하게 구워지는 소갈비 연출 이미지", "ภาพประกอบเนื้อคารุบิย่างบนเตา"],
    "Illustration of chilled draft beer": [null, null, "시원한 생맥주 연출 이미지", "ภาพประกอบเบียร์สดเย็น ๆ"],
    "JavaScript is disabled. All dish names and prices are listed below. Enable JavaScript to use menu search and My picks.": [null, null, "JavaScript가 꺼져 있습니다. 아래에서 전체 메뉴와 가격을 확인할 수 있습니다. 메뉴 검색과 찜 목록을 이용하려면 JavaScript를 켜 주세요.", "JavaScript ปิดอยู่ ดูชื่อเมนูและราคาทั้งหมดได้ด้านล่าง เปิด JavaScript เพื่อค้นหาเมนูและใช้รายการของฉัน"],
    "Wagyu brisket, wasabi rib meat, premium short rib & premium lean wagyu": ["和牛胸肉、山葵牛肋条、特选和牛五花、上等和牛瘦肉","和牛胸肉、山葵牛肋條、特選和牛五花、上等和牛赤身","와규 갈비·와사비 와규 갈빗살·와규 특상 갈비·와규 상급 살코기","คารุบิวากิว เนื้อร่องซี่โครงวากิวกับวาซาบิ คารุบิวากิวเกรดพิเศษ และเนื้อแดงวากิวพรีเมียม"],
    "Daily in ski season · 4:30–11:30 pm · Last orders 11 pm": ["滑雪季每天营业　16:30–23:30（最后点餐 23:00）", "滑雪季天天營業　16:30–23:30（最後點餐 23:00）", "스키 시즌 매일 16:30–23:30 · 주문 마감 23:00", "เปิดทุกวันช่วงฤดูสกี 16:30–23:30 น. รับออเดอร์สุดท้าย 23:00 น."],
    "Wagyu": ["黑毛和牛", "黑毛和牛", "와규", "วากิว"],
    "Wagyu platter": ["四拼", "四種拼盤", "와규 모둠", "ชุดวากิว"],
    "Four cuts of Japanese Black Wagyu on one platter, illustrative image": ["黑毛和牛四拼示意图", "黑毛和牛四種拼盤示意圖", "구로게 와규 4종 모둠 연출 이미지", "ภาพประกอบชุดเนื้อคุโรเกะวากิว 4 แบบ"],
    "Wagyu BBQ": ["在苗场，品尝", "在苗場，品嚐", "나에바에서 즐기는", "ปิ้งย่างวากิว"],
    "in Naeba": ["黑毛和牛烤肉", "黑毛和牛燒肉", "와규 야키니쿠", "ที่นาเอบะ"],
    "Near Naeba Ski Resort · J-TRIP Main Building, 2F": ["苗场滑雪场附近，J-TRIP 主楼 2 层", "苗場滑雪場附近，J-TRIP 主樓 2 樓", "나에바 스키장 근처 · J-TRIP 본관 2층", "ใกล้นาเอบะสกีรีสอร์ต · อาคารหลัก J-TRIP ชั้น 2"],
    "Japanese Black Wagyu platter": ["黑毛和牛四拼", "黑毛和牛四種拼盤", "구로게 와규 4종 모둠", "ชุดเนื้อคุโรเกะวากิว 4 แบบ"],
    "Platter B · Four cuts to share": ["拼盘 B · 每份含四种和牛", "拼盤 B · 每份含四種和牛", "모둠 B · 한 접시에 네 가지 맛", "ชุดรวม B · วากิว 4 แบบในจานเดียว"],
    "Full menu": ["全部菜单", "完整菜單", "전체 메뉴", "ดูเมนูทั้งหมด"],
    "Directions": ["查看路线", "查看路線", "길찾기", "เส้นทาง"],
    "Wagyu by the plate": ["单点和牛", "和牛單點", "한 접시씩 즐기는 와규", "วากิวแบบแยกจาน"],
    "Pick a favorite cut or share all four on Platter B.": ["喜欢油花还是瘦肉？选一份，或来一盘四拼。", "喜歡油花還是瘦肉？可單點，也可選四種拼盤。", "취향에 따라 한 접시씩 골라 보세요. 네 가지를 모두 맛보려면 모둠 B를 추천합니다.", "เลือกเนื้อที่ชอบทีละจาน หรือสั่งชุดรวม B เพื่อลองครบทั้ง 4 แบบ"],
    "Wagyu Brisket on a plate, illustrative image": ["和牛胸肉示意图","和牛胸肉示意圖","와규 갈비 연출 이미지","คารุบิวากิว (ภาพประกอบ)"],
    "Wagyu Brisket": ["和牛胸肉","和牛胸肉","와규 갈비","คารุบิวากิว"],
    "Pair the rich, marbled beef with a bowl of hot rice.": ["烤到表面焦香，配一碗热米饭。", "烤至表面焦香，配一碗熱飯。", "노릇하게 구운 와규 갈비에 따뜻한 밥을 곁들여 보세요.", "ย่างคารุบิวากิวให้หอม กินคู่กับข้าวสวยร้อน ๆ"],
    "A5 Premium Wagyu Short Rib over the grill, illustrative image": ["A5 特选和牛五花示意图","A5 特選和牛五花示意圖","A5 와규 특상 갈비 연출 이미지","คารุบิวากิวเกรดพิเศษ A5 (ภาพประกอบ)"],
    "A5 Premium Wagyu Short Rib": ["A5 特选和牛五花","A5 特選和牛五花","A5 와규 특상 갈비","คารุบิวากิวเกรดพิเศษ A5"],
    "Fine marbling gives this cut a rich, buttery finish.": ["细腻的雪花纹，入口能尝到油脂的甘甜。", "細緻的油花，入口能嚐到脂香與甘甜。", "섬세한 마블링과 고소한 풍미를 즐겨 보세요.", "ไขมันแทรกละเอียด ให้รสหวานมันและกลิ่นหอม"],
    "Premium lean wagyu on a plate, illustrative image": ["上等和牛瘦肉示意图", "上等和牛赤身示意圖", "와규 상급 살코기 연출 이미지", "เนื้อแดงวากิวพรีเมียม (ภาพประกอบ)"],
    "Premium lean wagyu": ["上等和牛瘦肉", "上等和牛赤身", "와규 상급 살코기", "เนื้อแดงวากิวพรีเมียม"],
    "A leaner choice with a deep beef flavor.": ["油脂较少，牛肉风味浓郁。", "油脂較少，牛肉風味濃郁。", "기름기가 적고 소고기의 진한 맛이 살아 있어요.", "ไขมันน้อยกว่า เหมาะกับคนที่ชอบรสเนื้อเข้มข้น"],
    "Four cuts to share": ["一盘尝遍四种和牛", "一盤品嚐四種和牛", "와규 4종 맛보기", "ชิมวากิว 4 แบบ"],
    "From marbled wagyu brisket to rib fingers with wasabi, grill each piece at your table and compare the flavors.": ["从经典和牛胸肉到山葵牛肋条，在桌上逐片烤制，品尝不同部位的口感。","從經典和牛胸肉到山葵牛肋條，在桌邊一片片烤，品嚐不同部位的口感。","기본 와규 갈비부터 와사비 와규 갈빗살까지, 테이블에서 한 점씩 구우며 부위마다 다른 맛을 비교해 보세요.","ตั้งแต่คารุบิไปจนถึงเนื้อร่องซี่โครงกับวาซาบิ ลองย่างทีละชิ้นที่โต๊ะแล้วเทียบรสชาติและสัมผัสของแต่ละส่วน"],
    "Platter B · Price per plate": ["拼盘 B · 每盘价格", "拼盤 B · 每盤價格", "모둠 B · 한 접시 가격", "ชุดรวม B · ราคาต่อจาน"],
    "Wagyu brisket · Wasabi rib fingers · Premium short rib · Premium lean Wagyu": ["和牛胸肉、山葵牛肋条、特选和牛五花、上等和牛瘦肉","和牛胸肉、山葵牛肋條、特選和牛五花、上等和牛赤身","와규 갈비 · 와사비 와규 갈빗살 · 와규 특상 갈비 · 와규 상급 살코기","คารุบิวากิว · เนื้อร่องซี่โครงวากิวกับวาซาบิ · คารุบิวากิวเกรดพิเศษ · เนื้อแดงวากิวพรีเมียม"],
    "Can I have a late dinner in Naeba?": ["在苗场晚上还可以吃烤肉吗？", "在苗場晚上還可以吃燒肉嗎？", "나에바에서 늦게 저녁을 먹을 수 있나요?", "มื้อค่ำที่นาเอบะสั่งได้ถึงกี่โมง"],
    "We serve dinner daily during ski season from 4:30 pm to 11:30 pm. Last orders are at 11 pm. Call us to check availability.": ["滑雪季每天 16:30 至 23:30 营业，最后点餐时间为 23:00。请致电确认空位。", "滑雪季每天 16:30 至 23:30 營業，最後點餐時間為 23:00。請來電確認座位。", "스키 시즌에는 매일 16:30부터 23:30까지 영업하며 주문 마감은 23:00입니다. 빈자리는 전화로 확인해 주세요.", "เปิดทุกวันช่วงฤดูสกี 16:30–23:30 น. รับออเดอร์สุดท้าย 23:00 น. กรุณาโทรสอบถามที่นั่งว่าง"],
    "Can I dine solo?": ["一个人也可以来吃烤肉吗？", "一個人也可以來吃燒肉嗎？", "혼자서도 식사할 수 있나요?", "มาคนเดียวได้ไหม"],
    "Yes. Our counter has grills for solo diners. We also have tables and a private room for six.": ["可以，吧台座位也有烤炉。多人用餐还可选择餐桌或六人包间。", "可以，吧檯座位也有烤爐。多人用餐還可選擇一般桌席或六人包廂。", "네. 카운터에도 불판이 있습니다. 일행과 함께라면 테이블석과 6인용 개별실도 있습니다.", "ได้ มีเตาย่างที่เคาน์เตอร์สำหรับลูกค้าที่มาคนเดียว และมีโต๊ะกับห้องส่วนตัวสำหรับ 6 คน"],
    "Share your experience on Google": ["欢迎在 Google 分享您的用餐感受", "歡迎在 Google 分享您的用餐感受", "Google에 방문 후기를 남겨 주세요", "แชร์ประสบการณ์ที่ร้านบน Google"],
    "Call": ["致电预约", "電話訂位", "전화 예약", "โทรจอง"]
  };
  const languages = ['ja', 'en', 'zh-Hans', 'zh-Hant', 'ko', 'th'];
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
          const currentId = ['F019','F020'].includes(id) ? 'F018' : id;
          if (byId.has(currentId) && Number.isFinite(Number(count)) && Number(count) > 0) meal[currentId] = clamp((meal[currentId] || 0) + Number(count), 1, 99);
        }
      }
    }
  } catch (_) { /* Browsing and estimation also work when storage is unavailable. */ }

  const localeIndex = languages.indexOf(lang) - 2;
  const t = (ja, en, hans, hant, ko, th) => {
    if (lang === 'ja') return ja;
    if (lang === 'en') return en;
    return [hans, hant, ko, th][localeIndex] ?? translations[en]?.[localeIndex] ?? en;
  };
  const nameField = { ja:'name', en:'en', 'zh-Hans':'zhHans', 'zh-Hant':'zhHant', ko:'ko', th:'th' }[lang];
  const nameOf = item => item[nameField] || item.name;
  const portionOf = item => item.id === 'F022'
    ? t(item.detail, 'Wagyu brisket, wasabi rib meat, premium short rib & premium lean wagyu', '和牛胸肉、山葵牛肋条、特选和牛五花、上等和牛瘦肉', '和牛胸肉、山葵牛肋條、特選和牛五花、上等和牛赤身')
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
        const haystack = normalize([item.name, item.en, item.zhHans, item.zhHant, item.ko, item.th, item.detail, portionOf(item), item.tag, tagOf(item), categoryOf(item.category), item.price].join(' '));
        return words.every(word => haystack.includes(word));
      });
    }
    if (activeCategory === 'all') return items;
    if (activeCategory === 'recommended') return items.filter(item => item.tag || ['F012','F013','F014','F015','F008','F009','F021','F022','F027','F055','F068'].includes(item.id));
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
      ? t(`全メニューから ${visible.length} 品`, `${visible.length} results across all categories`, `全部菜单中找到 ${visible.length} 项`, `全部菜單中找到 ${visible.length} 項`, `전체 메뉴 검색 결과 ${visible.length}개`, `พบ ${visible.length} รายการ`)
      : t(`${categoryOf(activeCategory)} · ${visible.length} 品`, `${categoryOf(activeCategory)} · ${visible.length} items`, `${categoryOf(activeCategory)} · ${visible.length} 项`, `${categoryOf(activeCategory)} · ${visible.length} 項`, `${categoryOf(activeCategory)} · ${visible.length}개`, `${categoryOf(activeCategory)} · ${visible.length} รายการ`);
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
    toast(t(`${byId.get(id).name}をリストに追加しました`, `${byId.get(id).en} added to your list`, `已将${nameOf(byId.get(id))}加入想吃清单`, `已將${nameOf(byId.get(id))}加入想吃清單`, `찜 목록에 추가했습니다 · ${nameOf(byId.get(id))}`, `เพิ่ม${nameOf(byId.get(id))}ในรายการแล้ว`));
  }

  function total() {
    return Object.entries(meal).reduce((sum, [id, quantity]) => sum + withTax(byId.get(id)?.price || 0) * quantity, 0);
  }

  function renderList() {
    const entries = Object.entries(meal).filter(([id, quantity]) => byId.has(id) && quantity > 0);
    const count = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
    document.querySelectorAll('.list-count').forEach(badge => { badge.textContent = count; badge.setAttribute('aria-label', t(`${count}点`, `${count} items`, `${count} 项`, `${count} 項`, `${count}개`, `${count} รายการ`)); });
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
      $('lang-label').textContent = { ja: 'JP', en: 'EN', 'zh-Hans': '简', 'zh-Hant': '繁', ko: 'KO', th: 'TH' }[lang];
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
    lines.push('', t(`合計目安（税込）：${yen(total())}`, `Estimated total (incl. tax): ${yen(total())}`, `预计合计（含税）：${yen(total())}`, `預估合計（含稅）：${yen(total())}`, `예상 합계 (세금 포함) ${yen(total())}`, `ยอดรวมโดยประมาณ (รวมภาษี) ${yen(total())}`));
    lines.push(t(`${people}人で1人あたり約${yen(Math.ceil(total() / people))}`, `For ${people}: approx. ${yen(Math.ceil(total() / people))} per person`, `${people}人分享，每人约${yen(Math.ceil(total() / people))}`, `${people}人分享，每人約${yen(Math.ceil(total() / people))}`, `${people}명 기준 1인당 약 ${yen(Math.ceil(total() / people))}`, `สำหรับ ${people} คน เฉลี่ยคนละ ${yen(Math.ceil(total() / people))}`));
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
  // The Instagram bio links to the Japanese home page. Make each menu a single tap
  // away without changing the visitor's language, deep links or regular site visits.
  const languagePaths = { ja: './', en: 'en.html', 'zh-Hans': 'zh-hans.html', 'zh-Hant': 'zh-hant.html', ko: 'ko.html', th: 'th.html' };
  function languageUrl(next, hash) {
    const here = new URL(window.location.href);
    const destination = new URL(languagePaths[next], here);
    destination.hash = hash;
    for (const key of ['utm_source','utm_medium','utm_campaign','utm_content']) {
      if (here.searchParams.has(key)) destination.searchParams.set(key, here.searchParams.get(key));
    }
    return destination;
  }

  function offerInstagramMenus() {
    const here = new URL(window.location.href);
    if (here.hash || !$('main') || !$('menu')) return;
    const source = here.searchParams.get('utm_source') || '';
    let fromInstagram = /^(instagram|ig)$/i.test(source) || /\bInstagram\b/i.test(navigator.userAgent);
    if (!fromInstagram && document.referrer) {
      try { fromInstagram = /(^|\.)instagram\.com$/i.test(new URL(document.referrer).hostname); } catch (_) {}
    }
    if (!fromInstagram) return;
    const nav = document.createElement('nav');
    nav.className = 'ig-menus';
    nav.setAttribute('aria-label', t('言語別メニュー', 'Menus by language', '选择菜单语言', '選擇菜單語言', '언어별 메뉴', 'เลือกภาษาเมนู'));
    const style = document.createElement('style');
    style.textContent = `
      .ig-menus{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:1px;
        background:#e5ded4;border-block:1px solid #e5ded4;max-width:1100px;margin:auto}
      .ig-menus a{display:grid;place-items:center;color:#871f19;background:#fffaf2;
        font:600 14px/1.45 var(--sans);letter-spacing:0;padding:6px 2px;min-height:44px;text-align:center}
      .ig-menus a:hover,.ig-menus a:focus-visible{background:#8e201d;color:white;outline-offset:-3px}
      @media(max-width:760px){.ig-menus{grid-template-columns:repeat(3,minmax(0,1fr))}}
      @media(max-width:360px){.ig-menus a{font-size:12px}}
    `;
    document.head.appendChild(style);
    const labels = { en:'English menu', ko:'한국어 메뉴', th:'เมนูภาษาไทย', 'zh-Hans':'简体中文菜单', 'zh-Hant':'繁體中文菜單', ja:'日本語メニュー' };
    for (const [code, label] of Object.entries(labels)) {
      const link = document.createElement('a');
      link.lang = link.hreflang = code;
      link.textContent = label;
      if (code === lang) link.href = '#menu';
      else {
        const target = languageUrl(code, '#menu');
        if (!source) {
          target.searchParams.set('utm_source','instagram');
          if (!target.searchParams.has('utm_medium')) target.searchParams.set('utm_medium','social');
        }
        link.href = target.href;
      }
      nav.appendChild(link);
    }
    $('main').prepend(nav);
  }
  offerInstagramMenus();
  $('lang-toggle')?.addEventListener('change', event => {
    if (!languages.includes(event.target.value)) return;
    const next = event.target.value;
    if (next === lang) return;
    // Store the selection, but a direct localized URL must always control rendering.
    try { localStorage.setItem(languageKey, next); } catch (_) {}
    window.location.assign(languageUrl(next, window.location.hash).href);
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

  // The static page links work without JavaScript. Load just the selected sheet on demand.
  const photoMenu = $('photo-menu');
  if (photoMenu) {
    const directory = photoMenu.querySelector('.photo-pages');
    const pages = directory.querySelectorAll('a');
    const reader = photoMenu.querySelector('.photo-reader');
    const [prev, next] = reader.querySelectorAll('.photo-controls button');
    const zoom = reader.querySelector('.photo-zoom');
    const image = new Image(1120, 1584);
    image.loading = 'lazy';
    image.decoding = 'async';
    zoom.prepend(image);
    let current = 0;
    function showPage(index) {
      if (!photoMenu.open || !pages[index]) return;
      current = index;
      const counter = (index + 1) + ' / ' + pages.length;
      reader.querySelector('.photo-counter').textContent = counter;
      reader.querySelector('output').textContent = pages[index].textContent;
      prev.disabled = index === 0;
      next.disabled = index === pages.length - 1;
      image.alt = pages[index].textContent;
      zoom.href = pages[index].href;
      if (image.src !== zoom.href) image.src = zoom.href;
      reader.hidden = false;
      directory.hidden = true;
    }
    prev.addEventListener('click', () => showPage(current - 1));
    next.addEventListener('click', () => showPage(current + 1));
    photoMenu.addEventListener('toggle', () => showPage(current));
    reader.querySelector('.photo-close').addEventListener('click', () => {
      photoMenu.open = false;
      photoMenu.querySelector('summary').focus();
    });
    showPage(current);
  }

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

