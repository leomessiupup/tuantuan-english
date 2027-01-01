/* 团团英语岛 · 出国旅游 — 剧情脚本
 *
 * 一句话的写法:
 *   'English sentence.|中文'        英语
 *   '@hello'                        当地话 (phrases.js 里的 key, 自动换成泰语 / 越南语)
 *   '…|…#讲解'                      选错时团团给的提示
 *   {city} {cityZh} {country} {countryZh}   换成这次旅行的目的地
 *
 * 一步 (step) 的种类 t:
 *   reply  对方说话 → 选一句回答 (没有 npc 就是自己先开口)     ok 对的, no 错的
 *   free   对方说话 → 随便选, 都对                            opts: '句子=变量值'
 *   mean   对方说话 → 他是什么意思?                           ok / no 是中文
 *   give   对方说话 → 从背包里拿东西给他                       ok / no 是物品 id
 *   tap    对方说话 → 在画面里点对地方                         to 是画面里的目标
 *   pick   对方说话 → 选对的卡片                               cards: 种类:值, 第一个是对的
 *   pay    对方报价 (当地话) → 选对的钱                         price: 价格短语的 key
 *   dir    听当地话开车: 直走 / 左转 / 右转
 *   nums   听当地话数字
 *   digits 听英语数字, 按密码
 *   city   选城市
 *   say    对方说完, 你回一句就行 (不算分)
 *   play   只放动画
 *  其它: who 谁在说 (默认 a), only 只在某个国家出现, when 变量满足才出现, fx 做对以后的画面变化, pre 开始时的画面变化, tip 小贴士
 */
