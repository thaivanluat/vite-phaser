import { Scene } from 'phaser';
import { gameManager } from '../core/GameManager.js';

export class GameOverScene extends Scene {
    constructor() {
        super('GameOverScene');
    }

    create() {
        const floorsSurvived = Math.max(0, gameManager.currentFloor - 1);
        const totalGold = gameManager.bankedGold;

        this.add.rectangle(400, 300, 800, 600, 0x1a0a0a);

        this.add.text(400, 140, 'RUN FAILED', {
            fontFamily: 'Arial Black',
            fontSize: '48px',
            color: '#cc2222',
        }).setOrigin(0.5);

        this.add.text(400, 220, 'Run Breakdown', {
            fontFamily: 'Arial',
            fontSize: '20px',
            color: '#888888',
        }).setOrigin(0.5);

        const stats = [
            `Floors Survived: ${floorsSurvived}`,
            `Total Gold Gathered: ${totalGold}`,
            `Final HP: ${gameManager.hp} / ${gameManager.maxHp}`,
        ];

        stats.forEach((line, i) => {
            this.add.text(400, 290 + i * 36, line, {
                fontFamily: 'Arial',
                fontSize: '22px',
                color: '#ffffff',
            }).setOrigin(0.5);
        });

        const tryAgainBtn = this.add.container(400, 480);

        const bg = this.add.rectangle(0, 0, 200, 48, 0x442222);
        bg.setStrokeStyle(2, 0xffffff, 0.5);

        const label = this.add.text(0, 0, 'TRY AGAIN', {
            fontFamily: 'Arial Black',
            fontSize: '20px',
            color: '#ffffff',
        });
        label.setOrigin(0.5);

        tryAgainBtn.add([bg, label]);
        tryAgainBtn.setSize(200, 48);
        tryAgainBtn.setInteractive({ useHandCursor: true });

        tryAgainBtn.on('pointerover', () => bg.setFillStyle(0x553333));
        tryAgainBtn.on('pointerout', () => bg.setFillStyle(0x442222));
        tryAgainBtn.on('pointerdown', () => {
            gameManager.resetRun();
            this.scene.start('GameScene');
        });
    }
}
