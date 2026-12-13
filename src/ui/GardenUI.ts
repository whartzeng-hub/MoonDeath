import { imageUrl } from '../data/media';
import { settings, updateSettings, chime } from '../audio';
import { actorArt, characters, illustrations, iconFile } from '../data/actors';
import { items } from '../combat/items';
import { eventFor, tales, type Line } from '../data/tales';
import { regions } from '../data/map-assets';
import { available, done, gear, goal, statsFor, useSupply, type Progress } from '../story/progress';
import { writeSave } from '../save';
import '../journey.css';

const byId = (id: string) => document.getElementById(id)!;
function button(label: string, action: () => void, id = '') {
  const el = document.createElement('button');
  el.textContent = label;
  el.type = 'button';
  if (id) el.id = id;
  el.onclick = action;
  return el;
}

export function settingsPage(dialog: HTMLDialogElement, back = () => dialog.close()) {
  dialog.innerHTML = `<h2>操作与设置</h2>
    <p>方向键或 WASD 移动，也可点击地面。点击左上方的金色目标可沿路前往。靠近后按 E 或点击提示互动。按 Esc 或 M 开关手记。</p>
    <p>战斗中普攻与防御可恢复魔力。按 Tab 选择，回车确认。探索时可从手记休整，切换装备或使用补给。剧情节点会自动保存，手动存档独立保留。</p>
    <label>音乐 <input id="music" type="range" value="${settings.music}"></label>
    <label>音效 <input id="effects" type="range" value="${settings.effects}"></label>
    <label>动态效果 <input id="motion" type="checkbox" ${settings.motion ? 'checked' : ''}></label>`;
  for (const name of ['effects','music','motion'] as const) {
    const input = byId(name) as HTMLInputElement;
    input.oninput = () => {
      if (name === 'motion') settings.motion = input.checked;
      else settings[name] = input.valueAsNumber;
      updateSettings();
      if (name === 'effects') chime('page');
    };
  }
  dialog.append(button('返回', back, 'settings-close'));
}

function icon(id: string, label: string) {
  const img = new Image(32,32);
  img.src = imageUrl(iconFile(id));
  img.alt = '';
  const row = document.createElement('span');
  row.className = 'inventory-line';
  row.append(img,label);
  return row;
}

export class GardenUI {
  private abort = new AbortController();
  private readonly journal = byId('journal') as HTMLDialogElement;
  private readonly box = byId('conversation') as HTMLDialogElement;
  private hideTimer?: number;
  private destination?: string;
  private readonly run: Progress;
  private readonly actions: {
    interact:()=>void; walk:(id?:string)=>void; pause:()=>void; home:()=>void;
    rest:()=>void; practice:()=>void; capture:()=>void;
  };

  constructor(run: Progress, actions: GardenUI['actions']) {
    this.run = run;
    this.actions = actions;
    const opts = {signal:this.abort.signal};
    const [,name,chapter] = regions[run.chapter];
    document.querySelector('.location h2')!.textContent = name;
    document.querySelector('.location .eyebrow')!.textContent = chapter;
    byId('hud').hidden = false;
    byId('open-menu').addEventListener('click', () => this.open(),opts);
    byId('objective').addEventListener('click', () => actions.walk(),opts);
    for (const id of ['touch-interact','interaction-prompt']) {
      byId(id).addEventListener('click', actions.interact,opts);
    }
    this.box.addEventListener('cancel', e => e.preventDefault(),opts);
    this.journal.addEventListener('close', () => {
      // The close event is queued. A fresh direction key may already be held.
      // Movement was stopped when the journal opened.
      if (this.destination) actions.walk(this.destination);
      this.destination = undefined;
    },opts);
    document.addEventListener('keydown', e => {
      if (e.repeat || byId('hud').hidden || document.querySelector('#house-trial[open]')) return;
      if (this.box.open) {
        if (e.code === 'KeyE' || e.code === 'Space') {
          e.preventDefault();
          document.getElementById('advance-text')?.click();
        }
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyM') {
        e.preventDefault();
        if (this.journal.open) this.journal.close();
        else this.open();
      } else if (e.code === 'KeyE' && !this.journal.open) actions.interact();
    },opts);
    this.refresh();
  }