(function (root) {
  var TT = root.TT = root.TT || {};
  var T = TT.travel = TT.travel || {};

  T.items = {
    passport: ['passport', '护照'], ticket: ['ticket', '机票'], pass: ['boarding pass', '登机牌'], phone: ['phone', '手机'], laptop: ['laptop', '电脑'],
    water: ['water', '水'], tshirt: ['T-shirt', 'T恤'], book: ['book', '书'], apple: ['apple', '苹果'], card: ['bank card', '银行卡'], cash: ['cash', '现金'],
    glasses: ['sunglasses', '墨镜'], umbrella: ['umbrella', '雨伞'], teddy: ['teddy bear', '玩具熊'], sandwich: ['sandwich', '三明治'],
    tdac: ['arrival card', '电子入境卡'], visa: ['visa', '签证'], hat: ['hat', '帽子'], map: ['map', '地图']
  };

  /* part: 1 出发前 (全程英语)  2 到了当地 (当地话 + 带口音的英语) */
  T.scenes = [
    {
      id: 'ticket', zh: '买机票', en: 'Buy a ticket', i: '🎫', art: 'ticket', part: 1, place: '机票柜台',
      goal: '买两张去{cityZh}的往返机票，这个星期五出发。',
      cast: { a: { name: '售票员 Lily', look: 'lily', v: 'en_f1' } },
      spots: { board: 'departures|出发航班', plane: 'plane|飞机', poster: 'holiday|假期', case: 'suitcase|行李箱', clock: 'clock|钟' },
      steps: [
        { t: 'city', npc: 'Hello! Where would you like to go?|你好！你想去哪里？', say: 'I\'d like to go to {city}, please.|我想去{cityZh}。' },
        { t: 'reply', npc: 'Great! One way or round trip?|好的！单程还是往返？', ok: 'Round trip, please.|往返票，谢谢。', no: ['One way, please.|单程票，谢谢。#单程就回不了家啦，要买往返票', 'I\'m nine years old.|我九岁了。#她问的是票，不是年龄'], tip: 'one way 单程，round trip 往返。' },
        { t: 'reply', npc: 'When would you like to fly?|你想什么时候飞？', ok: 'This Friday, please.|这个星期五，谢谢。', no: ['By taxi.|坐出租车。#When 问的是“什么时候”', 'In my backpack.|在我的背包里。#When 问的是“什么时候”'] },
        { t: 'reply', npc: 'How many tickets do you need?|你需要几张票？', ok: 'Two tickets, please.|两张，谢谢。', no: ['Two dogs, please.|两只小狗，谢谢。#这里不卖小狗哦', 'Ten o\'clock.|十点钟。#How many 问的是“几张”'] },
        { t: 'give', npc: 'May I see your passports, please?|请出示一下护照，好吗？', ok: ['passport'], no: ['phone', 'teddy', 'umbrella'] },
        { t: 'pick', npc: 'That\'s four hundred and fifty dollars.|一共四百五十美元。', ask: '一共多少钱？', cards: ['price:$450', 'price:$415', 'price:$45'], tip: 'fifty 是 50，fifteen 是 15，听重音：FIF-ty，fif-TEEN。' },
        { t: 'free', npc: 'Cash or card?|付现金还是刷卡？', set: 'pay', opts: ['Card, please.|刷卡，谢谢。=card', 'Cash, please.|付现金，谢谢。=cash'] },
        { t: 'say', npc: 'Here are your tickets. Have a nice trip!|这是你们的机票，祝你们旅途愉快！', pre: 'tickets', me: 'Thank you! Goodbye!|谢谢！再见！' }
      ]
    },
    {
      id: 'checkin', zh: '值机托运', en: 'Check in', i: '🧳', art: 'checkin', part: 1, place: '值机柜台',
      goal: '托运一个行李箱，选座位，拿到登机牌。',
      cast: { a: { name: '地勤 Ben', look: 'ben', v: 'en_m1' } },
      spots: { screen: 'check-in|值机', scale: 'scale|秤', belt: 'belt|传送带', trolley: 'trolley|手推车' },
      steps: [
        { t: 'give', npc: 'Good morning! Passport and ticket, please.|早上好！请出示护照和机票。', ok: ['passport', 'ticket'], no: ['sandwich', 'glasses'] },
        { t: 'reply', npc: 'How many bags would you like to check in?|你要托运几件行李？', ok: 'Just one suitcase.|就一个行李箱。', no: ['Two coffees, please.|两杯咖啡，谢谢。#check in bags 是“托运行李”', 'It\'s blue.|它是蓝色的。#How many 问的是“几件”'] },
        { t: 'tap', npc: 'Please put your suitcase on the belt.|请把行李箱放到传送带上。', to: 'case', also: 'belt', ask: '点一点行李箱，把它放上去', fx: 'onbelt' },
        { t: 'reply', npc: 'Is there a power bank in your suitcase?|行李箱里有充电宝吗？', ok: 'No, it\'s in my backpack.|没有，在我的背包里。', no: ['Yes, there are three.|有，有三个。#充电宝不能托运，要放在随身的包里！', 'No, I\'m not hungry.|不，我不饿。#power bank 是“充电宝”'], tip: '充电宝和备用电池不能托运，一定要随身带。' },
        { t: 'free', npc: 'Window seat or aisle seat?|要靠窗还是靠过道的座位？', set: 'seat', opts: ['A window seat, please.|靠窗的，谢谢。=window', 'An aisle seat, please.|靠过道的，谢谢。=aisle'], tip: 'aisle（过道）里的 s 不发音，读起来像 “I’ll”。' },
        { t: 'pick', npc: 'Here is your boarding pass. Your gate is B twelve.|这是你的登机牌，登机口是 B12。', pre: 'pass', ask: '去几号登机口？', cards: ['gate:B12', 'gate:B20', 'gate:B2'] },
        { t: 'pick', npc: 'Boarding starts at ten thirty.|十点半开始登机。', ask: '几点开始登机？', cards: ['clock:10:30', 'clock:10:13', 'clock:2:30'] },
        { t: 'say', npc: 'Have a good flight!|祝你一路顺风！', me: 'Thank you! Have a nice day!|谢谢！祝你今天开心！' }
      ]
    },
    {
      id: 'security', zh: '过安检', en: 'Security check', i: '🛃', art: 'security', part: 1, place: '安检通道',
      goal: '听懂安检员的话，顺利通过安检门。',
      cast: { a: { name: '安检员 Sam', look: 'sam', v: 'en_m2' } },
      spots: { xray: 'X-ray machine|X 光机', tray: 'tray|托盘', sign: 'no liquids|禁止携带液体' },
      steps: [
        { t: 'give', npc: 'Laptop and phone in the tray, please.|请把电脑和手机放进托盘。', ask: '从包里拿出来，放进托盘', ok: ['laptop', 'phone'], no: ['tshirt', 'book'], fx: 'tray' },
        { t: 'reply', npc: 'Do you have any water in your bag?|你的包里有水吗？', ok: 'Yes, I have a bottle of water.|有，我有一瓶水。', no: ['Yes, I like orange juice.|对，我喜欢橙汁。#他问的是包里“有没有”水', 'No, it\'s Monday.|不，今天星期一。#他问的是包里有没有水'], fx: 'bottle' },
        { t: 'tap', npc: 'Sorry, no water. Please put it in the bin.|抱歉，水不能带进去，请扔进垃圾桶。', to: 'bin', also: 'bottle', ask: '点一点垃圾桶', fx: 'binned', tip: '超过 100 毫升的液体过不了安检。可以带空瓶子，过了安检再接水。' },
        { t: 'tap', npc: 'Please take off your jacket.|请脱下外套。', to: 'jacket', ask: '点一点团团的外套', fx: 'nojacket' },
        { t: 'tap', npc: 'Now walk through, please.|现在请走过来。', to: 'arch', ask: '点一点安检门', fx: 'walk' },
        { t: 'pick', npc: 'Please raise your arms.|请把手臂抬起来。', ask: '他要你做哪个动作？', cards: ['pose:up', 'pose:hips', 'pose:sit'], fx: 'arms' },
        { t: 'reply', npc: 'Is this your bag?|这是你的包吗？', pre: 'bag', ok: 'Yes, it\'s mine.|是的，是我的。', no: ['No, it\'s raining.|不，下雨了。#他问的是包', 'Yes, I can swim.|是的，我会游泳。#他问的是包'] },
        { t: 'say', npc: 'You\'re all set. Have a good trip!|好了，可以走了，旅途愉快！', me: 'Thank you, officer!|谢谢您！' }
      ]
    },
    {
      id: 'gate', zh: '找登机口', en: 'At the gate', i: '🚪', art: 'gate', part: 1, place: '候机大厅',
      goal: '找到 B12 登机口，听懂广播。',
      cast: { a: { name: '问询台 Amy', look: 'amy', v: 'en_f2' }, b: { name: '机场广播', look: 'speaker', v: 'en_f3' }, c: { name: '一位奶奶', look: 'granny', v: 'en_f4' } },
      spots: { gate: 'gate|登机口', plane: 'plane|飞机', seats: 'seats|座位', speaker: 'speaker|广播喇叭' },
      steps: [
        { t: 'reply', ask: '找不到登机口了，问问工作人员', ok: 'Excuse me, where is Gate B twelve?|请问，B12 登机口在哪里？', no: ['Excuse me, what\'s for lunch?|请问，午饭吃什么？#先找到登机口要紧', 'I am Gate B twelve.|我是 B12 登机口。#你是团团，不是登机口'] },
        { t: 'pick', npc: 'Go straight, then turn left.|直走，然后左转。', ask: '该走哪条路？', cards: ['path:SL', 'path:SR', 'path:L'] },
        { t: 'reply', who: 'c', npc: 'Excuse me, is this seat taken?|请问，这个座位有人吗？', pre: 'granny', ok: 'No, please sit down.|没有人，请坐。', no: ['Yes, I like seats.|对，我喜欢座位。#她想知道能不能坐', 'It\'s ten thirty.|十点半了。#她问的不是时间'], tip: 'Is this seat taken? 意思是“这个位子有人坐吗”，没人就回答 No。', fx: 'sit' },
        { t: 'mean', who: 'b', npc: 'Attention, please. Flight TT six one eight to {city} is delayed by thirty minutes.|请注意，飞往{cityZh}的 TT618 航班延误三十分钟。', ok: '航班晚点 30 分钟', no: ['航班取消了', '换登机口了'], tip: 'delayed 延误，cancelled 取消，gate change 更换登机口。' },
        { t: 'mean', who: 'b', npc: 'Flight TT six one eight to {city} is now boarding at Gate B twelve.|飞往{cityZh}的 TT618 航班，现在在 B12 登机口登机。', ok: '开始登机了，去 B12', no: ['登机结束了', '请去取行李'], fx: 'boarding' },
        { t: 'give', npc: 'Boarding pass, please.|请出示登机牌。', ok: ['pass'], no: ['card', 'map', 'apple'] },
        { t: 'say', npc: 'Thank you. Enjoy your flight!|谢谢，祝你飞行愉快！', me: 'Thanks! Bye!|谢谢！拜拜！' }
      ]
    },
    {
      id: 'plane', zh: '飞机上', en: 'On the plane', i: '✈️', art: 'plane', part: 1, place: '飞机客舱',
      goal: '学会第一句{langZh}，点餐，要毯子，平安落地。',
      cast: { a: { name: '空姐', look: 'crew', v: 'f1' } },
      spots: { window: 'window|窗户', belt: 'seat belt|安全带', trolley: 'food trolley|餐车', light: 'reading light|阅读灯' },
      steps: [
        { t: 'mean', npc: '@hello', pre: 'hello', ask: '空姐在说什么？', ok: '你好', no: ['再见', '谢谢'] },
        { t: 'reply', ask: '你也用{langZh}跟她打个招呼', ok: '@hello', no: ['@thanks', '@goodnight'] },
        { t: 'pick', when: 'seat!=aisle', npc: 'Your seat is twelve A, by the window.|你的座位是 12A，靠窗。', ask: '你坐在哪里？', cards: ['seat:12A', 'seat:12C', 'seat:20A'] },
        { t: 'pick', when: 'seat=aisle', npc: 'Your seat is twelve C, on the aisle.|你的座位是 12C，靠过道。', ask: '你坐在哪里？', cards: ['seat:12C', 'seat:12A', 'seat:20C'] },
        { t: 'tap', npc: 'Please fasten your seat belt.|请系好安全带。', to: 'belt', ask: '点一点安全带', fx: 'belted' },
        { t: 'play', text: '坐稳啦，起飞！', fx: 'fly', ms: 3000 },
        { t: 'free', npc: 'Chicken or fish?|鸡肉还是鱼肉？', set: 'meal', opts: ['Chicken, please.|鸡肉，谢谢。=chicken', 'Fish, please.|鱼肉，谢谢。=fish'], fx: 'meal', tip: '有忌口可以说 I’m allergic to nuts.（我对坚果过敏。）' },
        { t: 'free', npc: 'What would you like to drink?|你想喝点什么？', set: 'drink', opts: ['Orange juice, please.|橙汁，谢谢。=juice', 'Water, please.|水，谢谢。=water', 'Some tea, please.|来点茶，谢谢。=tea'], fx: 'drink' },
        { t: 'reply', npc: 'Here you are.|给你。', ask: '用{langZh}说“谢谢”', ok: '@thanks', no: ['@hello', '@sorry'] },
        { t: 'reply', ask: '有点冷，想要一条毯子', ok: 'Could I have a blanket, please?|可以给我一条毯子吗？', no: ['Could I have a window, please?|可以给我一扇窗户吗？#窗户可搬不走', 'Could you sing a song, please?|你能唱首歌吗？#唱歌可不能保暖'], then: 'Sure. One moment, please.|当然，请稍等。', fx: 'blanket' },
        { t: 'tap', npc: 'We\'re landing soon. Please open your window shade.|飞机快降落了，请打开遮光板。', pre: 'landing', to: 'shade', ask: '点一点窗户的遮光板', fx: 'shade' }
      ]
    },

    /* ---------------- 到了当地 ---------------- */
    {
      id: 'border', zh: '入境', en: 'Immigration', i: '🛂', art: 'border', part: 2, place: '入境检查',
      goal: '回答入境官员的问题，在护照上盖章。',
      cast: { a: { name: '入境官员', look: 'officer', v: 'm1' } },
      spots: { camera: 'camera|摄像头', finger: 'fingerprint scanner|指纹机', sign: 'passport control|护照检查', flag: 'flag|国旗' },
      steps: [
        { t: 'mean', npc: '@passport', ask: '他说了一句{langZh}，是要什么？', ok: '请出示护照', no: ['请脱鞋', '你去哪里？'], tip: { th: '仔细听：“帕斯波”就是英语的 passport。', vi: '“hộ chiếu”就是中文的“护照”。越南语里很多词和中文很像。' } },
        { t: 'give', npc: 'Passport, please.|请出示护照。', ok: ['passport'], no: ['hat', 'sandwich', 'glasses'] },
        { t: 'give', only: 'th', npc: 'Arrival card, please.|请出示入境卡。', ok: ['tdac'], no: ['book', 'umbrella', 'apple'], tip: '去泰国要在到达前 3 天内，到官网免费填电子入境卡（TDAC），把二维码存在手机里。' },
        { t: 'give', only: 'vi', npc: 'Your visa, please.|请出示签证。', ok: ['visa'], no: ['book', 'umbrella', 'apple'], tip: '中国护照去越南要提前办签证。电子签打印一份带在身上最稳妥。' },
        { t: 'reply', npc: 'What is the purpose of your visit?|你这次来做什么？', ok: 'I\'m here on holiday.|我来度假。', no: ['I came by plane.|我坐飞机来的。#purpose 是“目的”，不是交通工具', 'I\'m very tall.|我很高。#他想知道你来做什么'] },
        { t: 'reply', npc: 'How long will you stay?|你要待多久？', ok: 'One week.|一个星期。', no: ['One metre.|一米。#这里的 how long 问的是时间', 'At one o\'clock.|一点钟。#他问的是“待多久”'] },
        { t: 'reply', npc: 'Where are you staying?|你住在哪里？', ok: 'At the Lotus Hotel.|住在莲花酒店。', no: ['On Friday.|星期五。#Where 问的是“哪里”', 'It\'s very hot.|天气很热。#Where 问的是“哪里”'], tip: '把酒店订单存在手机里，说不清楚的时候给他看就行。' },
        { t: 'reply', npc: 'Do you have a return ticket?|你有回程机票吗？', ok: 'Yes, here it is.|有，在这里。', no: ['Yes, I can sing.|是的，我会唱歌。#他要看回程机票', 'No, I\'m fine.|不，我很好。#他要看回程机票'] },
        { t: 'tap', npc: 'Please look at the camera.|请看摄像头。', to: 'camera', ask: '点一点摄像头', fx: 'flash' },
        { t: 'tap', npc: 'Put your fingers here, please.|请把手指放在这里。', to: 'finger', ask: '点一点指纹机', fx: 'scan' },
        { t: 'mean', npc: '@welcometo', pre: 'stamp', ask: '盖章啦！他在说什么？', ok: '欢迎', no: ['再见', '对不起'] },
        { t: 'say', me: '@thanks', ask: '用{langZh}谢谢他' }
      ]
    },
    {
      id: 'arrive', zh: '取行李换钱', en: 'Arrivals', i: '💱', art: 'arrive', part: 2, place: '到达大厅',
      goal: '找到行李箱，换好钱，买一张电话卡。',
      cast: { a: { name: '问询台小姐姐', look: 'info', v: 'f1' }, b: { name: '换钱柜台', look: 'money', v: 'm2' } },
      spots: { exit: '@s_exit', wc: '@s_wc', belt: 'baggage belt|行李转盘', rate: 'exchange rate|汇率' },
      steps: [
        { t: 'reply', ask: '下飞机了，问问在哪里取行李', ok: 'Where can I get my luggage?|我在哪里取行李？', no: ['Where can I buy a plane?|我在哪里可以买飞机？#我们是来取行李的', 'Is this your nose?|这是你的鼻子吗？#我们是来取行李的'] },
        { t: 'pick', npc: 'Belt number five, please.|请去五号转盘。', ask: '几号转盘？', cards: ['belt:5', 'belt:9', 'belt:4'] },
        { t: 'tap', self: 'My suitcase is blue. It has a panda on it.|我的行李箱是蓝色的，上面有一只熊猫。', to: 'mycase', ask: '听一听，哪个是团团的行李箱？', fx: 'gotcase' },
        { t: 'reply', who: 'b', pre: 'money', npc: 'How much would you like to change?|你想换多少钱？', ok: 'One thousand yuan, please.|一千元人民币，谢谢。', no: ['One thousand years.|一千年。#yuan 是人民币的“元”，year 是“年”', 'It\'s very cheap.|很便宜。#他问的是你要换多少钱'], tip: 'change money 就是换钱。机场汇率一般，先换一点够用就好。' },
        { t: 'mean', who: 'b', npc: 'Here you are. Please count your money.|给你，请数一数你的钱。', pre: 'notes', ok: '请点一下钱', no: ['请把钱还给我', '请明天再来'] },
        { t: 'reply', who: 'b', npc: 'Do you need a SIM card?|你需要电话卡吗？', ok: 'Yes, for seven days, please.|要，七天的，谢谢。', no: ['Yes, seven apples, please.|要，七个苹果，谢谢。#SIM card 是电话卡', 'No, I have a dog.|不，我有一只狗。#SIM card 是电话卡'] },
        { t: 'pay', who: 'b', price: 'p_sim', alts: 'sim' },
        { t: 'reply', who: 'b', npc: '@thanks', ask: '他说谢谢你，你说“不客气”', ok: '@welcome', no: ['@help', '@idk'] }
      ]
    },
    {
      id: 'taxi', zh: '打车', en: 'Taking a taxi', i: '🚕', art: 'taxi', part: 2, place: '出租车',
      goal: '坐出租车去莲花酒店，听懂导航，付车费。',
      cast: { a: { name: '司机', look: 'driver', v: 'm2' }, n: { name: '导航', look: 'nav', v: 'f1' } },
      spots: { car: 'taxi|出租车', light: 'traffic light|红绿灯', meter: 'meter|计价器', tower: 'city|城市' },
      steps: [
        { t: 'mean', npc: '@whereto', ok: '你要去哪里？', no: ['你叫什么名字？', '你几岁了？'] },
        { t: 'reply', ask: '把酒店地址给他看，说：', ok: '@hotel', no: ['@take', '@tasty'] },
        { t: 'reply', ask: '请他打表', ok: '@meter', no: ['@toilet', '@photo'], tip: '上车先看计价器。不打表就换一辆，或者用 Grab 叫车。' },
        { t: 'mean', npc: '@can', ok: '可以，好的', no: ['不可以', '太贵了'], fx: 'drive' },
        { t: 'mean', npc: 'Bad traffic today. About twenty minutes.|今天堵车，大概二十分钟。', ok: '堵车了，大约 20 分钟', no: ['车坏了，要等 2 小时', '到了，请下车'] },
        { t: 'mean', npc: '@wherefrom', ok: '你从哪里来？', no: ['你要去哪里？', '你吃饭了吗？'] },
        { t: 'reply', ask: '告诉他你从中国来', ok: '@fromchina', no: ['@notspicy', '@goodnight'] },
        { t: 'dir', who: 'n', seq: ['straight', 'left', 'right', 'straight', 'right'], ask: '听导航，点对的方向！' },
        { t: 'reply', ask: '看到酒店了！请他停车', ok: '@stop', no: ['@whereto', '@water'], fx: 'park' },
        { t: 'pay', price: 'p_taxi', alts: 'taxi' },
        { t: 'say', me: '@thanks', ask: '下车前谢谢司机' }
      ]
    },
    {
      id: 'hotel', zh: '住酒店', en: 'At the hotel', i: '🏨', art: 'hotel', part: 2, place: '莲花酒店',
      goal: '办理入住，问到 Wi-Fi 密码，睡个好觉。',
      cast: { a: { name: '前台小姐姐', look: 'desk', v: 'f1' } },
      spots: { bell: 'bell|服务铃', keys: 'keys|钥匙', lamp: 'lamp|台灯', lift: 'lift|电梯' },
      steps: [
        { t: 'reply', npc: '@hello', pre: 'hello', ask: '她在跟你打招呼，你也说', ok: '@hello', no: ['@bill', '@left'] },
        { t: 'reply', npc: 'Do you have a booking?|您有预订吗？', ok: 'Yes, my name is Tuantuan.|有，我叫团团。', no: ['Yes, I have a cat.|有，我有一只猫。#booking 是“预订”', 'No, I don\'t like books.|不，我不喜欢书。#booking 是“预订”，不是书'] },
        { t: 'give', npc: 'Your passport, please.|请出示护照。', ok: ['passport'], no: ['cash', 'water', 'umbrella'] },
        { t: 'pick', npc: 'Here is your key card. Your room is three oh five.|这是房卡，您的房间是 305。', ask: '住哪个房间？', cards: ['door:305', 'door:350', 'door:503'], tip: '房间号一个一个念：305 读 three oh five，中间的 0 读 “oh”。' },
        { t: 'mean', npc: 'Breakfast is from seven to ten, on the second floor.|早餐七点到十点，在二楼。', ok: '早餐 7–10 点，在二楼', no: ['早餐 7–10 点，在十二楼', '早餐 10–11 点，在二楼'] },
        { t: 'reply', ask: '问问 Wi-Fi 密码', ok: 'What\'s the Wi-Fi password?|Wi-Fi 密码是什么？', no: ['What\'s your favourite colour?|你最喜欢什么颜色？#先问密码吧', 'What\'s for dinner?|晚饭吃什么？#先问密码吧'] },
        { t: 'digits', npc: 'It\'s eight, eight, six, two.|是 8862。', code: '8862' },
        { t: 'reply', pre: 'night', ask: '晚上好热，空调坏了！打电话给前台', ok: 'Hello. The air conditioner is broken.|你好，空调坏了。', no: ['Hello. The air conditioner is delicious.|你好，空调很好吃。#空调可不能吃', 'Hello. I am an air conditioner.|你好，我是空调。#你是团团'] },
        { t: 'mean', npc: 'I\'m so sorry. We\'ll fix it right away.|非常抱歉，我们马上来修。', ok: '对不起，马上来修', no: ['对不起，没有空调', '请您自己修一下'], fx: 'cool' },
        { t: 'mean', npc: '@goodnight', ok: '晚安', no: ['早上好', '多少钱？'] },
        { t: 'say', me: '@goodnight', ask: '你也跟她说晚安' }
      ]
    },
    {
      id: 'food', zh: '夜市点菜', en: 'Street food', i: '🍜', art: 'food', part: 2, place: '夜市小吃摊',
      goal: '点一份当地美食，不要太辣，然后买单。',
      cast: { a: { name: '小吃摊阿姨', look: 'auntie', v: 'f2' } },
      spots: { wok: 'wok|炒锅', chilli: 'chilli|辣椒', menu: 'menu|菜单', lights: 'lights|彩灯' },
      steps: [
        { t: 'mean', npc: '@order', ok: '想吃点什么？', no: ['你要去哪里？', '一共多少钱？'] },
        { t: 'free', ask: '选一道你想吃的', set: 'dish', opts: ['@dish1=dish1', '@dish2=dish2', '@dish3=dish3'] },
        { t: 'mean', npc: '@canspicy', ok: '能吃辣吗？', no: ['好吃吗？', '要加冰吗？'] },
        { t: 'free', ask: '你能吃辣吗？告诉阿姨', set: 'spicy', opts: ['@notspicy=no', '@littlespicy=little'], tip: { th: '泰国的“一点点辣”，对我们来说可能已经很辣了！', vi: '越南菜不太辣，辣椒一般是另外放的，可以自己加。' }, fx: 'cook' },
        { t: 'reply', npc: 'Anything to drink?|喝点什么？', ok: '@water', no: ['@toilet', '@bill'] },
        { t: 'reply', npc: 'With ice?|要加冰吗？', ok: '@noice', no: ['@expensive', '@right'], tip: '肠胃容易不舒服的话，冰块和生水少碰。' },
        { t: 'mean', npc: '@tastyq', pre: 'dish', ok: '好吃吗？', no: ['吃饱了吗？', '要打包吗？'] },
        { t: 'reply', ask: '真香！夸一夸阿姨', ok: '@tasty', no: ['@expensive', '@idk'], fx: 'yum' },
        { t: 'reply', ask: '吃饱了，请阿姨来结账', ok: '@bill', no: ['@hello', '@help'] },
        { t: 'pay', price: 'p_food', alts: 'food' },
        { t: 'say', npc: '@seeyou', me: '@thanks' }
      ]
    },
    {
      id: 'market', zh: '逛市场砍价', en: 'At the market', i: '🛍️', art: 'market', part: 2, place: '市场',
      goal: { th: '在水上市场买一条大象裤，还要学会砍价。', vi: '在灯笼街买一盏灯笼，还要学会砍价。' },
      cast: { a: { name: '老板娘', look: 'seller', v: 'f2' } },
      spots: { goods: { th: 'elephant pants|大象裤', vi: 'lantern|灯笼' }, hat: 'hat|帽子', fruit: 'fruit|水果', water: 'river|河' },
      steps: [
        { t: 'nums', ask: '买东西先学数字：她说的是几？', rounds: 4 },
        { t: 'reply', ask: '看中了！问问多少钱', ok: '@howmuch', no: ['@whereto', '@tastyq'] },
        { t: 'pick', npc: '@p_ask', ask: '她要多少钱？', cards: 'ask' },
        { t: 'reply', ask: '太贵了！告诉她', ok: '@expensive', no: ['@tasty', '@yes'] },
        { t: 'reply', ask: '请她便宜一点', ok: '@discount', no: ['@photo', '@canspicy'] },
        { t: 'pick', npc: '@p_mid', ask: '现在多少钱？', cards: 'mid' },
        { t: 'free', ask: '买，还是转身就走？', set: 'deal', opts: ['@take=take', '@nowant=walk'] },
        { t: 'mean', when: 'deal=walk', npc: '@waitamin', pre: 'back', ok: '等一下！', no: ['慢走不送', '谢谢惠顾'] },
        { t: 'pick', when: 'deal=walk', npc: '@p_low', ask: '哇，又便宜了！现在多少钱？', cards: 'low', tip: '砍价小窍门：笑着说，慢慢走开，价格常常还会再降。' },
        { t: 'say', when: 'deal=walk', me: '@take', ask: '成交！' },
        { t: 'pay', when: 'deal!=walk', price: 'p_mid', alts: 'mid', fx: 'buy' },
        { t: 'pay', when: 'deal=walk', price: 'p_low', alts: 'low', fx: 'buy' },
        { t: 'say', npc: '@thanks', me: '@seeyou' }
      ]
    },
    {
      id: 'sights', zh: '逛景点', en: 'Sightseeing', i: '🛕', art: 'sights', part: 2, place: { th: '寺庙', vi: '古寺' },
      goal: '穿对衣服进寺庙，学会问“可以拍照吗”和找洗手间。',
      cast: { a: { name: '寺庙管理员', look: 'guard', v: 'm1' }, b: { name: '游客', look: 'tourist', v: 'en_f2' } },
      spots: { temple: 'temple|寺庙', tree: 'palm tree|棕榈树', shoes: 'shoes|鞋子', sign: '@s_wc' },
      steps: [
        { t: 'pick', npc: 'Please cover your shoulders and knees.|请遮住肩膀和膝盖。', ask: '该穿哪一套？', cards: ['wear:long', 'wear:short', 'wear:swim'], fx: 'dressed', tip: '进寺庙不能穿背心、短裤和短裙。带一条薄围巾最方便。' },
        { t: 'mean', npc: '@shoes', ok: '请脱鞋', no: ['请喝水', '请坐下'] },
        { t: 'tap', npc: 'Shoes off, please.|请脱鞋。', to: 'shoes', ask: '点一点团团的鞋子', fx: 'barefoot' },
        { t: 'reply', ask: '佛像真漂亮！问问能不能拍照', ok: '@photo', no: ['@discount', '@canspicy'] },
        { t: 'mean', npc: '@cannot', ok: '不可以', no: ['可以', '太贵了'], fx: 'nophoto' },
        { t: 'reply', who: 'b', pre: 'tourist', npc: 'Excuse me, could you take a photo for us?|打扰一下，能帮我们拍张照吗？', ok: 'Sure! One, two, three!|没问题！一、二、三！', no: ['No, I don\'t like fish.|不，我不喜欢鱼。#她想请你帮忙拍照', 'Yes, I\'m hungry.|是的，我饿了。#她想请你帮忙拍照'], fx: 'flash' },
        { t: 'reply', pre: 'untourist', ask: '想上洗手间，问问在哪里', ok: '@toilet', no: ['@whereto', '@howmuch'] },
        { t: 'pick', npc: '@straightright', ask: '该走哪条路？', cards: ['path:SR', 'path:SL', 'path:R'] },
        { t: 'pick', ask: '看门牌：你该进哪一个？', wc: 1, cards: 'wc', tip: { th: 'ชาย 是男，หญิง 是女。认不出来就看小人图案。', vi: 'Nam 是男，Nữ 是女。听起来就和中文差不多！' } }
      ]
    },
    {
      id: 'help', zh: '遇到麻烦', en: 'Getting help', i: '🆘', art: 'help', part: 2, place: '警察局和药店',
      goal: '护照丢了找警察，肚子疼去药店。',
      cast: { a: { name: '旅游警察', look: 'police', v: 'm1' }, b: { name: '药剂师', look: 'pharm', v: 'f1' } },
      spots: { sign: '@s_police', form: 'form|表格', phone: 'telephone|电话', drug: '@s_drug' },
      steps: [
        { t: 'reply', ask: '糟糕，护照不见了！快找人帮忙', ok: '@help', no: ['@tasty', '@goodnight'] },
        { t: 'reply', npc: 'What happened?|发生什么事了？', ok: 'I lost my passport.|我的护照丢了。', no: ['I like my passport.|我喜欢我的护照。#lost 才是“丢了”', 'I\'m ten years old.|我十岁了。#他问发生了什么事'] },
        { t: 'reply', npc: 'Where did you last see it?|你最后一次看到它是在哪里？', ok: 'In the taxi.|在出租车上。', no: ['On Friday.|在星期五。#Where 问的是“哪里”', 'It\'s red.|它是红色的。#Where 问的是“哪里”'] },
        { t: 'tap', npc: 'Please fill in this form.|请填一下这张表。', to: 'form', ask: '点一点表格', fx: 'form' },
        { t: 'mean', npc: 'Don\'t worry. Please call the Chinese embassy.|别担心，请联系中国大使馆。', ok: '别担心，联系中国大使馆', no: ['别担心，去吃点东西', '快跑！'], tip: '在国外遇到麻烦，可以打外交部全球领事保护热线：+86-10-12308，24 小时有人接。' },
        { t: 'mean', npc: 'Good news! We found your passport.|好消息！我们找到你的护照了。', ok: '护照找到了！', no: ['要买一本新护照', '请明天再来'], fx: 'found' },
        { t: 'reply', who: 'b', pre: 'pharmacy', npc: 'How can I help you?|有什么可以帮您？', ask: '吃太多了，肚子好疼……', ok: '@stomach', no: ['@left', '@take'] },
        { t: 'mean', who: 'b', npc: 'Take one pill, three times a day, after meals.|一次一片，一天三次，饭后吃。', ok: '一天 3 次，一次 1 片，饭后吃', no: ['一天 1 次，一次 3 片，饭前吃', '一天 3 次，一次 3 片，睡前吃'], fx: 'pill' },
        { t: 'say', who: 'b', npc: 'Get well soon!|祝你早日康复！', me: '@thanks' }
      ]
    },
    {
      id: 'home', zh: '回家大考验', en: 'Going home', i: '🏆', art: 'home', part: 2, place: '回程机场', exam: 12,
      goal: '回家啦！把路上听过的话再听一遍，拿到旅行达人证书。',
      cast: { a: { name: '机场小姐姐', look: 'info', v: 'f1' } },
      spots: { plane: 'plane|飞机', gift: 'gift|礼物', sunset: 'sunset|夕阳' },
      steps: []
    }
  ];
  T.sceneById = {};
  T.scenes.forEach(function (s, i) { s.no = i + 1; T.sceneById[s.id] = s; });

  /* 价格题的几个选项 (第一个是对的, 金额) */
  T.money = {
    th: { sim: [300, 30, 800], taxi: [200, 2000, 120], food: [120, 20, 210], ask: [500, 50, 900], mid: [350, 530, 250], low: [300, 800, 130] },
    vi: { sim: [200000, 20000, 500000], taxi: [100000, 10000, 1000000], food: [80000, 30000, 800000], ask: [300000, 30000, 700000], mid: [250000, 520000, 150000], low: [200000, 700000, 20000] }
  };

  /* ---------- 解析 ---------- */
  T.split = function (src) {
    var note = '', i = src.indexOf('#');
    if (i >= 0) { note = src.slice(i + 1); src = src.slice(0, i); }
    var val = null;
    var m = /=([a-z0-9]+)$/.exec(src);
    if (m) { val = m[1]; src = src.slice(0, m.index); }
    if (src.charAt(0) === '@') return { key: src.slice(1), note: note, val: val };
    var k = src.indexOf('|');
    return { en: src.slice(0, k), zh: src.slice(k + 1), note: note, val: val };
  };
  /* 按国家取值: 可以是字符串, 也可以是 {th:…, vi:…} */
  T.by = function (v, trip) { return v && typeof v === 'object' && !Array.isArray(v) && (v.th || v.vi) ? v[trip] : v; };

  T.fillVars = function (s, trip, city) {
    if (!s) return s;
    var tr = T.trips[trip];
    var c = null;
    tr.cities.forEach(function (x) { if (x.id === city) c = x; });
    c = c || tr.cities[0];
    return s.replace(/\{(\w+)\}/g, function (m, k) {
      return k === 'city' ? c.en : k === 'cityZh' ? c.zh : k === 'country' ? tr.en : k === 'countryZh' ? tr.zh : k === 'langZh' ? tr.langZh : m;
    });
  };

  /* ---------- 声音 ----------
   * 名字 → 谁来念。en_ 开头是标准英语 (Kokoro); f1 f2 m1 m2 是当地人 (说当地话, 也说带口音的英语); mef / mem 是“你”。 */
  T.genderOf = function (v) { return /(^|_)(m\d|mem)$/.test(v) ? 'm' : 'f'; };
  /* 一段录音的文件名 */
  T.clip = function (voice, text) {
    var s = String(text), h = 5381, h2 = 52711;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h = ((h << 5) + h + c) >>> 0; h2 = ((h2 * 31) ^ c) >>> 0; }
    return 't_' + voice + '_' + h.toString(36) + (h2 % 1296).toString(36);
  };

  /* 列出全部要生成的语音 [{ voice, lang, text }] (构建脚本、离线包用); trips: 只要某几个国家的 */
  T.allClips = function (trips) {
    var out = {}, list = [];
    function add(voice, lang, text) {
      var id = T.clip(voice, text);
      if (out[id]) { if (out[id].text !== text) throw new Error('录音文件名撞车: ' + out[id].text + ' / ' + text); return; }
      out[id] = { id: id, voice: voice, lang: lang, text: text };
      list.push(out[id]);
    }
    /* 某个角色说一句话: 当地人说英语时, 除了带口音的, 再配一份标准发音 */
    function npcSays(v, src, trip) {
      var p = T.split(src);
      if (p.key) { var q = T.local(trip, p.key, T.genderOf(v)); if (!q) throw new Error('没有这句当地话: ' + trip + ' @' + p.key); add(trip + '_' + v, trip, q.text); return; }
      each(p.en, trip, function (t) {
        if (v.indexOf('en_') === 0) add(v, 'en', t);
        else { add(trip + '_' + v, 'en', t); add(T.stdVoice(v), 'en', t); }
      });
    }
    function iSay(src, trip) {
      var p = T.split(src);
      ['f', 'm'].forEach(function (g) {
        if (p.key) { var q = T.local(trip, p.key, g); if (!q) throw new Error('没有这句当地话: ' + trip + ' @' + p.key); add(trip + '_me' + g, trip, q.text); }
        else each(p.en, trip, function (t) { add('en_me' + g, 'en', t); });
      });
    }
    function each(t, trip, fn) {
      if (t.indexOf('{city}') < 0) return fn(T.fillVars(t, trip));
      T.trips[trip].cities.forEach(function (c) { fn(T.fillVars(t, trip, c.id)); });
    }
    (trips || T.tripList).forEach(function (trip) {
      T.scenes.forEach(function (sc) {
        sc.steps.forEach(function (st) {
          if (st.only && st.only !== trip) return;
          var v = sc.cast[st.who || 'a'].v;
          if (st.npc) npcSays(v, st.npc, trip);
          if (st.then) npcSays(v, st.then, trip);
          if (st.price) npcSays(v, '@' + st.price, trip);
          if (st.seq) st.seq.forEach(function (k) { npcSays(v, '@' + k, trip); });
          if (st.t === 'nums') for (var n = 1; n <= 10; n++) npcSays(v, '@n' + n, trip);
          if (st.self) iSay(st.self, trip);
          if (st.say) iSay(st.say, trip);
          if (st.me) iSay(st.me, trip);
          if (st.t === 'reply') [st.ok].concat(st.no).forEach(function (s) { iSay(s, trip); });
          if (st.t === 'free') st.opts.forEach(function (s) { iSay(s, trip); });
        });
        Object.keys(sc.spots).forEach(function (k) {
          var p = T.split(T.by(sc.spots[k], trip));
          if (p.key) add(trip + '_f1', trip, T.local(trip, p.key, 'f').text); else add('en_f1', 'en', p.en);
        });
      });
      // 口语本: 每一句都有“你”的声音 (男女各一) 和标准英语
      T.cats.forEach(function (c) {
        c.keys.forEach(function (k) {
          var q = T.local(trip, k, 'f');
          if (!q) throw new Error('口语本里有不存在的短语: ' + trip + ' ' + k);
          if (c.id === 'num' || c.id === 'sign') add(trip + '_f1', trip, q.text);
          else ['f', 'm'].forEach(function (g) { add(trip + '_me' + g, trip, T.local(trip, k, g).text); });
          add('en_f1', 'en', q.en);
        });
      });
      ['safetrip', 'seeyou'].forEach(function (k) { npcSays('f1', '@' + k, trip); });
    });
    Object.keys(T.items).forEach(function (k) { add('en_f1', 'en', T.items[k][0]); });
    return list;
  };
  T.stdVoice = function (v) { return T.genderOf(v) === 'm' ? 'en_m2' : 'en_f1'; };

  if (typeof module !== 'undefined' && module.exports) module.exports = TT;
})(typeof window !== 'undefined' ? window : globalThis);
