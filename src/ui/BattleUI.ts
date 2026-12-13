import { meters } from './Vitals';
import { imageUrl } from '../data/media';
import { getEnemyAction, getSkillBlockReason, lockedMove, requiresMatch } from '../combat/battle';
import { categories, getItemBlockReason, items } from '../combat/items';
import { companions } from '../data/campaign-combat';
import { iconFile, actorArt } from '../data/actors';
import { settings } from '../audio';
import type { ActorId, BattleCommand, BattleEvent, BattleState, StatusId } from '../combat/types';

const statusSymbols: Record<StatusId, string> = { poison: '☣', fear: '!', freeze: '❄', sleep: '☾', burn: '♨', weak: '↓', slow: '◷', silence: '×', curse: '✧' };

/** Present the exact ordered rule events. The final state never jumps ahead of the animation. */
export class BattleUI {
  private readonly root = document.createElement('section');
  private readonly abort = new AbortController();
  private displayed: BattleState;
  private busy = true;
  private skillsOpen = false;
  private itemsOpen = false;

  constructor(
    state: BattleState,
    private readonly choose: (command: BattleCommand) => void,
    returnToGarden: () => void,
    private readonly feedback: (event: BattleEvent, shown: BattleState) => Promise<void> | void,
  ) {
    this.displayed = structuredClone(state);
    this.root.id = 'battle-ui';
    this.root.className = 'battle-ui';
    this.root.setAttribute('aria-label', '战斗演练');
    this.root.innerHTML = `
      <header class="battle-header"><div><p class="eyebrow">MOONLIT REHEARSAL</p><h1>月下演练</h1></div><div class="battle-turn" aria-live="polite"></div></header>
      <div class="fighter-card player-card" data-actor="player"></div>
      <div class="fighter-card enemy-card" data-actor="enemy"></div>
      <div class="battle-bottom">
        <div class="battle-controls"><p class="battle-prompt">请选择行动</p><div class="basic-actions">
          <button type="button" class="start-button" data-action="attack">普通攻击 <small>造成直接伤害</small></button>
          <button type="button" class="start-button" data-action="defend">防御 <small>直接伤害减半</small></button>
          <button type="button" class="start-button" data-action="skills">特殊技能 <small>查看次数与效果</small></button>
        </div><div class="skill-actions" hidden></div><p class="battle-help">Tab 选择 · Enter / 空格确认 · Esc 返回技能上一级</p></div>
        <aside class="battle-journal"><p class="eyebrow">战斗记录</p><ol class="battle-log" aria-live="polite"></ol></aside>
      </div>
      <section class="battle-result" hidden aria-label="战斗结果"><p class="eyebrow">REHEARSAL COMPLETE</p><h2></h2><p class="final-hp"></p><button type="button" class="start-button" id="return-garden">返回花园</button></section>`;
    if (state.combatants.player.maxMp) {
      this.root.setAttribute('aria-label', '正式战斗');
      this.root.querySelector('h1')!.textContent = state.combatants.enemy.name;
      this.root.querySelector('.battle-header .eyebrow')!.textContent = '月下旅程';
      this.root.querySelector('.battle-result .eyebrow')!.textContent = '战斗结束';
      if (state.combatants.enemy.traits?.includes('dark')) this.log('空灯罩护着最后一星火。打碎灯罩后，每逢第三轮剪刀双响，灯芯就会暴露。');
      if (state.combatants.enemy.traits?.includes('counter')) this.log('缝声鸦收拢双翼防御时，会以回针反击。');
      this.root.querySelector('[data-action="skills"] small')!.textContent = '查看 MP 与效果';
      const bag = document.createElement('button');
      bag.type = 'button'; bag.className = 'start-button'; bag.dataset.action = 'items'; bag.textContent = '道具';
      this.root.querySelector('.basic-actions')!.append(bag);
      bag.addEventListener('click', () => {
        if (this.busy) return;
        this.itemsOpen = true; this.renderControls();
        this.root.querySelector<HTMLButtonElement>('.skill-actions button:not(:disabled)')?.focus();
      }, {signal:this.abort.signal});
    }
    if (state.campaign) this.addCampaignPanel(state);
    for (const card of this.root.querySelectorAll('.fighter-card')) {
      card.innerHTML = '<h2></h2><p class="hp-label"></p><div class="hp-track" role="progressbar" aria-valuemin="0"><span class="hp-fill"></span></div><p class="status-list"></p><p class="fighter-uses"></p>';
    }
    if (state.campaign) this.root.querySelector('.player-card .hp-track')!.insertAdjacentHTML('afterend','<div class="meters"></div>');
    document.querySelector('#app')!.append(this.root);
    const options = { signal: this.abort.signal };
    this.root.querySelector('[data-action="attack"]')!.addEventListener('click', () => this.send('attack'), options);
    this.root.querySelector('[data-action="defend"]')!.addEventListener('click', () => this.send('defend'), options);
    this.root.querySelector('[data-action="skills"]')!.addEventListener('click', () => {
      if (!this.busy) { this.skillsOpen = true; this.renderControls(); this.root.querySelector<HTMLButtonElement>('.skill-actions button:not(:disabled)')?.focus(); }
    }, options);
    this.root.querySelector('#return-garden')!.addEventListener('click', returnToGarden, options);
    // Delegate once: rebuilding the skill menu must not retain detached button listeners.
    this.root.querySelector('.skill-actions')!.addEventListener('click', (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>('button');
      if (!button || button.disabled || this.busy) return;
      if (button.dataset.skillId) this.send('skill', button.dataset.skillId);
      else if (button.dataset.itemId) this.send('item', button.dataset.itemId);
      else this.closeMenu();
    }, options);
    document.addEventListener('keydown', (event) => {
      if (state.campaign && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
          !this.busy && !this.displayed.result && !this.skillsOpen && !this.itemsOpen) {
        const choices: Record<string, string> = {
          Digit1: 'attack', Digit2: 'defend', Digit3: 'skills', Digit4: 'items', KeyF: 'ignite',
        };
        const action = choices[event.code];
        if (action) {
          event.preventDefault();
          this.root.querySelector<HTMLButtonElement>(`[data-action="${action}"]:not([hidden])`)?.click();
        }
      }
      if ((event.code === 'Enter' || event.code === 'Space') && (event.repeat || this.busy)) event.preventDefault();
      if (event.code === 'Escape') {
        event.preventDefault();
        if (!this.busy && (this.skillsOpen || this.itemsOpen)) this.closeMenu();
      }
    }, options);
    this.render();
  }

