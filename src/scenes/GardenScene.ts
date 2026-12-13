import Phaser from 'phaser';
import { Player } from '../character/Player';
import { VirtualJoystick } from '../input/VirtualJoystick';
import { GardenUI } from '../ui/GardenUI';
import { playerArt } from '../data/actors';
import combatData from '../data/combat.json';
import fairyData from '../data/fairy-combat.json';
import type { Journey } from '../combat/types';
import { collectSupplies } from '../combat/items';
import { parseCombatConfig } from '../combat/config';
import { createBattle } from '../combat/battle';
import { writeSave, type GardenSave } from '../save';
import { chapterMap, regions } from '../data/map-assets';
import { gardenInteractionCopy } from '../data/garden-interactions';
import {
  createTiledMap,
  preloadTiledMap,
  type GardenExit,
  type GardenInteraction,
  type TiledGarden,
} from '../world/tiledGarden';

export class GardenScene extends Phaser.Scene {
  private player!: Player;
  private joystick!: VirtualJoystick;
  private ui!: GardenUI;
  private garden!: TiledGarden;
  private activeInteraction: GardenInteraction | undefined;
  private activeExit: GardenExit | undefined;
  private inBattle = false;
  private collected = false;
  private observations = new Set<string>();
  private readonly formal = parseCombatConfig(fairyData);
  private journey: Journey = { hp: this.formal.players[0].maxHp, mp: this.formal.players[0].maxMp! };

  constructor() { super('Garden'); }

  private chapter = 0;

  init(data: {save?: GardenSave}): void {
    this.chapter = data.save?.chapter ?? 0;
  }

  preload(): void {
    preloadTiledMap(this, chapterMap(this.chapter));
    if (!this.textures.exists(playerArt.key)) {
      this.load.spritesheet(playerArt.key, import.meta.env.BASE_URL + playerArt.file, playerArt);
    }
  }

