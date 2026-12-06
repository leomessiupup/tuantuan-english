/* 启蒙乐园 (2–5 岁) — 字母 + 主题单词
 * 学前没有统一教材, 这里的主题和选词全部取自人教版小学英语最先出现的话题
 * (颜色/动物/水果/数字/身体/家人/食物…), 相当于提前和课本“混个脸熟”。 */
TT.book({
  id: 'abc', stage: 'pre', ed: 'all', title: '字母王国', sub: '26 个字母 · 描红 + 发音', icon: '🔤',
  alsoIn: ['g1', 'g3'],
  units: [
    { t: 'A B C D', z: '字母 A–D', i: '🍎', k: 'abc',
      w: 'apple|苹果|🍎; ball|球|⚽; cat|猫|🐱; dog|狗|🐶' },
    { t: 'E F G H', z: '字母 E–H', i: '🥚', k: 'abc',
      w: 'egg|鸡蛋|🥚; fish|鱼|🐟; gift|礼物|🎁; hand|手|✋' },
    { t: 'I J K L', z: '字母 I–L', i: '🍦', k: 'abc',
      w: 'ice cream|冰淇淋|🍦; jeep|吉普车|🚙; key|钥匙|🔑; lion|狮子|🦁' },
    { t: 'M N O P', z: '字母 M–P', i: '🥛', k: 'abc',
      w: 'milk|牛奶|🥛; nose|鼻子|👃; orange|橙子|🍊; pig|猪|🐷' },
    { t: 'Q R S T', z: '字母 Q–T', i: '👸', k: 'abc',
      w: 'queen|女王|👸; rice|米饭|🍚; sun|太阳|☀️; tiger|老虎|🐯' },
    { t: 'U V W', z: '字母 U–W', i: '☂️', k: 'abc',
      w: 'umbrella|雨伞|☂️; van|面包车|🚐; water|水|💧' },
    { t: 'X Y Z', z: '字母 X–Z', i: '🦊', k: 'abc',
      w: 'fox|狐狸|🦊; yellow|黄色|#ffd60a; zebra|斑马|🦓' }
  ]
});