  private addCampaignPanel(state: BattleState): void {
    this.root.classList.add('campaign');
    this.root.dataset.encounter = state.encounterId;
    this.root.querySelector('.battle-header')!.insertAdjacentHTML('afterend', `
      <div class="battle-intent">
        <p class="move-preview"></p><p class="phase-help"></p>
      </div>
      <div class="battle-allies"></div>
    `);
    const group = this.root.querySelector('.battle-allies')!;
    for (const id of state.campaign!.allies) {
      const ally = document.createElement('div');
      const detail = companions[id];
      ally.title = detail.effect;
      ally.dataset.ally = id;
      const image = document.createElement('img');
      image.src = imageUrl(actorArt[id].portrait);
      image.alt = '';
      ally.append(image, detail.name);
      group.append(ally);
      this.log(detail.name + ' · ' + detail.effect);
    }
    const actionBox = this.root.querySelector('.basic-actions')!;
    const hints: Record<string, string> = {
      attack: '恢复 1 MP', defend: '减伤一半 · 恢复 2 MP', skills: '消耗 MP', items: '使用背包物品',
    };
    for (const button of actionBox.querySelectorAll<HTMLButtonElement>('button')) {
      const label = button.querySelector('small') ?? document.createElement('small');
      label.textContent = hints[button.dataset.action!];
      button.append(label);
    }
    if (state.encounterId === 'kane') {
      const light = document.createElement('button');
      light.type = 'button';
      light.className = 'start-button';
      light.dataset.action = 'ignite';
      light.hidden = true;
      light.textContent = 'F　点燃最后一根火柴';
      light.prepend(this.itemIcon('last-match'));
      light.addEventListener('click', () => this.send('ignite'), { signal: this.abort.signal });
      actionBox.prepend(light);
    }
    this.root.querySelector('.battle-help')!.textContent = '1 攻击　2 防御　3 技能　4 道具　Esc 返回';
  }

