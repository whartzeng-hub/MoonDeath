import Phaser from 'phaser';
import { arenaPalette } from '../data/combat-art';
import { settings, playScore } from '../audio';

const width = 1600;
const height = 900;
const horizon = 485;

/** Painted once per encounter; the moving layer contains only drifting motes. */
export class BattleStage {
  private readonly image: Phaser.GameObjects.Image;
  private readonly flecks: Phaser.GameObjects.Container;
  private readonly textureKey = 'battle-stage';

  constructor(scene: Phaser.Scene, id: string) {
    const [night, mist, ink, glint] = arenaPalette(id);
    const canvas = scene.textures.createCanvas(this.textureKey, width, height)!;
    const ctx = canvas.getContext();
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, night);
    sky.addColorStop(.5, mist);
    sky.addColorStop(.56, ink);
    sky.addColorStop(.88, night);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    this.moon(ctx, glint, night, id);
    this.skyline(ctx, ink, night, glint, id);
    this.shore(ctx, glint, night);
    // Quiet centre for the projected enemy move and the response hint.
    const veil = ctx.createRadialGradient(800, 410, 40, 800, 410, 330);
    veil.addColorStop(0, night + 'be');
    veil.addColorStop(1, night + '00');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, width, height);
    canvas.refresh();
    this.image = scene.add.image(0, 0, this.textureKey).setOrigin(0);
    this.flecks = scene.add.container();
    if (settings.motion) {
      const tint = Number.parseInt(glint.slice(1), 16);
      for (let i = 0; i < 35; i++) {
        const mote = scene.add.circle(i * 269 % width, i * 127 % 640, 1 + i % 3, tint, .13 + i % 7 * .05);
        this.flecks.add(mote);
        scene.tweens.add({
          targets: mote, y: mote.y + 56, x: mote.x + 25, alpha: .05,
          duration: 2300 + i * 81, ease: 'Sine.inOut', yoyo: true, repeat: -1,
        });
      }
    }
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.remove(this.textureKey));
  }

  change(theme:string) {
    const scene=this.image.scene;
    const key='arena-'+theme;
    if(!scene.textures.exists(key)) return;
    const w=this.image.displayWidth,h=this.image.displayHeight;
    this.image.setTexture(key).setDisplaySize(w,h);
    this.flecks.setVisible(false);
    if (settings.motion) scene.tweens.add({targets:this.image,alpha:{from:.22,to:1},duration:580});
    playScore(theme==='dawn'?9:10);
  }

  resize(w: number, h: number): void {
    this.image.setDisplaySize(w, h);
    this.flecks.setScale(w / width, h / height);
  }

  private moon(ctx: CanvasRenderingContext2D, light: string, night: string, id: string): void {
    ctx.save();
    ctx.translate(800, 309);
    const glow = ctx.createRadialGradient(0, 0, 40, 0, 0, 450);
    glow.addColorStop(0, light + 'a6');
    glow.addColorStop(.48, light + '2c');
    glow.addColorStop(1, light + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(-480, -480, 960, 960);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = light + '75';
    for (const radius of [102, 116, 211, 215, 276]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = light + 'df';
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.fill();
    if (id === 'kane' || id === 'faceless') {
      ctx.fillStyle = night;
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 96; i++) {
      ctx.rotate(Math.PI / 48);
      ctx.fillStyle = light + '70';
      ctx.fillRect(-1, 218, 2, i % 8 === 0 ? 26 : 8);
    }
    ctx.restore();
    for (let i = 1; i < 233; i++) {
      ctx.fillStyle = light + (i % 4 ? '54' : '89');
      const x = i * 739 % width;
      const y = i * i * 661 % 412;
      ctx.fillRect(x, y, 1 + i % 3, 1 + i % 3);
      if (i % 13 === 0) {
        ctx.fillRect(x - 4, y + 1, 10, 1);
        ctx.fillRect(x + 1, y - 4, 1, 10);
      }
    }
  }

  private skyline(ctx: CanvasRenderingContext2D, ink: string, night: string, glint: string, id: string): void {
    const town = ['guardian', 'winter', 'wick', 'puppet'].includes(id);
    const spires = ['faceless', 'shadow', 'kane', 'mermaid', 'greed', 'hare'].includes(id);
    ctx.save();
    for (let row = 0; row < 3; row++) {
      ctx.globalAlpha = .32 + row * .24;
      const base = horizon - 55 + row * 30;
      const stride = town ? 72 : spires ? 101 : 41;
      for (let i = -1; i <= width / stride + 1; i++) {
        const x = i * stride + row * 29;
        const size = 38 + (1 + Math.cos(i * 32 + row * 17)) * 46 + Math.pow((x - 800) / 800, 2) * 175;
        ctx.save();
        ctx.translate(x, base);
        ctx.fillStyle = row === 2 ? night : ink;
        if (town) {
          ctx.fillRect(-40, -size, 80, size + 20);
          ctx.fillRect(17, -size - 42, 9, 45);
          ctx.beginPath();
          ctx.moveTo(-52, -size + 2);
          ctx.lineTo(2, -size - 47);
          ctx.lineTo(48, -size + 3);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = glint + '99';
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.fillStyle = i % 5 ? '#f5be76' : glint;
          for (const left of [-18, 8]) {
            ctx.fillRect(left, 10 - size, 5, 10);
            ctx.fillRect(left + 7, 10 - size, 5, 10);
          }
        } else if (spires) {
          ctx.fillRect(-17, -size, 34, size + 20);
          ctx.fillRect(-28, -size, 56, 9);
          ctx.fillRect(-23, -size + 11, 46, 5);
          ctx.beginPath();
          ctx.moveTo(-25, -size);
          ctx.quadraticCurveTo(-4, -size - 27, 0, -size - 85);
          ctx.quadraticCurveTo(5, -size - 27, 25, -size);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = glint + '7d';
          ctx.fillRect(-3, -size + 28, 6, 23);
        } else {
          ctx.fillRect(-3, -size, 6, size + 14);
          for (let level = 0; level < 5; level++) {
            const y = -size + level * size * .16;
            const branch = size * (.10 + level * .027);
            ctx.beginPath();
            ctx.moveTo(0, y - branch);
            ctx.lineTo(-branch, y + branch);
            ctx.lineTo(0, y + branch * .65);
            ctx.lineTo(branch, y + branch);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();
      }
      ctx.fillStyle = night;
      ctx.fillRect(0, base, width, 6);
    }
    ctx.restore();
  }

  private shore(ctx: CanvasRenderingContext2D, glint: string, night: string): void {
    ctx.fillStyle = night + 'a8';
    ctx.fillRect(0, horizon + 5, width, 240);
    for (let i = 0; i < 430; i++) {
      const x = (i * 97.5 + Math.sin(i * 29) * 115) % width;
      const depth = (i * 4561 % 196);
      ctx.fillStyle = glint + (Math.abs(x - 800) < 135 ? '32' : '1d');
      ctx.fillRect(x, horizon + 7 + depth, 3 + (i % 11) * 5, 1 + i % 2);
    }
    for (const x of [390, 1210]) {
      ctx.fillStyle = night + 'ae';
      ctx.strokeStyle = glint + '70';
      for (const r of [148, 171, 186]) {
        ctx.beginPath();
        ctx.ellipse(x, 580, r, r / 6.8, 0, 0, Math.PI * 2);
        if (r === 148) ctx.fill();
        ctx.stroke();
      }
    }
  }
}
