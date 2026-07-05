import { Scene } from 'phaser';
import { gameManager } from '../core/GameManager.js';

const SHOP_ITEMS = [
    {
        id: 'repair',
        name: 'Repair Hull',
        desc: '+1 HP',
        cost: 100,
        canBuy: () => gameManager.hp < gameManager.maxHp,
        onBuy: () => gameManager.heal(1),
    },
    {
        id: 'shield',
        name: 'Defuser Shield',
        desc: 'Block 1 mine hit (Max 3)',
        cost: 250,
        canBuy: () => gameManager.inventory.shields < 3,
        onBuy: () => { gameManager.inventory.shields += 1; },
    },
    {
        id: 'radar',
        name: 'X-Ray Radar',
        desc: 'Reveal 1 safe tile',
        cost: 150,
        canBuy: () => true,
        onBuy: () => { gameManager.inventory.radars += 1; },
    },
];

export class ShopScene extends Scene {
    constructor() {
        super('ShopScene');
    }

    create() {
        this.add.rectangle(400, 300, 800, 600, 0x1a1a2e);

        this.add.text(400, 50, 'INTERMISSION SHOP', {
            fontFamily: 'Arial Black',
            fontSize: '32px',
            color: '#ffcc00',
        }).setOrigin(0.5);

        this.goldText = this.add.text(400, 95, '', {
            fontFamily: 'Arial',
            fontSize: '18px',
            color: '#ffffff',
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 520, '', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ff8888',
        }).setOrigin(0.5);

        this.itemButtons = [];

        SHOP_ITEMS.forEach((item, i) => {
            const y = 180 + i * 100;
            const btn = this._createShopItem(400, y, item);
            this.itemButtons.push({ btn, item });
        });

        this._createButton(400, 560, 'NEXT FLOOR', 0x224422, () => {
            this.scene.start('GameScene');
        });

        this._refreshShop();
    }

    _refreshShop() {
        this.goldText.setText(`Gold: ${gameManager.bankedGold}  |  HP: ${gameManager.hp}/${gameManager.maxHp}  |  Shields: ${gameManager.inventory.shields}  |  Radars: ${gameManager.inventory.radars}`);
        this.statusText.setText('');

        this.itemButtons.forEach(({ btn, item }) => {
            const canAfford = gameManager.bankedGold >= item.cost;
            const canBuy = item.canBuy();
            const enabled = canAfford && canBuy;

            btn.setAlpha(enabled ? 1 : 0.45);
            if (enabled) {
                btn.setInteractive({ useHandCursor: true });
            } else {
                btn.disableInteractive();
            }
        });
    }

    _createShopItem(x, y, item) {
        const container = this.add.container(x, y);

        const bg = this.add.rectangle(0, 0, 500, 72, 0x2a2a44);
        bg.setStrokeStyle(2, 0x666688);

        const nameText = this.add.text(-230, -12, item.name, {
            fontFamily: 'Arial Black',
            fontSize: '18px',
            color: '#ffffff',
        });

        const descText = this.add.text(-230, 12, item.desc, {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#aaaaaa',
        });

        const costText = this.add.text(200, 0, `${item.cost}g`, {
            fontFamily: 'Arial',
            fontSize: '18px',
            color: '#ffcc00',
        });
        costText.setOrigin(0.5);

        container.add([bg, nameText, descText, costText]);
        container.setSize(500, 72);
        container.setInteractive({ useHandCursor: true });

        container.on('pointerover', () => bg.setFillStyle(0x3a3a55));
        container.on('pointerout', () => bg.setFillStyle(0x2a2a44));
        container.on('pointerdown', () => this._tryPurchase(item));

        return container;
    }

    _tryPurchase(item) {
        if (gameManager.bankedGold < item.cost) {
            this.statusText.setText('Not enough gold!');
            return;
        }

        if (!item.canBuy()) {
            this.statusText.setText('Cannot purchase — at maximum or full HP.');
            return;
        }

        gameManager.bankedGold -= item.cost;
        item.onBuy();
        this.statusText.setText(`Purchased ${item.name}!`);
        this._refreshShop();
    }

    _createButton(x, y, label, color, onClick) {
        const btn = this.add.container(x, y);

        const bg = this.add.rectangle(0, 0, 180, 40, color);
        bg.setStrokeStyle(2, 0xffffff, 0.5);

        const text = this.add.text(0, 0, label, {
            fontFamily: 'Arial Black',
            fontSize: '16px',
            color: '#ffffff',
        });
        text.setOrigin(0.5);

        btn.add([bg, text]);
        btn.setSize(180, 40);
        btn.setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => bg.setFillStyle(color + 0x111111));
        btn.on('pointerout', () => bg.setFillStyle(color));
        btn.on('pointerdown', onClick);

        return btn;
    }
}