  private itemIcon(id: string): HTMLImageElement {
    const icon = document.createElement('img');
    icon.src = imageUrl(iconFile(id));
    icon.alt = '';
    return icon;
  }

  private closeMenu(): void {
    const opener = this.itemsOpen ? 'items' : 'skills';
    this.itemsOpen = false; this.skillsOpen = false; this.renderControls();
    this.root.querySelector<HTMLButtonElement>(`[data-action="${opener}"]`)?.focus();
  }

  private send(action: BattleCommand['action'], skillId?: string): void {
    if (this.busy || this.displayed.result) return;
    this.busy = true;
    this.skillsOpen = false; this.itemsOpen = false;
    this.renderControls();
    const base = { actor: 'player' as const, actionSequence: this.displayed.actionSequence };
    if (action === 'item') this.choose({ ...base, action, itemId: skillId! });
    else this.choose(action === 'skill' ? { ...base, action, skillId: skillId! } : { ...base, action });
  }

  async play(events: BattleEvent[], finalState: BattleState): Promise<void> {
    this.busy = true;
    this.renderControls();
    let manaRecovery: { actor: ActorId; before: number; skillName: string } | undefined;
    for (const event of events) {
      if (this.abort.signal.aborted) return;
      if (event.type === 'action') {
        const skill = event.action === 'skill' ? this.displayed.skills.find(entry => entry.id === event.skillId) : undefined;
        manaRecovery = skill?.mana ? { actor: event.actor, before: this.displayed.combatants[event.actor].mp, skillName: skill.name } : undefined;
      }
      this.present(event);
      if (event.type === 'mp' && manaRecovery?.actor === event.actor && event.after >= event.before) {
        const delta = event.after - manaRecovery.before;
        this.log(`${manaRecovery.skillName}：${delta > 0 ? '+' : ''}${delta} MP（净变化，${manaRecovery.before} → ${event.after}）`);
        manaRecovery = undefined;
      }
      if (event.type === 'ignite') this.root.classList.add('soul-scene');
      await this.feedback(event, this.displayed);
      if (event.type === 'ignite') this.root.classList.remove('soul-scene');
    }
    if (this.abort.signal.aborted) return;
    this.displayed = structuredClone(finalState);
    this.busy = false;
    this.render();
    if (finalState.result) {
      const result = this.root.querySelector<HTMLElement>('.battle-result')!;
      result.hidden = false;
      result.querySelector('h2')!.textContent = finalState.result.outcome === 'victory' ? '胜利' : '失败';
      result.querySelector('.final-hp')!.textContent = Object.values(finalState.combatants).map((f) => `${f.name} ${f.hp} HP`).join(' · ');
      if (finalState.combatants.enemy.traits?.includes('dark')) {
        result.querySelector('.eyebrow')!.textContent = finalState.result.outcome === 'victory' ? '裁缝放下剪刀，将最后的暖光缝回了窗前。' : '窗后的灯暗了，花园还有一盏等你的灯。';
      }
      if (finalState.campaign) {
        const won = finalState.result.outcome === 'victory';
        result.querySelector('#return-garden')!.textContent = won ? '继续旅途' : '返回休整';
        if (!won) result.querySelector('.eyebrow')!.textContent = '战斗中的消耗已恢复';
        if (won && finalState.encounterId === 'guardian') {
          result.querySelector('h2')!.textContent = '围巾垂落';
          result.querySelector('.final-hp')!.textContent = '小女孩拉住了你的衣角。巨影松开双手，融进雪里。';
        }
      }
      this.root.querySelector<HTMLButtonElement>('#return-garden')!.focus();
    } else this.root.querySelector<HTMLButtonElement>('.basic-actions button:not([hidden]):not(:disabled)')?.focus({ preventScroll: true });
  }