  get paused() { return this.box.open || this.journal.open || byId('hud').hidden; }
  refresh() {
    const r = this.run;
    const stats = statsFor(r);
    const next = goal(r);
    const nextRegion = regions[r.chapter+1];
    byId('objective').textContent = next ? '✦  ' + eventFor(r.chapter,next).title :
      (nextRegion ? '✦  前往' + nextRegion[1] + '  ·  单程' : '长夜尽头');
    byId('objective').dataset.goal = next ?? 'exit';
    let matches = '';
    if (r.allies.includes('girl')) {
      const count = done(r,'winter') ? 1 : done(r,'lamp') ? 2 : 4;
      matches = ' · 火柴 ' + 'Ⅰ'.repeat(count);
    } else if (r.lastMatch) matches = ' · 火柴 Ⅰ';
    byId('vitals').textContent = `HP ${r.journey.hp}/${stats.maxHp}   MP ${r.journey.mp}/${stats.maxMp}   认知 ${r.observations.length}${matches}`;
  }

  prompt(id?: string) {
    const el = byId('interaction-prompt');
    el.hidden = !id;
    el.dataset.event = id ?? '';
    (byId('touch-interact') as HTMLButtonElement).disabled = !id;
    if (id) el.querySelector('span')!.textContent = eventFor(this.run.chapter,id).title;
  }

