import Phaser from 'phaser';
import { clampDirection, type Direction } from '../input/movement';

export type Facing = 'up' | 'down' | 'left' | 'right';

const walkingFrames = [0, 1, 2, 1] as const;

export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key>;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly speed = 190;
  private facing: Facing = 'down';
  private textureKey = 'traveller-down-1';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'traveller-down-1');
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
    const walking = input.x !== 0 || input.y !== 0;
    if (walking) this.facing = facingFor(input);
    const frame = walking ? walkingFrames[Math.floor(time / 150) % walkingFrames.length] : 1;
    const nextTextureKey = `traveller-${this.facing}-${frame}`;
    if (nextTextureKey !== this.textureKey) {
      this.setTexture(nextTextureKey);
      this.textureKey = nextTextureKey;
    }
    this.setDepth(body.bottom * 100 + 100);
    this.shadow.setPosition(this.x, this.y + 1).setDepth(body.bottom * 100 - 10);
    this.setAngle(walking ? Math.sin(time / 95) * 2 : 0);
  }
}

function facingFor(input: Direction): Facing {
  if (Math.abs(input.x) >= Math.abs(input.y) && input.x !== 0) return input.x < 0 ? 'left' : 'right';
  return input.y < 0 ? 'up' : 'down';
}