TT.book({
  id: 'pre', stage: 'pre', ed: 'all', title: '萌宝单词', sub: '看图 · 听音 · 戳一戳', icon: '🧸',
  units: [
    { t: 'Hello!', z: '打招呼', i: '👋',
      w: 'hello|你好|👋; bye-bye|再见|🙋; thank you|谢谢|🙏; yes|是的|✅; no|不|❌; good|好棒|👍; I love you|我爱你|❤️',
      s: ['Hello!|你好！', 'Good morning!|早上好！', 'Thank you!|谢谢！', 'Bye-bye!|再见！'] },
    { t: 'Colours', z: '颜色', i: '🌈',
      w: 'red|红色|#ef233c; yellow|黄色|#ffd60a; blue|蓝色|#3a86ff; green|绿色|#2dc653; orange|橙色|#fb8500; pink|粉色|#ff70a6; purple|紫色|#9d4edd; black|黑色|#222222; white|白色|#ffffff',
      s: ['It\'s red.|它是红色的。', 'I like blue.|我喜欢蓝色。'] },
    { t: 'Animals', z: '小动物', i: '🐶',
      w: 'cat|猫|🐱; dog|狗|🐶; duck|鸭子|🦆; pig|猪|🐷; bird|鸟|🐦; fish|鱼|🐟; rabbit|兔子|🐰; bear|熊|🐻; panda|熊猫|🐼; monkey|猴子|🐵',
      s: ['It\'s a cat.|这是一只猫。', 'I like dogs.|我喜欢狗。'] },
    { t: 'Fruit', z: '水果', i: '🍎',
      w: 'apple|苹果|🍎; banana|香蕉|🍌; orange|橙子|🍊; pear|梨|🍐; grape|葡萄|🍇; watermelon|西瓜|🍉; strawberry|草莓|🍓; peach|桃子|🍑',
      s: ['I like apples.|我喜欢苹果。', 'An apple, please.|请给我一个苹果。'] },
    { t: 'Numbers', z: '数字 1–10', i: '🔢',
      w: 'one|一|=1; two|二|=2; three|三|=3; four|四|=4; five|五|=5; six|六|=6; seven|七|=7; eight|八|=8; nine|九|=9; ten|十|=10',
      s: ['One, two, three!|一、二、三！', 'How many?|有多少？'] },
    { t: 'My body', z: '我的身体', i: '👀',
      w: 'eye|眼睛|👁️; ear|耳朵|👂; nose|鼻子|👃; mouth|嘴巴|👄; hand|手|✋; foot|脚|🦶; leg|腿|🦵; arm|手臂|💪',
      s: ['Touch your nose.|摸摸你的鼻子。', 'Clap your hands.|拍拍你的手。'] },
    { t: 'My family', z: '我的家人', i: '👪',
      w: 'mum|妈妈|👩; dad|爸爸|👨; baby|宝宝|👶; grandma|奶奶|👵; grandpa|爷爷|👴; brother|兄弟|👦; sister|姐妹|👧',
      s: ['This is my mum.|这是我的妈妈。', 'I love my dad.|我爱我的爸爸。'] },
    { t: 'Yummy food', z: '好吃的', i: '🍰',
      w: 'milk|牛奶|🥛; egg|鸡蛋|🥚; bread|面包|🍞; cake|蛋糕|🍰; rice|米饭|🍚; water|水|💧; candy|糖果|🍬; ice cream|冰淇淋|🍦; noodles|面条|🍜',
      s: ['I\'m hungry.|我饿了。', 'Yummy!|真好吃！'] },
    { t: 'Toys', z: '玩具', i: '🧸',
      w: 'ball|球|⚽; car|小汽车|🚗; teddy bear|泰迪熊|🧸; balloon|气球|🎈; robot|机器人|🤖; drum|鼓|🥁; kite|风筝|🪁; book|书|📖',
      s: ['I have a ball.|我有一个球。', 'Let\'s play!|我们一起玩吧！'] },
    { t: 'Go, go, go!', z: '交通工具', i: '🚗',
      w: 'bus|公共汽车|🚌; bike|自行车|🚲; train|火车|🚂; plane|飞机|✈️; boat|小船|⛵; taxi|出租车|🚕; rocket|火箭|🚀; truck|卡车|🚚',
      s: ['Go, go, go!|出发！', 'Stop!|停！'] },
    { t: 'Nature', z: '大自然', i: '🌈',
      w: 'sun|太阳|☀️; moon|月亮|🌙; star|星星|⭐; tree|树|🌳; flower|花|🌸; rain|雨|🌧️; snow|雪|❄️; rainbow|彩虹|🌈',
      s: ['Look at the moon.|看月亮。', 'It\'s sunny.|天气晴朗。'] },
    { t: 'Clothes', z: '衣服', i: '👕',
      w: 'hat|帽子|👒; shoe|鞋子|👟; sock|袜子|🧦; dress|连衣裙|👗; coat|外套|🧥; T-shirt|T恤衫|👕; glasses|眼镜|👓',
      s: ['Put on your hat.|戴上你的帽子。', 'Nice dress!|裙子真漂亮！'] },
    { t: 'On the farm', z: '农场', i: '🐮',
      w: 'cow|奶牛|🐮; horse|马|🐴; sheep|绵羊|🐑; hen|母鸡|🐔; goat|山羊|🐐; mouse|老鼠|🐭; frog|青蛙|🐸; bee|蜜蜂|🐝',
      s: ['It\'s a cow.|这是一头奶牛。', 'Moo, moo!|哞，哞！'] },
    { t: 'I can!', z: '动一动', i: '🏃',
      w: 'run|跑|🏃; jump|跳|🤸; sleep|睡觉|😴; eat|吃|🍽️; sing|唱歌|🎤; dance|跳舞|💃; swim|游泳|🏊; clap|拍手|👏',
      s: ['I can run.|我会跑。', 'Let\'s dance!|我们跳舞吧！'] }
  ]
});
