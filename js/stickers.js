/* 团团英语岛 — 扭蛋贴纸 (每张贴纸也是一个英语单词, 点一下会读) */
(function (root) {
  var TT = root.TT = root.TT || {};
  function parse(str) {
    return str.split(';').map(function (s) {
      var f = s.split('|');
      return { e: f[0].trim(), en: f[1].trim(), zh: f[2].trim() };
    });
  }
  TT.stickerSets = [
    { id: 'forest', name: '森林朋友', color: '#2a9d8f',
      items: parse('🦊|fox|狐狸;🐻|bear|熊;🦉|owl|猫头鹰;🦌|deer|鹿;🐿️|squirrel|松鼠;🦔|hedgehog|刺猬;🐺|wolf|狼;🐇|rabbit|兔子;🐸|frog|青蛙;🦋|butterfly|蝴蝶;🐞|ladybug|瓢虫;🐌|snail|蜗牛') },
    { id: 'ocean', name: '海洋世界', color: '#118ab2',
      items: parse('🐬|dolphin|海豚;🐳|whale|鲸鱼;🦈|shark|鲨鱼;🐙|octopus|章鱼;🦀|crab|螃蟹;🐠|tropical fish|热带鱼;🐢|turtle|海龟;🦑|squid|鱿鱼;🐡|pufferfish|河豚;🦐|shrimp|虾;🐚|shell|贝壳;🐧|penguin|企鹅') },
    { id: 'magic', name: '恐龙与魔法', color: '#8338ec',
      items: parse('🦖|T-Rex|霸王龙;🦕|dinosaur|恐龙;🐉|dragon|龙;🦄|unicorn|独角兽;🧚|fairy|小仙子;🧙|wizard|巫师;👻|ghost|幽灵;👽|alien|外星人;🤖|robot|机器人;👑|crown|王冠;🏰|castle|城堡;💎|diamond|钻石') },
    { id: 'space', name: '太空探险', color: '#3a0ca3',
      items: parse('🚀|rocket|火箭;🛸|UFO|飞碟;🌍|earth|地球;🌙|moon|月亮;⭐|star|星星;☄️|comet|彗星;🪐|planet|行星;👨‍🚀|astronaut|宇航员;🛰️|satellite|卫星;🔭|telescope|望远镜;☀️|sun|太阳;🌈|rainbow|彩虹') },
    { id: 'yummy', name: '美味零食', color: '#fb8500',
      items: parse('🍕|pizza|比萨;🍩|donut|甜甜圈;🍪|cookie|饼干;🍭|lollipop|棒棒糖;🍫|chocolate|巧克力;🧁|cupcake|纸杯蛋糕;🍿|popcorn|爆米花;🍉|watermelon|西瓜;🍓|strawberry|草莓;🥐|croissant|牛角包;🍔|hamburger|汉堡;🍦|ice cream|冰淇淋') },
    { id: 'play', name: '运动和音乐', color: '#e63946',
      items: parse('⚽|football|足球;🏀|basketball|篮球;🎸|guitar|吉他;🥁|drum|鼓;🎹|piano|钢琴;🎺|trumpet|小号;🛹|skateboard|滑板;🏆|trophy|奖杯;🎨|paint|颜料;🎮|game|游戏;🎯|target|靶子;🎻|violin|小提琴') }
  ];
  TT.stickerList = function () {
    var out = [];
    TT.stickerSets.forEach(function (set) { set.items.forEach(function (it) { it.id = set.id + ':' + it.en; it.set = set; out.push(it); }); });
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