  private present(event: BattleEvent): void {
    const name = (actor: ActorId) => this.displayed.combatants[actor].name;
    const skillName = (id: string) => this.displayed.skills.find((skill) => skill.id === id)!.name;
    const statusName = (id: StatusId) => this.displayed.statuses.find((status) => status.id === id)!.name;
    switch (event.type) {
      case 'companion': {
        const detail = companions[event.id];
        this.log(detail.name + ' · ' + detail.ability);
        if (!settings.motion) break;
        this.root.querySelector(`[data-ally="${event.id}"]`)?.animate(
          [{ filter: 'brightness(2.2)', transform: 'translateY(-6px)' }, { filter: 'brightness(1)', transform: 'none' }],
          { duration: 450 },
        );
        break;
      }
      case 'ignite':
        this.displayed.campaign!.lastMatch = false;
        this.displayed.campaign!.matchLit = true;
        this.log('最后一根火柴燃起。小女孩的灵魂为你驱散了黑暗。');
        break;
      case 'action':
        if (event.action === 'defend') this.displayed.combatants[event.actor].guarding = true;
        this.log(`${name(event.actor)}${event.action === 'defend' ? '采取防御' : `使用${event.action === 'skill' ? skillName(event.skillId!) : '普通攻击'}`}`);
        break;
      case 'enemy-action':
        this.root.querySelector('.battle-prompt')!.textContent = event.action === 'defend' ? `${name('enemy')}采取防御` : `${name('enemy')}对${name('player')}使用${event.action === 'skill' ? skillName(event.skillId!) : '普通攻击'}`;
        break;
      case 'damage':
        this.displayed.combatants[event.target].hp = event.hpAfter;
        this.log(`${name(event.target)}${event.source === 'poison' ? '中毒' : event.source === 'burn' ? '灼烧' : '受到伤害'}，损失 ${event.amount} HP（${event.hpBefore} → ${event.hpAfter}）`);
        break;
      case 'mp': this.displayed.combatants[event.actor].mp = event.after; this.log(`${name(event.actor)} MP ${event.before} → ${event.after}`); break;
      case 'heal': this.displayed.combatants[event.actor].hp = event.after; this.log(`${name(event.actor)}恢复 ${event.after - event.before} HP（${event.before} → ${event.after}）`); break;
      case 'notice': this.log(event.message); break;
      case 'item':
        this.displayed.bag[event.itemId] = event.remaining;
        this.log(`${items.find(i => i.id === event.itemId)!.name} · 消耗 1，余 ${event.remaining}`); break;
      case 'phase': {
        this.displayed.phase = event.phase;
        Object.assign(this.displayed.combatants.enemy, {hp:event.hp,maxHp:event.maxHp,guarding:false,statusTurns:{},buffs:{}});
        const stage = this.displayed.campaign?.phases[event.phase - 1];
        if (stage) {
          this.log(stage.name + ' · ' + stage.hint);
          break;
        }
        this.log('灯罩破碎，暗幕垂落。点燃火柴，或在轮数为三的倍数时循双响攻击。剪灭星火只可施放一次。'); break;
      }
      case 'light':
        this.displayed.lightUntil = event.until;
        this.log(event.until ? '火柴点燃，露出灯芯弱点' : '火柴熄灭，暗幕后仍能听见双响'); break;
      case 'skill-used': this.displayed.combatants[event.actor].remainingUses[event.skillId] = event.remainingUses; break;
      case 'status-applied':
        this.displayed.combatants[event.target].statusTurns[event.statusId] = event.remainingTurns;
        this.log(`${name(event.target)}受到${statusName(event.statusId)}（${event.remainingTurns} 次行动机会）`);
        break;
      case 'status-duration':
        if (event.remainingTurns) this.displayed.combatants[event.actor].statusTurns[event.statusId] = event.remainingTurns;
        else { delete this.displayed.combatants[event.actor].statusTurns[event.statusId]; this.log(`${name(event.actor)}的${statusName(event.statusId)}解除`); }
        break;
      case 'guard-ended': this.displayed.combatants[event.actor].guarding = false; break;
      case 'skipped': this.log(`${name(event.actor)}因${statusName(event.reason)}跳过本次行动`); break;
      case 'turn-started':
        this.displayed.round = event.round;
        this.displayed.currentActor = event.actor;
        this.displayed.actionSequence = event.actionSequence;
        break;
      case 'result': this.displayed.result = event.result; break;
    }
    this.renderCards();
  }

  private log(message: string): void {
    const list = this.root.querySelector<HTMLOListElement>('.battle-log')!;
    const item = document.createElement('li');
    item.textContent = message;
    list.append(item);
    list.scrollTop = list.scrollHeight;
  }

  private render(): void { this.renderCards(); this.renderControls(); }

