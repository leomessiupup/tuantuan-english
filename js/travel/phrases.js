/* 团团英语岛 · 出国旅游 — 当地话短语表 (泰语 / 越南语)
 *
 * 每行:  key | 当地文字 | 罗马音 | 中文谐音 | 中文 | English
 *   {k} {q}  泰语句尾的礼貌词, 由“说话的人”决定: 女 ค่ะ/คะ, 男 ครับ
 * 两个国家用同一套 key, 剧情 (scenes.js) 里写 '@hello' 就会自动换成当地话。
 * 改了文字之后运行 node tools/build.mjs 重新生成语音。
 */
(function (root) {
  var TT = root.TT = root.TT || {};
  var T = TT.travel = TT.travel || {};

  T.trips = {
    th: {
      id: 'th', zh: '泰国', en: 'Thailand', lang: 'th', langZh: '泰语', flag: '🇹🇭', c1: '#7b3ff2', c2: '#ff8fab', money: '泰铢', unit: '฿',
      hello: 'สวัสดี',
      cities: [
        { id: 'bkk', en: 'Bangkok', zh: '曼谷', i: '🛕', d: '大皇宫、夜市、水上市场' },
        { id: 'cnx', en: 'Chiang Mai', zh: '清迈', i: '🐘', d: '古城、寺庙、大象' },
        { id: 'hkt', en: 'Phuket', zh: '普吉岛', i: '🏝️', d: '沙滩、海岛、日落' }
      ],
      dishes: ['dish1', 'dish2', 'dish3'],
      tips: [
        ['🛂', '签证', '中国普通护照可以免签，每次最多住 30 天。到达前 3 天内，要在泰国移民局官网 tdac.immigration.go.th 填好电子入境卡（TDAC）。官网是免费的，要收钱的都是假网站。'],
        ['🙏', '打招呼', '双手合十说“萨瓦迪卡”。女生句尾说“卡（ka）”，男生句尾说“卡普（krap）”。'],
        ['🛕', '进寺庙', '穿长裤、盖住肩膀，进殿要脱鞋。不要摸别人的头，也不要用脚指着佛像。'],
        ['🚭', '千万别带', '电子烟在泰国是违法的，带了会被没收、罚款，甚至更严重。'],
        ['💵', '小费', '给酒店服务员、按摩师傅一点小费是习惯，一般 20 到 50 泰铢。用纸币，别给硬币。'],
        ['🧊', '肠胃', '第一天少吃生食和冰。水喝瓶装的。'],
        ['🆘', '紧急电话', '旅游警察 1155（会说英语）· 报警 191 · 急救 1669 · 中国领事保护热线 +86-10-12308（这个号码不会主动打给你，接到自称 12308 的来电要当心诈骗）']
      ]
    },
    vi: {
      id: 'vi', zh: '越南', en: 'Vietnam', lang: 'vi', langZh: '越南语', flag: '🇻🇳', c1: '#e0433a', c2: '#ffb703', money: '越南盾', unit: '₫',
      hello: 'Xin chào',
      cities: [
        { id: 'han', en: 'Hanoi', zh: '河内', i: '🏮', d: '还剑湖、老街、米粉' },
        { id: 'dad', en: 'Da Nang', zh: '岘港', i: '🏖️', d: '美溪沙滩、会安灯笼' },
        { id: 'sgn', en: 'Ho Chi Minh City', zh: '胡志明市', i: '🛵', d: '摩托车大军、咖啡馆' }
      ],
      dishes: ['dish1', 'dish2', 'dish3'],
      tips: [
        ['🛂', '签证', '中国护照去越南要先办签证，可以在越南移民局官网申请电子签。有的机场还要提前在网上填入境申报。'],
        ['💵', '数清楚零', '越南盾的零特别多。2 万和 50 万的纸币都是蓝色，付钱前一定看清楚有几个零！'],
        ['🛵', '过马路', '摩托车很多。看好车，慢慢地、一直往前走，不要突然跑，也不要突然停。'],
        ['🚕', '打车', '用打车软件（Grab、Xanh SM）最省心，价格提前就知道。'],
        ['🔤', '和中文很像', '越南语有很多词来自中文：cảm ơn = 感恩，hộ chiếu = 护照，công an = 公安，chú ý = 注意。'],
        ['🚭', '千万别带', '越南从 2025 年起全面禁止电子烟，游客抽也要罚款。'],
        ['🆘', '紧急电话', '报警 113 · 消防 114 · 急救 115 · 中国领事保护热线 +86-10-12308（这个号码不会主动打给你，接到自称 12308 的来电要当心诈骗）']
      ]
    }
  };
  T.tripList = ['th', 'vi'];

  /* 口语本的分类: 里面列的是 key */
  T.cats = [
    { id: 'hi', zh: '打招呼', i: '👋', keys: ['hello', 'thanks', 'welcome', 'sorry', 'yes', 'no', 'nowant', 'idk', 'chinese', 'wherefrom', 'fromchina', 'goodnight', 'welcometo', 'seeyou', 'safetrip'] },
    { id: 'go', zh: '坐车问路', i: '🚕', keys: ['whereto', 'hotel', 'meter', 'straight', 'left', 'right', 'straightright', 'stop', 'arrived', 'toilet'] },
    { id: 'eat', zh: '吃饭', i: '🍜', keys: ['order', 'dish1', 'dish2', 'dish3', 'canspicy', 'notspicy', 'littlespicy', 'water', 'noice', 'tastyq', 'tasty', 'bill'] },
    { id: 'buy', zh: '买东西', i: '🛍️', keys: ['howmuch', 'expensive', 'discount', 'take', 'nowant', 'waitamin'] },
    { id: 'num', zh: '数字', i: '🔢', keys: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10', 'n100', 'n1000'] },
    { id: 'see', zh: '景点', i: '🛕', keys: ['photo', 'can', 'cannot', 'shoes', 'passport'] },
    { id: 'help', zh: '求助', i: '🆘', keys: ['help', 'lostpass', 'police', 'sick', 'stomach'] },
    { id: 'sign', zh: '认牌子', i: '🪧', keys: ['s_exit', 's_in', 's_wc', 's_men', 's_women', 's_noentry', 's_police', 's_drug', 's_danger'] }
  ];

  var SRC = {
    th: [
      'hello|สวัสดี{k}|sà-wàt-dii {k}|萨瓦迪{k}|你好|Hello.',
      'thanks|ขอบคุณ{k}|khòp-khun {k}|阔坤{k}|谢谢|Thank you.',
      'welcome|ไม่เป็นไร{k}|mâi-pen-rai {k}|买本莱{k}|不客气；没关系|No problem.',
      'sorry|ขอโทษ{k}|khǒo-thôot {k}|阔托{k}|对不起；打扰一下|Excuse me.',
      'yes|ใช่{k}|châi {k}|柴{k}|是的|Yes.',
      'no|ไม่ใช่{k}|mâi-châi {k}|买柴{k}|不是|No.',
      'nowant|ไม่เอา{k}|mâi-ao {k}|买凹{k}|不要了|No, thank you.',
      'idk|ไม่เข้าใจ{k}|mâi khâo-jai {k}|买 考宅{k}|我听不懂|I don\'t understand.',
      'chinese|พูดภาษาจีนได้ไหม{q}|phûut phaa-sǎa jiin dâai-mǎi {q}|铺 帕萨今 带买{q}|会说中文吗？|Can you speak Chinese?',
      'wherefrom|มาจากไหน{q}|maa jàak nǎi {q}|妈 扎 奈{q}|你从哪里来？|Where are you from?',
      'fromchina|มาจากจีน{k}|maa jàak jiin {k}|妈 扎 今{k}|我从中国来|I\'m from China.',
      'goodnight|ราตรีสวัสดิ์{k}|raa-trii sà-wàt {k}|拉迪 萨瓦{k}|晚安|Good night.',
      'welcometo|ยินดีต้อนรับ{k}|yin-dii tôon-ráp {k}|因迪 顿拉普{k}|欢迎|Welcome!',
      'seeyou|แล้วเจอกันใหม่{k}|láeo joe-kan mài {k}|聊 遮甘 麦{k}|下次见|See you again.',
      'safetrip|เดินทางปลอดภัยนะ{q}|doen-thaang plòot-phai ná {q}|登汤 波拍 那{q}|一路平安|Have a safe trip!',

      'whereto|ไปไหน{q}|pai nǎi {q}|拜 奈{q}|去哪里？|Where are you going?',
      'hotel|ไปโรงแรมนี้{k}|pai roong-raem níi {k}|拜 隆兰 尼{k}|去这家酒店|To this hotel, please.',
      'meter|เปิดมิเตอร์ด้วย{k}|pòet mí-tôe dûai {k}|播 咪德 堆{k}|请打表|Please use the meter.',
      'straight|ตรงไป|trong pai|东 拜|直走|Go straight.',
      'left|เลี้ยวซ้าย|líao sáai|料 赛|左转|Turn left.',
      'right|เลี้ยวขวา|líao khwǎa|料 夸|右转|Turn right.',
      'straightright|ตรงไป แล้วเลี้ยวขวา{k}|trong pai, láeo líao khwǎa {k}|东拜，聊 料夸{k}|直走，然后右转|Go straight, then turn right.',
      'stop|จอดตรงนี้{k}|jòot trong-níi {k}|桌 东尼{k}|停在这里|Stop here, please.',
      'arrived|ถึงแล้ว{k}|thǔeng láeo {k}|腾 聊{k}|到了|We\'re here.',
      'toilet|ห้องน้ำอยู่ที่ไหน{q}|hông-náam yùu thîi-nǎi {q}|哄南 有 替奈{q}|洗手间在哪里？|Where is the restroom?',

      'order|รับอะไรดี{q}|ráp à-rai dii {q}|拉普 阿莱 迪{q}|想要点什么？|What would you like?',
      'dish1|ขอผัดไทย{k}|khǒo phàt-thai {k}|阔 帕泰{k}|我要泰式炒河粉|Pad thai, please.|🍝',
      'dish2|ขอต้มยำกุ้ง{k}|khǒo tôm-yam-kûng {k}|阔 冬阴功{k}|我要冬阴功虾汤|Tom yum soup, please.|🍲',
      'dish3|ขอข้าวเหนียวมะม่วง{k}|khǒo khâao-nǐao má-mûang {k}|阔 考鸟 妈孟{k}|我要芒果糯米饭|Mango sticky rice, please.|🥭',
      'canspicy|กินเผ็ดได้ไหม{q}|kin phèt dâai-mǎi {q}|金 佩 带买{q}|能吃辣吗？|Can you eat spicy food?',
      'notspicy|ไม่เผ็ด{k}|mâi phèt {k}|买 佩{k}|不要辣|Not spicy, please.',
      'littlespicy|เผ็ดนิดหน่อย{k}|phèt nít-nòi {k}|佩 尼诺伊{k}|一点点辣|A little spicy, please.',
      'water|ขอน้ำเปล่า{k}|khǒo náam-plào {k}|阔 南 报{k}|请给我一瓶水|Some water, please.',
      'noice|ไม่ใส่น้ำแข็ง{k}|mâi sài náam-khǎeng {k}|买 赛 南肯{k}|不加冰|No ice, please.',
      'tastyq|อร่อยไหม{q}|à-ròi mǎi {q}|阿罗伊 买{q}|好吃吗？|Is it good?',
      'tasty|อร่อยมาก{k}|à-ròi mâak {k}|阿罗伊 马{k}|太好吃了！|It\'s delicious!',
      'bill|เช็คบิลด้วย{k}|chék-bin dûai {k}|切宾 堆{k}|买单|Check, please.',

      'howmuch|เท่าไหร่{q}|thâo-rài {q}|套莱{q}|多少钱？|How much is it?',
      'expensive|แพงไป{k}|phaeng pai {k}|篇 拜{k}|太贵了|It\'s too expensive.',
      'discount|ลดได้ไหม{q}|lót dâai-mǎi {q}|落 带买{q}|能便宜点吗？|Can you make it cheaper?',
      'take|เอาอันนี้{k}|ao an-níi {k}|凹 安尼{k}|我要这个|I\'ll take this one.',
      'waitamin|เดี๋ยวก่อน{k}|dǐao kòon {k}|丢 棍{k}|等一下|Wait a moment.',

      'photo|ถ่ายรูปได้ไหม{q}|thàai-rûup dâai-mǎi {q}|泰鲁普 带买{q}|可以拍照吗？|Can I take a photo?',
      'can|ได้{k}|dâai {k}|带{k}|可以|Yes, you can.',
      'cannot|ไม่ได้{k}|mâi-dâai {k}|买带{k}|不可以|No, you can\'t.',
      'shoes|ถอดรองเท้าด้วย{k}|thòot roong-tháao dûai {k}|托 隆陶 堆{k}|请脱鞋|Please take off your shoes.',
      'passport|ขอดูพาสปอร์ตหน่อย{k}|khǒo duu pháat-sa-pòot nòi {k}|阔 嘟 帕斯波 诺伊{k}|请出示护照|Passport, please.',

      'help|ช่วยด้วย!|chûai dûai!|吹 堆！|救命！帮帮我！|Help!',
      'lostpass|พาสปอร์ตหาย{k}|pháat-sa-pòot hǎai {k}|帕斯波 海{k}|我的护照丢了|I lost my passport.',
      'police|เรียกตำรวจให้หน่อย{k}|rîak tam-rùat hâi nòi {k}|列 当鲁阿 嗨 诺伊{k}|请帮我叫警察|Please call the police.',
      'sick|ไม่สบาย{k}|mâi sà-baai {k}|买 萨拜{k}|我不舒服|I don\'t feel well.',
      'stomach|ปวดท้อง{k}|pùat thóong {k}|不阿 通{k}|我肚子疼|I have a stomachache.',

      'n1|หนึ่ง|nùeng|能|1|One.', 'n2|สอง|sǒong|松|2|Two.', 'n3|สาม|sǎam|三|3|Three.', 'n4|สี่|sìi|细|4|Four.', 'n5|ห้า|hâa|哈|5|Five.',
      'n6|หก|hòk|霍|6|Six.', 'n7|เจ็ด|jèt|杰|7|Seven.', 'n8|แปด|pàet|别|8|Eight.', 'n9|เก้า|kâo|告|9|Nine.', 'n10|สิบ|sìp|细普|10|Ten.',
      'n100|หนึ่งร้อย|nùeng rói|能 罗伊|100|One hundred.', 'n1000|หนึ่งพัน|nùeng phan|能 潘|1000|One thousand.',

      'p_sim|สามร้อยบาท{k}|sǎam rói bàat {k}|三 罗伊 巴{k}|300 泰铢|Three hundred baht.|300',
      'p_taxi|สองร้อยบาท{k}|sǒong rói bàat {k}|松 罗伊 巴{k}|200 泰铢|Two hundred baht.|200',
      'p_food|หนึ่งร้อยยี่สิบบาท{k}|nùeng rói yîi-sìp bàat {k}|能 罗伊 义细 巴{k}|120 泰铢|One hundred and twenty baht.|120',
      'p_ask|ห้าร้อยบาท{k}|hâa rói bàat {k}|哈 罗伊 巴{k}|500 泰铢|Five hundred baht.|500',
      'p_mid|สามร้อยห้าสิบบาท{k}|sǎam rói hâa-sìp bàat {k}|三 罗伊 哈细 巴{k}|350 泰铢|Three hundred and fifty baht.|350',
      'p_low|สามร้อยบาท{k}|sǎam rói bàat {k}|三 罗伊 巴{k}|300 泰铢|Three hundred baht.|300',

      's_exit|ทางออก|thaang-òok|汤 奥|出口|Exit', 's_in|ทางเข้า|thaang-khâo|汤 考|入口|Entrance', 's_wc|ห้องน้ำ|hông-náam|哄 南|洗手间|Toilet',
      's_men|ชาย|chaai|猜|男|Men', 's_women|หญิง|yǐng|迎|女|Women', 's_noentry|ห้ามเข้า|hâam khâo|汉 考|禁止进入|No entry',
      's_police|ตำรวจ|tam-rùat|当 鲁阿|警察|Police', 's_drug|ร้านขายยา|ráan khǎai yaa|兰 楷 呀|药店|Pharmacy', 's_danger|อันตราย|an-tà-raai|安 达 来|危险|Danger'
    ],
    vi: [
      'hello|Xin chào||新 早|你好|Hello.',
      'thanks|Cảm ơn||感 恩|谢谢|Thank you.',
      'welcome|Không có gì||空 果 滋|不客气|You\'re welcome.',
      'sorry|Xin lỗi||新 洛伊|对不起；打扰一下|Excuse me.',
      'yes|Đúng rồi||懂 罪|对，是的|Yes.',
      'no|Không phải||空 f矮|不是|No.',
      'nowant|Không, cảm ơn||空，感 恩|不要了，谢谢|No, thank you.',
      'idk|Tôi không hiểu||多伊 空 休|我听不懂|I don\'t understand.',
      'chinese|Bạn nói tiếng Trung được không?||版 挪伊 丁 中 得 空|会说中文吗？|Can you speak Chinese?',
      'wherefrom|Bạn là người nước nào?||版 拉 诶 诺 闹|你是哪国人？|Where are you from?',
      'fromchina|Tôi là người Trung Quốc||多伊 拉 诶 中 国|我是中国人|I\'m from China.',
      'goodnight|Chúc ngủ ngon||祝 努 弄|晚安|Good night.',
      'welcometo|Chào mừng đến Việt Nam||早 蒙 点 越 南|欢迎来越南|Welcome!',
      'seeyou|Hẹn gặp lại||恨 嘎 来|下次见|See you again.',
      'safetrip|Thượng lộ bình an||腾 洛 冰 安|一路平安（上路平安）|Have a safe trip!',

      'whereto|Đi đâu ạ?||低 兜 啊|去哪里？|Where are you going?',
      'hotel|Cho tôi đến khách sạn này||桌 多伊 点 卡 散 奈|请送我去这家酒店|To this hotel, please.',
      'meter|Bật đồng hồ giúp tôi nhé||伯 洞 吼 组 多伊 涅|请打表|Please use the meter.',
      'straight|Đi thẳng||低 躺|直走|Go straight.',
      'left|Rẽ trái||泽 宅|左转|Turn left.',
      'right|Rẽ phải||泽 f矮|右转|Turn right.',
      'straightright|Đi thẳng rồi rẽ phải||低 躺 罪 泽 f矮|直走，然后右转|Go straight, then turn right.',
      'stop|Dừng ở đây||增 呃 dei|停在这里|Stop here, please.',
      'arrived|Đến nơi rồi||点 内 罪|到了|We\'re here.',
      'toilet|Nhà vệ sinh ở đâu?||尼亚 为 心 呃 兜|洗手间在哪里？|Where is the restroom?',

      'order|Ăn gì ạ?||安 滋 啊|想吃点什么？|What would you like?',
      'dish1|Cho tôi một bát phở bò||桌 多伊 莫 巴 佛 播|我要一碗牛肉粉|One beef pho, please.|🍜',
      'dish2|Cho tôi một cái bánh mì||桌 多伊 莫 盖 版 咪|我要一个越式法棍|One banh mi, please.|🥖',
      'dish3|Cho tôi một suất bún chả||桌 多伊 莫 岁 本 炸|我要一份烤肉米粉|One bun cha, please.|🥗',
      'canspicy|Ăn cay được không?||安 该 得 空|能吃辣吗？|Can you eat spicy food?',
      'notspicy|Không cay nhé||空 该 涅|不要辣|Not spicy, please.',
      'littlespicy|Ít cay thôi nhé||一 该 推 涅|一点点辣|A little spicy, please.',
      'water|Cho tôi một chai nước||桌 多伊 莫 斋 诺|请给我一瓶水|Some water, please.',
      'noice|Không đá nhé||空 达 涅|不加冰|No ice, please.',
      'tastyq|Có ngon không?||果 弄 空|好吃吗？|Is it good?',
      'tasty|Ngon quá!||弄 瓜|太好吃了！|It\'s delicious!',
      'bill|Tính tiền giúp tôi||丁 点 组 多伊|买单|Check, please.',

      'howmuch|Bao nhiêu tiền?||包 妞 点|多少钱？|How much is it?',
      'expensive|Đắt quá!||达 瓜|太贵了！|It\'s too expensive.',
      'discount|Bớt chút được không?||博 竹 得 空|能便宜点吗？|Can you make it cheaper?',
      'take|Tôi lấy cái này||多伊 雷 盖 奈|我要这个|I\'ll take this one.',
      'waitamin|Chờ một chút||着 莫 竹|等一下|Wait a moment.',

      'photo|Chụp ảnh được không?||竹 安 得 空|可以拍照吗？|Can I take a photo?',
      'can|Được ạ||得 啊|可以|Yes, you can.',
      'cannot|Không được||空 得|不可以|No, you can\'t.',
      'shoes|Vui lòng cởi giày||威 弄 给 在|请脱鞋|Please take off your shoes.',
      'passport|Cho tôi xem hộ chiếu||桌 多伊 先 候 纠|请出示护照|Passport, please.',

      'help|Cứu tôi với!||勾 多伊 为！|救命！帮帮我！|Help!',
      'lostpass|Tôi bị mất hộ chiếu||多伊 必 莫 候 纠|我的护照丢了|I lost my passport.',
      'police|Gọi công an giúp tôi||过伊 公 安 组 多伊|请帮我叫警察|Please call the police.',
      'sick|Tôi không khỏe||多伊 空 kue|我不舒服|I don\'t feel well.',
      'stomach|Tôi bị đau bụng||多伊 必 刀 绷|我肚子疼|I have a stomachache.',

      'n1|Một||莫|1|One.', 'n2|Hai||嗨|2|Two.', 'n3|Ba||巴|3|Three.', 'n4|Bốn||本|4|Four.', 'n5|Năm||南|5|Five.',
      'n6|Sáu||扫|6|Six.', 'n7|Bảy||摆|7|Seven.', 'n8|Tám||胆|8|Eight.', 'n9|Chín||紧|9|Nine.', 'n10|Mười||么伊|10|Ten.',
      'n100|Một trăm||莫 沾|100|One hundred.', 'n1000|Một nghìn||莫 银|1000|One thousand.',

      'p_sim|Hai trăm nghìn đồng||嗨 沾 银 洞|20 万越南盾|Two hundred thousand dong.|200000',
      'p_taxi|Một trăm nghìn đồng||莫 沾 银 洞|10 万越南盾|One hundred thousand dong.|100000',
      'p_food|Tám mươi nghìn đồng||胆 么伊 银 洞|8 万越南盾|Eighty thousand dong.|80000',
      'p_ask|Ba trăm nghìn đồng||巴 沾 银 洞|30 万越南盾|Three hundred thousand dong.|300000',
      'p_mid|Hai trăm năm mươi nghìn đồng||嗨 沾 南 么伊 银 洞|25 万越南盾|Two hundred and fifty thousand dong.|250000',
      'p_low|Hai trăm nghìn đồng||嗨 沾 银 洞|20 万越南盾|Two hundred thousand dong.|200000',

      's_exit|Lối ra||洛伊 扎|出口|Exit', 's_in|Lối vào||洛伊 瓦奥|入口|Entrance', 's_wc|Nhà vệ sinh||尼亚 为 心|洗手间|Toilet',
      's_men|Nam||南|男|Men', 's_women|Nữ||女|女|Women', 's_noentry|Cấm vào||跟 瓦奥|禁止进入|No entry',
      's_police|Công an||公 安|警察（公安）|Police', 's_drug|Nhà thuốc||尼亚 托|药店|Pharmacy', 's_danger|Nguy hiểm||危 险|危险|Danger'
    ]
  };

  /* 礼貌词: [当地文字, 罗马音, 谐音] */
  var END = {
    f: { k: ['ค่ะ', 'khâ', '卡'], q: ['คะ', 'khá', '卡'] },
    m: { k: ['ครับ', 'khráp', '卡普'], q: ['ครับ', 'khráp', '卡普'] }
  };
  function fill(s, i, g) {
    return s.replace(/\{([kq])\}/g, function (_, x) { return END[g][x][i]; });
  }

  T.table = {};
  T.tripList.forEach(function (lang) {
    var t = T.table[lang] = {};
    SRC[lang].forEach(function (row) {
      var f = row.split('|');
      t[f[0]] = { key: f[0], lang: lang, src: f[1], rom: f[2], say: f[3], zh: f[4], en: f[5], x: f[6] || '' };
    });
  });

  /* 一句当地话, 按说话人的性别 ('f' / 'm') 展开 */
  T.local = function (lang, key, g) {
    var p = T.table[lang][key];
    if (!p) return null;
    g = g === 'm' ? 'm' : 'f';
    return { key: key, lang: lang, text: fill(p.src, 0, g), rom: fill(p.rom, 1, g), say: fill(p.say, 2, g), zh: p.zh, en: p.en, x: p.x };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = TT;
})(typeof window !== 'undefined' ? window : globalThis);
