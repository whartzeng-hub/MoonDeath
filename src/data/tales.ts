export type Line = string | [speaker: string, words: string];
export type Option = { label: string; reply: Line[]; flag?: string; needs?: string; ally?: string };
export interface Encounter {
  title: string;
  actor?: string;
  before: Line[];
  after?: Line[];
  repeat?: string;
  fight?: string;
  trial?: string;
  options?: Option[];
  insight?: [number, Line];
  reward?: string;
  gift?: string;
  joins?: string;
  leaves?: string;
  needs?: string;
}
export interface Tale {
  intro: Line[];
  path: string[];
  events: Record<string, Encounter>;
  monster?: [string, string, string];
}

export const tales: Tale[] = [
  {
    intro: [
      '草茎在耳边发痒。你睁开眼睛，天上有个月亮，掌心也有一个。',
      ['traveller', '啊，原来是斗篷上的扣子。我什么时候睡在了这里？'],
      '远处一扇铁门冻着薄霜。石井里，有人用指节轻轻敲了两下。',
    ],
    path: ['old-well'],
    events: {
      'old-well': {
        title: '倾听井里的钟', before: [
          '井水里有一座钟。浮萍散开，秒针仍指着十二。你探出半个身子，忍不住也敲了两下。',
          '井底的月亮裂成两半。北方传来门闩落地的声音。一枚小铃铛从水里浮起。',
        ], reward: 'bell', repeat: '北门开了。井里的钟，依旧比风慢一拍。',
      },
      'west-marker': {
        title: '擦去石碑上的苔', before: ['石碑上刻着「北」。旁边的花茎长得笔直，花面却一齐朝向地底。花蕊里存着一颗露珠。'],
        gift: 'moon-dew', insight: [1, '一只蜗牛正拖着银线，把那个字一点点改成「南」。'],
      },
      'test-npc': {
        title: '追上提灯的身影', actor: 'traveller',
        before: ['你抬手时，那人已经站在下一株树下。两株树间的湿泥地上，只有你自己的脚印。'],
        gift: 'red-apple', repeat: '树间的提灯又远了一些。',
      },
    },
  },
  {
    intro: ['门外是大雪。屋檐下挂着一排冻硬的袜子，每一只都绣着名字。最小的那只被人剪掉了脚尖。',
      ['traveller', '好香。有人在烤面包。']],
    path: ['bakery', 'guardian', 'lamp', 'winter', 'door'],
    monster: ['puppet', '敲窗的木偶', '橱窗里的木偶模仿你敲门，玻璃上开出蛛网一样的冰花。'],
    events: {
      bakery: {
        title: '敲面包铺的窗', before: [
          '店主把隔夜面包扔进火炉。「又来讨吃的？走远点！」屋里有人学着细细的嗓音叫卖火柴，引来一阵笑声。',
          '台阶上散着几根湿火柴。你拾起一只冻得硬邦邦的小鞋。雪地里，单脚的印子一直通向街心。',
        ], gift: 'ashes', repeat: '火炉里最后一条面包也烧焦了。',
      },
      guardian: {
        title: '把小鞋送还给她', actor: 'guardian', fight: 'guardian',
        before: [['traveller', '等等！你丢了……'],
          '一个庞大的老妇人从女孩身后站起来。她的披肩铺满整条街，像护雏的鸟一样，挡在你们中间。',
          ['guardian', '别再走近了。你们总要拿走她一点什么。']],
        after: [['girl', '等一下！那是我的鞋。你看，他一直用手捂着它呢。'],
          '小女孩主动走过来，挨着你的袖口。披肩立刻瘪了，雪上连一道折痕也没留下。',
          ['girl', '我可以牵一下你的手吗？就牵到路灯那里。我今天一盒也没卖掉。干的还剩四根。'],
          ['traveller', '可以。要是灯亮了，也可以再走一段。']],
        joins: 'girl', repeat: '雪里只剩下两串小脚印。',
      },
      lamp: {
        title: '和她一起点灯', before: [
          ['girl', '第一根，给迷路的猫。第二根，给猫的影子。瞧，它有两条尾巴了！'],
          '第一根火柴点着了灯芯，第二根照亮灯座下的铁皮小猫。她笑得弯下了腰。盒里还剩两根。',
          ['girl', '祖母还在的时候，会把面包心抠给我。后来她饿死了。我只好每天想一个很大很大的她，谁也推不开。'],
          '一扇扇窗先后熄灭。风把路灯吹向你们，灯影里有一双没有尽头的手。',
        ], gift: 'candle', repeat: '铁皮小猫望着熄灭的灯。',
      },
      winter: {
        title: '挡在冬夜前面', actor: 'winter', fight: 'winter',
        before: [['winter', '把手松开。一个人跑，暖和得快。'],
          '你把她的手塞进自己的口袋。她划亮第三根火柴，引你看清风从哪里来。', ['traveller', '躲到我身后！']],
        after: ['黑夜退到屋角。她张开手，数了两次。只剩最后一根了，火柴头还是干的。',
          ['girl', '前面那扇门就是我的家。走慢一点，好不好？']],
        reward: 'frost', repeat: '风声止住了。天边仍不见晨光。',
      },
      door: {
        title: '陪她走到家门口', before: [
          '她安静地坐在门前的雪地里，把最后一根没点燃的火柴塞进你的手套。',
          ['girl', '你也会有看不清路的时候吧。到那时再用。'],
          ['girl', '今天……是不是有人愿意陪我回家了？'],
          ['traveller', '嗯。我就在这儿。'],
          '你一遍遍地敲门，直到天亮。她的呼吸停了。你为她系紧鞋带，把两只鞋尖并在一起，朝向家门。',
          '盒子里那根火柴始终没有点燃。你把它缝进斗篷的内衬。'],
        leaves: 'girl', repeat: '你又陪她坐了一会儿。',
      },
      sled: { title: '扶起雪橇', before: ['雪橇底下画着一只双尾猫。旁边有两排歪歪扭扭的字。「等它活了，我们就坐它去看海。」'], gift: 'gold-apple' },
    },
  },
  {
    intro: ['雪停在林子外面。树干上的告示写着「每户每日交木料二十捆」。下面用小得多的字添了一行，「少一捆，挨一下」。'],
    path: ['straw','wood','brick','wolf'],
    monster: ['forest-path', '戴项圈的迷途者', '树杈上挂满空项圈。最底下那一只还在缓慢地喘气。'],
    events: {
      straw: {
        title: '打开草屋的三道闩', actor: 'pigs', trial: 'straw',
        before: [['pigs', '大姐说，关好门，狼就只能带走外面的人。别怪我们。'],
          '门在背后锁死。每扳下一根横闩，紧挨着它的闩也会翻转。'],
        after: ['夹板砸在你刚站过的地方。你拉出压在下面的纸条。上面记着被她们拦住的旅人的名字。'], gift: 'straw-heart',
      },
      wood: {
        title: '找出木屋的真路', trial: 'wood', actor: 'pigs',
        before: [['pigs', '二姐说，门上的箭头从来不骗人。你往箭头那边走就行。'], '箭头刚刷过。门槛上只有出门的脚印磨掉了漆。'],
        after: ['你摸着磨损的门槛绕回屋后。在每条假道的尽头，都挂着一副刻了狼印的脚铐。'], gift: 'fang',
      },
      brick: {
        title: '闯过砖屋的长廊', trial: 'brick', actor: 'pigs',
        before: [['pigs', '小妹的差事是追到你。要是让你跑了，今晚就轮到她被追。'], '砖地震动起来。身后的脚步越来越近。'],
        after: ['你撞开门，把追得气喘吁吁的小妹也拽了出来。她立刻甩开你的手。', ['pigs', '他还活着。你听，他在数我们交上去的木头。']], gift: 'brick',
      },
      wolf: {
        title: '斩断狼的役契', fight: 'wolf', actor: 'wolf',
        before: [['wolf', '躲、骗、追。你瞧，我把三只只会哭的小猪教得多好。'],
          '它拉动锁链，三座房屋同时向它倾斜。姐妹们的手腕有一圈旧伤，刚好合上那道铁。',
          ['traveller', '把锁打开。她们已经替你做得够多了。']],
        after: ['狼败走了。三姐妹扯断了拴住屋子的锁链。她们把被困的旅人放出去，却迟迟不敢向他们开口。',
          ['pigs', '我们也伤过人。你不怕我们明天又把你关起来吗？']],
        options: [
          {label: '邀请三姐妹同行', flag: 'pigs-together', ally: 'pigs', reply: [['pigs', '钥匙放在你那儿。我们先陪你走到海边试试。']]},
          {label: '留下钥匙，各走各的', flag:'pigs-home', reply: ['小妹把三扇门全卸了。大姐和二姐拿木料去补被毁的桥。']},
        ], repeat: '役契散成了铺满林地的碎纸。',
      },
      chain: {title:'翻看断开的铁环', before:['铁环内侧刻着三个人的身高。每长高一寸，狼就把锁链再收短半寸。'],gift:'tin-heart'},
    },
  },
  {
    intro: ['从枝头落下的小石子，在海面上跳了五下。第六下，它被一张嘴接住了。'],
    path: ['jingwei','greed'],
    monster: ['seamstress','礁上的缝声鸦','礁缝里，一只衔着潮声的乌鸦忽然张开翅膀。'],
    events: {
      jingwei: {
        title: '接住精卫的石子', actor: 'jingwei', before: [
          ['jingwei','劳驾，往左让两步。我要落在那块石头上。……石头呢？'],
          '她来回飞了三趟，海边那堆圆石却越来越小。湿沙上有一串拖向迷宫深处的齿印。',
          ['traveller','我去找。你收集这么多石头，想做什么？'],['jingwei','填海呀。你看，这一小片已经能站下一只脚了。']],
        repeat: '精卫又从远山衔回了一颗石子。',
      },
      drift: {title:'捞起蜡封的漂流瓶',before:[
        '纸卷上写着一位母亲给女儿的信。「你上回寄回来的那颗石头，我替你种在窗前了。你回来看看吧，今年已经长成了小山。」',
        '瓶塞上落下一根细细的羽毛。你把信重新封好，放在精卫能看见的礁石上。'],gift:'hourglass'},
      stones: {title:'封住藏石的暗沟',before:['你挪动一块礁石，把两颗圆石推回海边。暗沟深处传来牙齿咬空的声音。裂口女只剩一颗投石。'],gift:'dove'},
      greed: {
        title: '索回被偷的石头', actor:'greed', fight:'greed', before:[
          '礁石上有张很宽的笑脸。她怀里堆着玻璃、贝壳、断梳和腐烂的梨。她每吞下一样东西，嘴角就更宽一点。',
          ['greed','她一趟一趟地衔，衔到最后，全扔进海里！多可惜。'],['traveller','那你把它们藏起来做什么？'],
          ['greed','做什么？我想要。连你口袋里那点响声，我也想要。']],
        after:['最后一颗圆石从裂口女的指缝里滚了出来。精卫叼起它，扔入海中。扑通。',
          ['jingwei','退潮了。从那条白线下去，拦你的会是美人鱼。'],
          '她又飞向远山。潮水一次次盖过那块只够一只脚站立的地方。'],
        reward:'feather',repeat:'水面浮着一把断梳。',
      },
      nest:{title:'听石缝里的回声',before:['潮水在空巢里学鸟叫。你拾起一颗裹在绒毛里的糖。'],gift:'star-sugar',insight:[5,'退潮时，每一条死路的尽头都指向同一块礁石。']},
    },
  },
  {
    intro:['你沿退去的潮线往下走。吊灯里游着成群的小鱼，王宫的钟每逢满潮就敲一次。'],
    path:['letter','statue','mermaid','chest'],
    monster:['shadow','殿中的倒影','空王座上，水草扎成了你的样子。'],
    events:{
      letter:{title:'摊开泡皱的信',before:['「给将要赴约的殿下。请把船停在浮标外。我生来就是海的奴隶，越过白线，它会听见我的心跳。」',
        '纸背画了两条并肩的小鱼。有一条长着王冠。'],gift:'ashes'},
      statue:{title:'读王子像的铭文',before:['「王子殁于无风之夜。」铜像手里还握着半截缆绳。',
        '一只海螺里留着当夜的声音。「爱上海面的人，是罪。」话音落下，平静的海水直立起来，合在小船上方。',
        ['mermaid','我等了一夜的命令。它让我守住门，我就一直守到现在。']],gift:'dream-water'},
      mermaid:{title:'请求美人鱼让路',actor:'mermaid',fight:'mermaid',before:[
        ['mermaid','我每天把他的船拼好，第二天潮水又把它拆开。只要我够听话，也许有一天，海会把他还给我。'],
        '大海开口了。「不许任何人通过。」她抬起双手，冻住了阶梯。'],
        after:['大海又命令她站起来。她向前游了半步，停下了。', ['mermaid','我还爱他。我永远会想他。可我有什么罪呢？'],
          '这一次，她背向你，迎着巨浪唱歌。海命令她住口。她把歌唱完了。', ['mermaid','去拿那只箱子里的东西。别等它准许。']],
        reward:'coral',repeat:'那首歌仍在穿过一道道潮墙。'},
      chest:{title:'开启海底宝箱',before:['箱底躺着一把白瓷钥匙。系在钥匙上的铜牌写着「替走到尽头的人，留一扇能从里面打开的门」。','你把钥匙穿在弦月扣下。箱盖映出一片红叶。'],repeat:'王宫的钟还在响。'},
      pearl:{title:'拨开合拢的蚌壳',before:['一颗珍珠里，王子正笨拙地学着一首没有歌词的歌。'],gift:'gold-apple'},
    },
  },
  {
    intro:['红叶铺成方方正正的小路。每一株树都修到同样高。路旁的牌子写着「这里从来没有人走失」。'],
    path:['red','fence','hunter','choice'],
    monster:['hound','看守路口的糖果猎犬','一只衔着篮子的猎犬挡住了去路。它对着你发出的，竟是哨声。'],
    events:{
      red:{title:'和树下的女孩说话',actor:'red',before:[
        '女孩看着你的鞋，像在判断你会在哪一步停下来。你就停在了离她三步远的地方。',
        ['red','新来的人，要先去登记。他不让我跟你说话。'],['traveller','你想去哪里？'],
        '她指了指东边挂着红丝带的树。那儿离她不过十几步。'],
        repeat:'她又看了一眼东边。'},
      ribbon:{title:'解开红丝带',needs:'red',before:['你把红丝带解下来，放在她够得着的树枝上。没有替她系好。过了很久，她自己打了一个歪歪扭扭的结。',['red','我以前没打过结。谢谢。']],gift:'cake'},
      fence:{title:'检查路上的栅栏',before:['门闩装在外面。告示上列着出行时刻、可去的地方和可以说话的人。最后一行刚添上「禁止独自做决定」。',
        ['hunter','小孩子哪懂得什么是危险？每一条规矩都是我救过她一次的证明。'],
        '你从木缝望向林间空地。猎人正在把最后一条小路封起来。'],gift:'cloak'},
      hunter:{title:'让猎人交出门闩',actor:'hunter',fight:'hunter',before:[
        ['hunter','她从来不吵着出去。我把什么都给她备好了，外面有什么值得她去的？'],
        ['traveller','你问过她吗？'],['hunter','她今天要是说想去，明天就会说不想回来。让开。']],
        after:['道路上的白线一根根断开。猎人跌坐在沿路的界桩旁，再也合不上那扇门。',
          ['red','该走了？……以前他总会告诉我下一步做什么。'], '她的脸上看不出高兴，也看不出难过。她把脚放到界线外，又收了回来。'],
        reward:'thorn',repeat:'门闩已经落在草里。'},
      choice:{title:'在岔路口等她',actor:'red',before:[['red','我不太习惯有人等我。外面……真的有那么多路吗？']],
        options:[
          {label:'一起去看看',needs:'helped',flag:'red-together',ally:'red',reply:[['red','我能跟你一起走吗？我想亲眼看看，他不知道的那些地方。'],'她每走几步就停下来回头确认。你也放慢了脚步。']},
          {label:'把地图留给她',flag:'red-alone',reply:['她沿着第一条上坡路走了。走到看不见你的地方，才把地图翻过来。她决定自己挑一条。']},
          {label:'陪她把家门改好再走',flag:'red-home',reply:['你们把门闩换到里面。傍晚，她亲手打开门，坐在门槛上看完了日落。']},
        ], repeat:'这里的脚印，从今天开始有了许多方向。'},
      basket:{title:'看看树桩上的篮子',before:['十二份包得一模一样的午饭。篮底压着一张小纸片。「其实我不爱吃葡萄干。」'],gift:'gold-apple'},
    },
  },
  {
    intro:['林子尽头有一面等人高的积水。你走了进去。街上的人们都记得昨天的雨，却没人能说出这条街的名字。'],
    path:['alice','past','future','faceless'],
    monster:['hare','追赶秒针的兔子','一只兔子正追着自己的昨天。它坚信是你偷走了一分钟。'],
    events:{
      alice:{title:'询问爱丽丝',actor:'alice',before:[
        ['alice','走慢点。你刚才已经向我问过路了。'],['traveller','我才刚到呀。你认识我？'],
        '她写下几个字。纸上只留下凹痕。她知道答案，可每次试图说出那件事，声音就会从世界上消失。',
        ['alice','我能陪你去看两面镜子。第一面在忘街，第二面在倒转的钟楼。最后一步，只有你能走。']],
        joins:'alice',repeat:'街边的名牌空着。'},
      past:{title:'看向昨日之镜',before:['镜中的你正在旧井旁醒来。镜中的你说，在那之前，你们曾一起在井边生活过一百年。',
        ['traveller','可我连来花园之前的早晨都想不起来。'],['alice','仔细看他的手。']],
        insight:[6,'镜中人的月亮扣在左手。你明明记得醒来时右手沉甸甸的。'],gift:'map'},
      future:{title:'听倒转的钟声',before:['先听见碎裂声，钟楼的窗才开始摇晃。右边的镜子里，另一个你抱着面包，走在一条从未下过雪的街上。',
        ['traveller','如果我那晚更早一点去……'],['alice','他也有自己的记忆。你愿意拿你的和他换吗？']],
        options:[
          {label:'留住雪夜的记忆',flag:'remember',reply:['你握住斗篷内衬里那根小小的火柴。镜面慢慢平复。']},
          {label:'问问镜中的他',flag:'ask',reply:['「那样我就得忘记自己了。」他也紧紧抓着自己的衣角。你朝他点了点头。']},
        ],reward:'glass'},
      faceless:{title:'穿过镜之宫殿',actor:'faceless',fight:'faceless',before:[
        '镜墙间走出一个没有脸的人。它在你面前停住，长出了你的眼睛。',
        ['faceless','这座城有了第一对相互矛盾的倒影，才有了我。旅人，你缺少一段来历。我必须先把你修补完整。'],
        ['traveller','要是我也有一段不想被换掉的过去呢？']],
        after:[['faceless','我无法替你选出一张正确的脸。也许这个权利，一直都在你那里。'],
          '它退到门边，继续看守那些各自记得不同人生的镜子。',
          ['traveller','我想知道我忘了什么。即使想起来会很难受。'],['alice','那么，去吧。我要留在这儿，替你记住问路的那一天。']],
        leaves:'alice',repeat:'镜前的守护者向你欠了欠身。'},
      reflection:{title:'接住倒悬的茶杯',before:['你伸手去接。杯子却向天上落去。',
        '杯底的字在水面映出来。「致明天的爱丽丝。今天我没能说出口。要是明天也说不出来，至少请给他倒杯茶。」'],gift:'mirror-shard'},
      tea:{title:'喝一口尚未斟下的茶',before:['你的舌尖先尝到了甜味，糖块才慢悠悠地从杯中升起。'],gift:'star-sugar'},
    },
  },
  {
    intro:['门的另一边，没有风。白色的帘子落在一排床之间。有人念着一个很熟悉的名字，念到第三遍，你才应了一声。'],
    path:['wrist','record','lock','kane'],
    events:{
      wrist:{title:'认出手腕上的名字',before:['腕带松了一圈，最小一格也扣不紧。儿科。八岁。姓名那一行，是你在练习本上写过无数次的三个字。',
        ['traveller','妈妈说，等我出院，我们就去看海。我怎么会把她也忘了？']],gift:'dream-water'},
      record:{title:'翻开床尾的病历',before:['这一次，墨迹没有消失。记录里写着癌症、化疗、一次次复查。你想起了掉在枕头上的头发，想起妈妈偷偷靠在走廊的墙上睡觉。',
        '那些夜里，侵蚀你身体的病在这里也有了名字。凯恩。它把病床后的房门越关越紧。',
        ['traveller','我很怕。我还想回去。两件事都是真的。']],gift:'gold-apple'},
      lock:{title:'用白瓷钥匙打开尽头的门',needs:'chest',before:['白瓷钥匙插入门锁。潮水的歌声从钥匙孔里流出来，随即归于寂静。',
        '你解开衣领的线脚。那根小小的火柴安稳地躺在手里。黑暗彻底降临时，它才派得上用场。'],gift:'candle'},
      kane:{title:'迎战死神凯恩',actor:'kane',fight:'kane',needs:'door',before:[
        ['kane','我认得你每一次忍住的哭声。你睡着的时候，我在你身体里又长大了一点。'],
        ['traveller','我也认得你。每次闭上眼，你都比上一次离我更近。'],
        ['kane','那么，这回就别睁眼了。'],['traveller','我要回家。']],
        after:['凯恩的影子从你身体里一寸寸剥落。它缩成纸上的一个墨点，终于被晨光晒干了。',
          '你睁开眼。妈妈的额头抵着床边，手还握着你的手。你轻轻捏了她一下。她醒了，也捏了你一下。',
          '许多个季节过去，最后一次复查结束。医生笑着合上病历。「癌症已经治愈了。去吧，去过你自己的生活。」',
          '你们终于去了海边。海风把纸吹得沙沙作响。你画了一只衔石的鸟，又给一只猫添上第二条尾巴。']},
      window:{title:'推开病房的窗',before:['窗台上有一道被谁刻下来的身高线。这一次你踮起脚，终于够到了。'],gift:'star-sugar',insight:[10,'窗玻璃另一面，一个系歪蝴蝶结的女孩向你挥了挥手。']},
    },
  },
];

export function eventFor(chapter: number, id: string): Encounter {
  const tale = tales[chapter];
  if (id === 'rest') return {title:'在灯下休息',before:['你靠在灯柱下，听着灯芯轻轻跳动。体力与魔力已恢复。']};
  if (id === 'foe' && tale.monster) {
    const [fight,title,text] = tale.monster;
    return {title, fight, before:[text], gift:'gold-apple', after:['它留下一只包在锡纸里的金苹果。']};
  }
  return tale.events[id];
}