  private renderEncounter(): void {
    const state = this.displayed;
    const campaign = state.campaign!;
    const hero=state.combatants.player;
    meters(this.root.querySelector<HTMLElement>('.player-card .meters')!,hero.hp,hero.maxHp,hero.mp,hero.maxMp??0,campaign.insight??0);
    const stage = campaign.phases[state.phase - 1];
    this.root.dataset.phase=String(state.phase);
    const shadow = requiresMatch(state);
    this.root.classList.toggle('kane-shadow', shadow);
    this.root.classList.toggle('kane-dawn', campaign.matchLit);
    if (stage) {
      this.root.querySelector('.battle-header .eyebrow')!.textContent = stage.name;
      this.root.querySelector('.phase-help')!.textContent = state.encounterId === 'kane' && state.phase === 2 && campaign.matchLit
        ? '你记得她手心的温度。黑暗已散，凯恩可以被击中了。' : stage.hint;
    }
    const preview = this.root.querySelector<HTMLElement>('.move-preview')!;
    preview.hidden = this.busy || Boolean(state.result);
    if (preview.hidden) return;
    const move = getEnemyAction({ ...state, currentActor: 'enemy' });
    const name = move.type === 'skill' ? state.skills.find(skill => skill.id === move.skillId)!.name
      : move.type === 'attack' ? '普通攻击' : '防御';
    const stones = state.encounterId === 'greed' ? ' · 存石 ' + campaign.stones : '';
    preview.textContent = state.encounterId === 'faceless' && state.phase === 2
      ? '镜中回声 · 模仿伤害技能' : '敌方意图　' + name + stones;
  }

  private renderCards(): void {
    for (const actor of ['player', 'enemy'] as const) {
      const fighter = this.displayed.combatants[actor];
      const card = this.root.querySelector<HTMLElement>(`[data-actor="${actor}"]`)!;
      card.querySelector('h2')!.textContent = fighter.name;
      card.querySelector('.hp-label')!.textContent = fighter.hp + ' / ' + fighter.maxHp + ' HP';
      const bar = card.querySelector<HTMLElement>('.hp-track')!;
      bar.setAttribute('aria-label', fighter.name + '生命');
      bar.setAttribute('aria-valuemax', String(fighter.maxHp));
      bar.setAttribute('aria-valuenow', String(fighter.hp));
      bar.querySelector<HTMLElement>('.hp-fill')!.style.transform = 'scaleX(' + fighter.hp / fighter.maxHp + ')';
      const statuses = this.displayed.statuses.filter((s) => fighter.statusTurns[s.id])
        .map((s) => [statusSymbols[s.id], s.name, fighter.statusTurns[s.id]].join(' '));
      if (fighter.guarding) statuses.push('◇ 防御');
      const labels = {armor:'护甲',attack:'强攻',fragile:'易伤',haste:'提速',delay:'后手',reflect:'反射',ward:'减伤',resist:'抗性',shield:'砖墙'};
      for (const key of Object.keys(fighter.buffs) as (keyof typeof labels)[]) statuses.push(labels[key]);
      card.querySelector('.status-list')!.textContent = statuses.join(' · ') || '无异常状态';
      card.querySelector('.fighter-uses')!.textContent = fighter.maxMp ? `MP ${fighter.mp} / ${fighter.maxMp}` : fighter.skillIds.map((id) =>
        this.displayed.skills.find((s) => s.id === id)!.name + ' ' + fighter.remainingUses[id] + '次').join(' · ');
    }
    const darkBoss = this.displayed.combatants.enemy.traits?.includes('dark');
    this.root.classList.toggle('dark-stage', Boolean(darkBoss && this.displayed.phase === 2));
    this.root.classList.toggle('match-lit', this.displayed.lightUntil >= this.displayed.round);
    if (darkBoss) {
      const light = this.displayed.lightUntil - this.displayed.round + 1;
      this.root.querySelector('.battle-header .eyebrow')!.textContent = this.displayed.phase === 1 ? '第一幕 · 空灯罩' : light > 0 ? `第二幕 · 火光 ${light} 轮 · 灯芯显露` : this.displayed.round % 3 === 0 ? '第二幕 · 剪刀双响 · 灯芯显露' : '第二幕 · 暗幕 · 每第三轮灯芯显露';
    }
    const actor = this.displayed.currentActor && this.displayed.combatants[this.displayed.currentActor].name;
    if (this.displayed.campaign) this.renderEncounter();
    this.root.querySelector('.battle-turn')!.textContent = `第 ${this.displayed.round} 轮 · ${this.displayed.result ? '战斗结束' : `${actor}行动${this.busy ? ' · 结算中' : ''}`}`;
  }