  create(data?: { save?: GardenSave }): void {
    this.inBattle = false;
    this.activeExit = undefined;
    this.activeInteraction = undefined;
    const hero = this.formal.players[0];
    this.journey = data?.save?.journey ?? { hp: hero.maxHp, mp: hero.maxMp! };
    this.collected = data?.save?.collected ?? false;
    this.observations = new Set(data?.save?.observations);
    this.garden = createTiledMap(this, chapterMap(this.chapter));
    document.querySelector('.location h2')!.textContent = regions[this.chapter][1];
    document.querySelector('.location .eyebrow')!.textContent = regions[this.chapter][2];

    const savedPosition = data?.save?.position;
    const position = savedPosition && this.physics.world.bounds.contains(savedPosition.x, savedPosition.y)
      ? savedPosition : this.garden.spawn;
    this.player = new Player(this, position.x, position.y);
    this.physics.add.collider(this.player, this.garden.obstacles);
    this.joystick = new VirtualJoystick();
    this.ui = new GardenUI(
      () => {
        this.joystick.reset();
        this.input.keyboard!.resetKeys();
        this.player.setVelocity(0, 0);
      },
      () => this.scene.start('Title'),
      (interaction) => this.handleInteraction(interaction),
      (id) => this.startBattle(id),
      () => {
        this.journey.hp = this.formal.players[0].maxHp;
        this.journey.mp = this.formal.players[0].maxMp!;
        this.refreshJournal();
      },
      () => {
        if (this.collected) return;
        this.journey.bag = collectSupplies(this.journey.bag ?? {});
        this.collected = true;
        this.refreshJournal();
      },
      () => writeSave({
        version: 1,
        chapter: this.chapter,
        journey: this.journey,
        collected: this.collected,
        observations: [...this.observations],
        position: { x: this.player.x, y: this.player.y },
      }),
    );

    this.refreshJournal();
    const camera = this.cameras.main;
    const resize = () => {
      // Portrait stays usable; landscape gives a wider view without tiny UI.
      const shortestSide = Math.min(this.scale.width, this.scale.height);
      const baseZoom = shortestSide < 500 ? 0.85 : 1;
      const mapZoom = Math.max(
        this.scale.width / this.garden.map.widthInPixels,
        this.scale.height / this.garden.map.heightInPixels,
      );
      camera.setZoom(Math.max(baseZoom, mapZoom));
      camera.setBounds(0, 0, this.garden.map.widthInPixels, this.garden.map.heightInPixels);
    };
    resize();
    this.scale.on('resize', resize);
    camera.startFollow(this.player, true, 0.1, 0.1);
    camera.centerOn(this.player.x, this.player.y);
    camera.fadeIn(450, 11, 18, 21);

    const resume = () => {
      this.inBattle = false;
      this.input.keyboard!.resetKeys();
      this.input.keyboard!.enabled = true;
      this.input.enabled = true;
      this.physics.resume();
      this.joystick = new VirtualJoystick();
      this.ui.resume();
      this.refreshJournal();
    };
    this.events.on(Phaser.Scenes.Events.WAKE, resume);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', resize);
      this.events.off(Phaser.Scenes.Events.WAKE, resume);
      this.joystick.destroy();
      this.ui.destroy();
      this.input.keyboard!.removeAllKeys(true);
    });
  }

  private refreshJournal(): void {
    const hero = this.formal.players[0];
    const names = this.formal.encounters.map((entry) => ({ id: entry.id, name: this.formal.enemies.find((e) => e.id === entry.enemyId)!.name }));
    this.ui.setJourney(`HP ${this.journey.hp}/${hero.maxHp} · MP ${this.journey.mp}/${hero.maxMp} · 火柴 ${this.journey.bag?.match ?? 0} · 烛火 ${this.journey.bag?.candle ?? 0}`, names, this.journey.hp > 0, this.collected);
    this.ui.setCognition(this.observations.size);
  }

  private startBattle(id?: string): void {
    if (this.inBattle) return;
    let battleState: ReturnType<typeof createBattle>;
    try {
      battleState = id ? createBattle(this.formal, id, this.journey) : createBattle(parseCombatConfig(combatData), 'garden-practice');
    } catch (error) {
      this.ui.showExit(`演练无法开启：${error instanceof Error ? error.message : String(error)}`);
      return;
    }
    this.inBattle = true;
    this.ui.suspend();
    this.joystick.destroy();
    this.input.keyboard!.resetKeys();
    this.player.move({ x: 0, y: 0 }, this.time.now, true);
    this.physics.pause();
    this.input.keyboard!.enabled = false;
    this.input.enabled = false;
    this.scene.launch('Battle', { battleState, onEnd: (state: typeof battleState) => {
      if (id) {
        this.journey.hp = state.combatants.player.hp;
        this.journey.mp = state.combatants.player.mp;
        this.journey.bag = { ...state.bag };
      }
    } });
    this.scene.sleep();
  }

  update(time: number): void {
    this.player.move(this.joystick.read(), time, this.ui.paused);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const foot = { x: body.center.x, y: body.bottom };
    const interaction = nearestContaining(this.garden.interactions, foot.x, foot.y);
    if (interaction?.id !== this.activeInteraction?.id) {
      this.activeInteraction = interaction;
      this.ui.setInteraction(interaction);
    }

    const exit = nearestContaining(this.garden.exits, foot.x, foot.y);
    if (exit?.id !== this.activeExit?.id) {
      this.activeExit = exit;
      if (exit) this.handleExit(exit);
    }
  }

  private handleInteraction(interaction: GardenInteraction): void {
    if (gardenInteractionCopy[interaction.dataId]?.observation) {
      this.observations.add(interaction.dataId);
      this.ui.setCognition(this.observations.size);
    }
    if (interaction.kind === 'npc') {
      this.ui.showNpcDialog(interaction.dataId);
      return;
    }
    this.ui.showInvestigation(interaction.dataId);
  }

  private handleExit(exit: GardenExit): void {
    if (exit.kind === 'entry') {
      this.ui.showExit('南侧入口：你回到了月光花园。');
    } else {
      if (exit.destination !== regions[this.chapter + 1]?.[0]) return;
      this.scene.restart({save: {
        version: 1, chapter: this.chapter + 1, journey: this.journey,
        observations: [...this.observations], collected: this.collected,
      }});
    }
  }
}

function nearestContaining<T extends { id: string; x: number; y: number; width: number; height: number }>(
  areas: T[],
  x: number,
  y: number,
): T | undefined {
  return areas
    .filter((area) => x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height)
    .sort((left, right) => {
      const leftDistance = distanceToCenter(left, x, y);
      const rightDistance = distanceToCenter(right, x, y);
      return leftDistance - rightDistance || left.id.localeCompare(right.id);
    })[0];
}

function distanceToCenter(area: { x: number; y: number; width: number; height: number }, x: number, y: number): number {
  return Math.hypot(x - (area.x + area.width / 2), y - (area.y + area.height / 2));
}
