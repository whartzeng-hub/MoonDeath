import Phaser from 'phaser';
import { Player } from '../character/Player';
import { VirtualJoystick } from '../input/VirtualJoystick';
import { GardenUI } from '../ui/GardenUI';
import { createGarden, createPlayerTexture, gardenSize, spawn, well } from '../world/garden';

export class GardenScene extends Phaser.Scene {
  private player!: Player;
  private joystick!: VirtualJoystick;
  private ui!: GardenUI;

  constructor() { super('Garden'); }

  create(): void {
    const obstacles = createGarden(this, true)!;
    createPlayerTexture(this);
    this.physics.world.setBounds(28, 28, gardenSize.width - 56, gardenSize.height - 56);
    this.player = new Player(this, spawn.x, spawn.y);
    this.physics.add.collider(this.player, obstacles);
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
      camera.setBounds(0, 0, gardenSize.width, gardenSize.height);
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
    this.ui.setNearWell(Phaser.Math.Distance.Between(this.player.x, this.player.y, well.x + well.width / 2, well.y + well.height / 2) < 125);
  }
}
