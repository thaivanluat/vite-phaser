import { AUTO, Game } from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { GameScene } from './scenes/GameScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';

const config = {
    type: AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#12121a',
    scene: [BootScene, GameScene, ShopScene, GameOverScene],
};

document.addEventListener('DOMContentLoaded', () => {
    new Game(config);
});
