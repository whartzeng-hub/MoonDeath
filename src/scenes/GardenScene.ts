import Phaser from 'phaser';
import { Player } from '../character/Player';
import { VirtualJoystick } from '../input/VirtualJoystick';
import { GardenUI } from '../ui/GardenUI';
import { createPlayerTexture } from '../world/garden';
import {
  createTiledGarden,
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

  constructor() { super('Garden'); }

  preload(): void {
    this.load.tilemapTiledJSON('moonlit-garden', 'assets/maps/moonlit-garden.json');
    this.load.image('moonlit-garden-placeholder', 'assets/maps/moonlit-garden-placeholder.png');
  }

  create(): void {
    this.garden = createTiledGarden(this);
    createPlayerTexture(this);
    this.player = new Player(this, this.garden.spawn.x, this.garden.spawn.y);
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
    );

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

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', resize);
      this.joystick.destroy();
      this.ui.destroy();
      this.input.keyboard!.removeAllKeys(true);
    });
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
      this.ui.showExit('北侧出口：前方区域尚未开放。');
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