  toast(text: string) {
    const el = byId('toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => { el.hidden = true; },2300);
  }

  async say(lines: Line[], labels: string[] = []): Promise<number> {
    this.actions.pause();
    byId('toast').hidden = true;
    this.box.showModal();
    const art = byId('portrait') as HTMLImageElement;
    let answer = 0;
    for (const [index,line] of lines.entries()) {
      const [person,words] = typeof line === 'string' ? ['',line] : line;
      art.hidden = !person;
      if (person) {
        let path=actorArt[person].portrait;
        if (person==='traveller') {
          const id=this.run.look==='male'?'boy':'traveller';
          const face=/不记得|忘|很怕|换掉|就在这|一晚|更早/.test(words)?'quiet':/[！!]|怎么会/.test(words)?'startled':'';
          path=face?'assets/folio/'+id+'-'+face+'.png':'assets/portraits/'+id+'.png';
        }
        if (person==='alice' && words.includes('走慢点')) path='assets/folio/alice-smile.png';
        art.src=imageUrl(path);
      }
      byId('speaker').textContent = characters[person] ?? regions[this.run.chapter][1];
      byId('words').textContent = words;
      const options = index === lines.length-1 ? labels : [];
      answer = await new Promise<number>(resolve => {
        const buttons = (options.length ? options : ['继续  ›']).map((label,i) =>
          button(label,() => resolve(i),options.length ? 'answer-' + i : 'advance-text'));
        byId('answers').replaceChildren(...buttons);
        buttons[0].focus({preventScroll:true});
      });
      chime('page');
    }
    this.box.close();
    this.actions.pause();
    return answer;
  }

  private open() {
    this.actions.pause();
    this.overview();
    this.journal.showModal();
  }

  private overview() {
    const r = this.run;
    const stats = statsFor(r);
    this.journal.innerHTML = `<h2>旅人手记</h2>
      <p id="journey-resources"></p>
      <p>攻击 ${stats.attack}　防御 ${stats.defense}　速度 ${stats.speed}</p>
      <p>同行　${r.allies.map(id => characters[id]).join('、') || '独自旅行'}</p>
      <p id="loadout"></p><div id="keys"></div><div class="menu-grid"></div>
      <p role="status" id="save-status"></p>`;
    byId('journey-resources').textContent = byId('vitals').textContent;
    byId('loadout').textContent = '装备　' + [r.weapon,r.charm].map(id => gear[id]?.name).filter(Boolean).join('、');
    if (r.lastMatch) byId('keys').append(icon('last-match','最后一根火柴 · 未点燃'));
    if (done(r,'chest')) byId('keys').append(icon('key',done(r,'lock') ? '白瓷钥匙 · 已开门' : '白瓷钥匙'));
    const menu = this.journal.querySelector('.menu-grid')!;
    menu.append(
      button('继续旅途',()=>this.journal.close(),'close-journal'),
      button('背包与装备',()=>this.inventory(),'inventory'),
      button('见闻与支路',()=>this.notes(),'field-notes'),
      button('原地休整',()=>{ this.actions.rest(); this.overview(); byId('save-status').textContent='HP 与 MP 已恢复。'; },'garden-rest'),
      button('保存进度',()=>{
        this.actions.capture();
        const ok = writeSave(r);
        if (ok) chime('save');
        byId('save-status').textContent = ok ? '进度已保存。' : '浏览器无法保存，请检查本地存储。';
      },'save-game'),
      button('操作与设置',()=>settingsPage(this.journal,()=>this.overview()),'settings'),
      button('返回标题',this.actions.home,'return-title'),
    );
    if (r.chapter === 0) menu.append(button('战斗演练',()=>{ this.journal.close(); this.actions.practice(); },'start-battle'));
  }

  private notes() {
    const r = this.run;
    const tale = tales[r.chapter];
    const next = goal(r);
    this.journal.innerHTML = '<h2>见闻与支路</h2><p id="insight"></p><div class="field-list"></div><p>支路可点击寻路。跨过出口后无法折返，离开前可另存进度。</p>';
    const hint = tale.clue;
    byId('insight').textContent = '认知 ' + r.observations.length + '　' +
      (hint && hint[0] <= r.observations.length ? hint[1] : '继续调查，记起更多线索。');
    const list = this.journal.querySelector('.field-list')!;
    for (const id of [...Object.keys(tale.events), ...(tale.monster ? ['foe'] : [])]) {
      const known = done(r,id);
      const main = tale.path.includes(id);
      if (!known && ((main && id !== next) || ['drift','reflection'].includes(id) || !available(r,id))) continue;
      const prefix = known ? '✓' : main ? '✦' : id==='foe' ? '⚔' : '◇';
      const row = button(prefix + '　' + eventFor(r.chapter,id).title, () => {
        this.destination = id;
        this.journal.close();
      });
      row.disabled = known;
      row.dataset.destination = id;
      list.append(row);
    }
    this.journal.append(button('返回手记',()=>this.overview(),'back-journal'));
  }

  private inventory() {
    const r = this.run;
    this.journal.innerHTML = '<h2>背包与装备</h2><div class="inventory"></div><p id="used" role="status"></p>';
    const list = this.journal.querySelector('.inventory')!;
    for (const id of r.owned) {
      const piece = gear[id];
      const entry = button('',()=>{ r[piece.slot]=id; this.inventory(); chime('page'); });
      entry.dataset.equip = id;
      entry.disabled = r[piece.slot] === id;
      entry.append(icon(id==='feather' ? 'plume' : id,(entry.disabled ? '已装备 · ' : '') + piece.name + '　' + piece.detail));
      list.append(entry);
    }
    for (const item of items) {
      const count = r.journey.bag?.[item.id];
      if (!count) continue;
      const use = button('',()=>{
        const used = useSupply(r,item.id);
        if (used) chime('heal');
        this.refresh();
        this.inventory();
        byId('used').textContent = used ? '已使用' + item.name : '当前无需恢复。';
      });
      use.disabled = !item.hp && !item.mp || !!item.buff;
      use.dataset.item = item.id;
      use.append(icon(item.id, item.name + ' ×' + count + '　' + item.description + (use.disabled ? ' · 战斗中使用' : '')));
      list.append(use);
    }
    this.journal.append(button('返回手记',()=>this.overview(),'back-journal'));
  }

  end() {
    byId('hud').hidden = true;
    const end = byId('ending');
    const art = new URL(imageUrl(illustrations.ending), document.baseURI);
    end.style.setProperty('--dawn', 'url("' + art.href + '")');
    end.hidden = false;
    end.innerHTML = '<div><p>MoonDeath</p><h2>归途</h2><p>这一次，海很安静。</p><p id="afterword"></p><p id="epilogue"></p></div>';
    const parts = [done(this.run,'pigs-together') ? '三姐妹把一路的见闻写在了新门上。' : '林子里，通向三座房屋的桥已经修好。'];
    if (done(this.run,'red-together')) parts.push('小红帽第一次走在了队伍的最前面。');
    else if (done(this.run,'red-home')) parts.push('赤色森林里，有一扇从里面打开的门。');
    else parts.push('一张被翻了面的地图，添上了许多新路。');
    if (done(this.run,'ask')) parts.push('镜子那一边，另一个你也走到了海边。');
    else parts.push('你记得冬夜里，一只小小的手曾经牵过你。');
    byId('afterword').textContent = parts.join('');
    byId('epilogue').textContent = '全八章  ·  认知 ' + this.run.observations.length + '  ·  暗道 ' +
      ['reflection','drift'].filter(id=>done(this.run,id)).length + ' / 2';
    end.firstElementChild!.append(button('返回标题',this.actions.home,'end-home'));
    byId('end-home').focus({preventScroll:true});
  }

  destroy() {
    clearTimeout(this.hideTimer);
    this.abort.abort();
    this.journal.close();
    this.box.close();
    for (const id of ['toast','ending','hud','interaction-prompt']) byId(id).hidden = true;
  }
}