  private renderControls(): void {
    const disabled = this.busy || Boolean(this.displayed.result);
    this.root.querySelectorAll<HTMLButtonElement>('.basic-actions button').forEach((button) => { button.disabled = disabled; });
    if (this.displayed.campaign) {
      const light = this.root.querySelector<HTMLButtonElement>('[data-action="ignite"]');
      if (light) light.hidden = !requiresMatch(this.displayed);
      const attack = this.root.querySelector<HTMLButtonElement>('[data-action="attack"]')!;
      const locked = lockedMove(this.displayed) === 'attack';
      attack.disabled = disabled || locked;
      attack.querySelector('small')!.textContent = locked ? '猎人封锁了攻击' : '恢复 1 MP';
    }
    this.root.querySelector<HTMLElement>('.basic-actions')!.hidden = this.skillsOpen || this.itemsOpen;
    const skills = this.root.querySelector<HTMLElement>('.skill-actions')!;
    skills.hidden = !(this.skillsOpen || this.itemsOpen);
    skills.replaceChildren();
    if (this.itemsOpen) {
      for (const category of categories) {
        const entries = items.filter(item => item.category === category && (!this.displayed.campaign || this.displayed.bag[item.id] > 0));
        if (!entries.length) continue;
        const heading = document.createElement('strong'); heading.className = 'bag-heading'; heading.textContent = category; skills.append(heading);
        for (const item of entries) {
          const button = document.createElement('button'); button.type = 'button'; button.className = 'start-button'; button.dataset.itemId = item.id;
          const reason = getItemBlockReason(this.displayed, item.id);
          button.disabled = disabled || Boolean(reason); button.textContent = `${item.name} ×${this.displayed.bag[item.id] ?? 0}`;
          if (this.displayed.campaign) button.prepend(this.itemIcon(item.id));
          const detail = document.createElement('small');
          detail.textContent = [item.target === 'field' ? '战场' : item.target === 'enemy' ? '对手' : '自身', item.description, reason].filter(Boolean).join(' · ');
          button.append(detail); skills.append(button);
        }
      }
      if (!skills.childElementCount) skills.textContent = '背包空了。';
    } else if (this.skillsOpen) for (const id of this.displayed.combatants.player.skillIds) {
      const definition = this.displayed.campaign?.skillBoosts[id] ?? this.displayed.skills.find((s) => s.id === id)!;
      const status = this.displayed.statuses.find((s) => s.id === definition.statusId);
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'start-button'; button.dataset.skillId = id;
      const reason = getSkillBlockReason(this.displayed, 'player', id);
      button.disabled = disabled || reason !== null;
      const cost = definition.mpCost ? definition.mpCost + ' MP' : '剩 ' + this.displayed.combatants.player.remainingUses[id] + ' 次';
      button.textContent = [definition.name, cost, reason].filter(Boolean).join(' · ');
      button.title = status ? `${status.name}持续 ${status.duration} 次自身行动机会${status.id === 'poison' ? `，每次扣 ${status.tickDamage} HP` : ''}` : `威力 ${definition.power}`;
      if (definition.description) button.title = (definition.target === 'self' ? '自身 · ' : '对手 · ') + definition.description;
      const description = document.createElement('small'); description.textContent = button.title;
      button.append(description);
      skills.append(button);
    }
    if(this.skillsOpen && !skills.childElementCount) skills.textContent='还没有读过技能书。';
    const back = document.createElement('button'); back.type = 'button'; back.className = 'text-button'; back.textContent = '返回行动菜单'; back.disabled = disabled;
    skills.append(back);
    this.root.querySelector('.battle-prompt')!.textContent = this.busy ? '正在结算行动…' : this.displayed.result ? '战斗结束' : '请选择行动';
  }

  destroy(): void {
    this.abort.abort();
    this.root.remove();
  }
}
