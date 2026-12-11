import Phaser from 'phaser';
import { Player } from '../character/Player';
import { VirtualJoystick } from '../input/VirtualJoystick';
import { GardenUI } from '../ui/GardenUI';
import { createPlayerTexture } from '../world/garden';
import { createTiledGarden, type GardenInteraction, type TiledGarden } from '../world/tiledGarden';

export class GardenScene extends Phaser.Scene {
  private player!: Player;
  private joystick!: VirtualJoystick;
  private ui!: GardenUI;
  private garden!: TiledGarden;
  private oldWell!: GardenInteraction;

  constructor() { super('Garden'); }

  preload(): void {
    this.load.tilemapTiledJSON('moonlit-garden', 'assets/maps/moonlit-garden.json');
    this.load.image('moonlit-garden-placeholder', 'assets/maps/moonlit-garden-placeholder.png');
  }

  create(): void {
    this.garden = createTiledGarden(this);
    this.oldWell = this.garden.interactions.find((interaction) => interaction.id === 'old-well')
      ?? this.garden.interactions[0];
    if (!this.oldWell) throw new Error('Moonlit Garden map is missing an interaction area.');
    createPlayerTexture(this);
    this.player = new Player(this, this.garden.spawn.x, this.garden.spawn.y);
    this.physics.add.collider(this.player, this.garden.obstacles);
    this.joystick = new VirtualJoystick();
    this.ui = new GardenUI(() => {
      this.joystick.reset();
      this.input.keyboard!.resetKeys();
      this.player.setVelocity(0, 0);
    }, () => this.scene.start('Title'));

    const camera = this.cameras.main;
    const resize = () => {
      // Portrait stays usable; landscape gives a wider view without tiny UI.
      const shortestSide = Math.min(this.scale.width, this.scale.height);
      camera.setZoom(shortestSide < 500 ? 0.85 : 1);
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
    const footX = body.center.x;
    const footY = body.bottom;
    this.ui.setNearWell(
      footX >= this.oldWell.x
      && footX <= this.oldWell.x + this.oldWell.width
      && footY >= this.oldWell.y
      && footY <= this.oldWell.y + this.oldWell.height,
    );
  }
}
