import Phaser from 'phaser';
import { clampDirection, type Direction } from '../input/movement';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key>;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly speed = 190;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'traveller');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 0.85).setCollideWorldBounds(true);
    // Only the feet collide, allowing the cloak to overlap scenery naturally.
    this.setSize(18, 14).setOffset(13, 40);
    this.shadow = scene.add.ellipse(x, y + 1, 32, 13, 0x020608, 0.45);
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
  }

  move(analog: Direction, time: number, paused: boolean): void {
    const keyboard = {
      x: Number(this.keys.D.isDown || this.keys.RIGHT.isDown) - Number(this.keys.A.isDown || this.keys.LEFT.isDown),
      y: Number(this.keys.S.isDown || this.keys.DOWN.isDown) - Number(this.keys.W.isDown || this.keys.UP.isDown),
    };
    const keyboardActive = keyboard.x !== 0 || keyboard.y !== 0;
    const direction = keyboardActive ? keyboard : analog;
    const input = paused ? { x: 0, y: 0 } : clampDirection(direction.x, direction.y);
    this.setVelocity(input.x * this.speed, input.y * this.speed);
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.setDepth(body.bottom);
    this.shadow.setPosition(this.x, this.y + 1).setDepth(this.y - 1);
    const walking = input.x !== 0 || input.y !== 0;
    this.setAngle(walking ? Math.sin(time / 95) * 3 : 0);
    if (input.x !== 0) this.setFlipX(input.x < 0);
  }
}
