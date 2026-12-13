import { chime } from '../audio';
import '../houses.css';

type Trial = {
  stage: HTMLElement;
  say: (text: string) => void;
  fail: (text: string) => void;
  win: () => void;
};

const positions = ['left', 'middle', 'right'];
const labels = ['左', '中', '右'];

function control(action: string, title: string, play: () => void) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = action;
  button.textContent = title;
  button.addEventListener('click', play);
  return button;
}

function straw({ stage, say, fail, win }: Trial) {
  const initial = [true, false, true];
  let locked = [...initial];
  let moves = 0;
  const limit = 5;
  const buttons = positions.map((position, i) => control(position, '', () => {
    locked = locked.map((closed, j) => Math.abs(i - j) <= 1 ? !closed : closed);
    moves++;
    if (!locked.some(Boolean)) {
      win();
      return;
    }
    if (moves === limit) {
      locked = [...initial];
      moves = 0;
      fail('夹板落下，擦伤了你。门闩复位了，试试从两侧下手。');
    } else {
      chime('page');
      say('横闩响了一声。夹板还能撑 ' + (limit - moves) + ' 次。');
    }
    draw();
  }));

  function draw() {
    buttons.forEach((button, i) => {
      button.dataset.locked = String(locked[i]);
      button.textContent = labels[i] + '闩 · ' + (locked[i] ? '锁住' : '已开');
    });
  }

  say('夹板还能撑 ' + limit + ' 次。三道闩都要打开。');
  stage.append(...buttons);
  draw();
}

function wood({ stage, say, fail, win }: Trial) {
  const exits = [1, 0, 2];
  const marks = [
    ['朱漆箭头', '门槛磨白', '门缝结网'],
    ['脚印向外', '朱漆箭头', '积灰很厚'],
    ['地上有钉', '朱漆箭头', '深浅鞋印'],
  ];
  let room = 0;
  const buttons = positions.map((position, i) => control(position, '', () => {
    if (exits[room] !== i) {
      room = 0;
      fail('脚铐擦破了脚踝。你跌回第一间，留心走过很多人的门。');
    } else {
      room++;
      if (room === exits.length) {
        win();
        return;
      }
      chime('page');
      say('穿过第 ' + room + ' 间。第二道影子也跟了过来。');
    }
    draw();
  }));

  function draw() {
    buttons.forEach((button, i) => {
      const mark = marks[room][i];
      button.dataset.arrow = String(mark === '朱漆箭头');
      button.textContent = labels[i] + '门 · ' + mark;
    });
  }
  stage.append(...buttons);
  say('第一间，门上的漆还没干。');
  draw();
}

const hallway = [
  '..#..E.',
  '.###..#',
  '.......',
  '#.####.',
  '.S...P.',
];
const width = hallway[0].length;
const floor = hallway.join('');
const directions = [
  { name: 'left', arrow: '←', delta: -1 },
  { name: 'up', arrow: '↑', delta: -width },
  { name: 'down', arrow: '↓', delta: width },
  { name: 'right', arrow: '→', delta: 1 },
];

function canStep(from: number, to: number) {
  return to >= 0 && to < floor.length && floor[to] !== '#'
    && Math.abs(from % width - to % width) <= 1;
}

// Search from the traveller. Each cell records the next step towards them.
function pursue(from: number, target: number) {
  const queue = [target];
  const next = new Map([[target, target]]);
  for (const cell of queue) {
    if (cell === from) return next.get(from)!;
    for (const { delta } of directions) {
      const other = cell + delta;
      if (next.has(other) || !canStep(cell, other)) continue;
      next.set(other, cell);
      queue.push(other);
    }
  }
  return from;
}

function brick({ stage, say, fail, win }: Trial) {
  const grid = document.createElement('div');
  grid.className = 'house-grid';
  const squares = Array.from(floor, () => document.createElement('span'));
  grid.append(...squares);
  const start = floor.indexOf('S');
  const pursuer = floor.indexOf('P');
  let player = start;
  let hunter = pursuer;

  function draw() {
    squares.forEach((square, i) => {
      let kind = '';
      if (i === player) kind = '旅';
      else if (i === hunter) kind = '追';
      else if (floor[i] === 'E') kind = '门';
      square.textContent = kind;
      square.dataset.cell = kind || floor[i];
    });
  }

  function step(delta: number) {
    const destination = player + delta;
    if (!canStep(player, destination)) {
      say('前面是砖墙。换个方向，脚步声也停着。');
      return;
    }
    player = destination;
    if (floor[player] === 'E') {
      win();
      return;
    }
    hunter = pursue(hunter, player);
    if (hunter === player) {
      player = start;
      hunter = pursuer;
      fail('她抓住了你的衣领。挣开时你受了伤，再从走廊左侧试试。');
    } else {
      chime('page');
      say('穿过中间的长廊，往右上角的门跑。');
    }
    draw();
  }

  const keys = directions.map(({ name, arrow, delta }) => control(name, arrow, () => step(delta)));
  stage.append(grid, ...keys);
  stage.closest('dialog')!.addEventListener('keydown', event => {
    const move = directions.find(direction => event.key.toLowerCase() === 'arrow' + direction.name);
    if (!move) return;
    event.preventDefault();
    if (!event.repeat) step(move.delta);
  });
  say('方向键或下方箭头移动。砖墙挡路，门在右上方。');
  draw();
}

const houses = {
  straw: { name: '草屋', title: '一扣牵两扣', hint: '扳动一道闩，它和紧挨着的闩都会翻转。', start: straw },
  wood: { name: '木屋', title: '出门的脚印', hint: '连过三间木屋，看门槛上的痕迹，别轻信箭头。', start: wood },
  brick: { name: '砖屋', title: '身后的脚步', hint: '你是「旅」。你走一步，「追」也走一步。抢先抵达「门」。', start: brick },
};

export function houseTrial(id: string, penalty: () => void): Promise<boolean> {
  if (id !== 'straw' && id !== 'wood' && id !== 'brick') return Promise.resolve(false);
  const house = houses[id];
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.id = 'house-trial';
    dialog.dataset.house = id;
    dialog.setAttribute('aria-labelledby', 'trial-heading');
    const name = document.createElement('small');
    name.textContent = '狼之森林  ◇  ' + house.name;
    const title = document.createElement('h2');
    title.textContent = house.title;
    title.id = 'trial-heading';
    const hint = document.createElement('p');
    hint.textContent = house.hint;
    const stage = document.createElement('div');
    stage.className = 'house-stage';
    const message = document.createElement('p');
    message.setAttribute('role', 'status');
    const leave = control('leave', '暂离房屋', () => dialog.close());
    dialog.append(name, title, hint, stage, message, leave);
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'won');
    }, { once: true });

    house.start({
      stage,
      say(text) {
        message.textContent = text;
        message.classList.remove('injury');
      },
      fail(text) {
        penalty();
        chime('trap');
        message.textContent = text;
        message.classList.add('injury');
      },
      win() {
        chime('win');
        dialog.close('won');
      },
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}
