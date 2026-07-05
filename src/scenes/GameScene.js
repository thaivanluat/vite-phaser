import { Scene } from 'phaser';
import { gameManager } from '../core/GameManager.js';
import { MineGrid } from '../core/MineGrid.js';

const GRID_ROWS = 5;
const GRID_COLS = 5;
const TILE_SIZE = 56;
const TILE_GAP = 4;
const BASE_BET = 10;

const COLORS = {
    hidden: 0x3a3a4a,
    hiddenHover: 0x4a4a5a,
    safe: 0x22aa44,
    mine: 0xcc2222,
    shielded: 0xccaa22,
    radar: 0x2266cc,
};

export class GameScene extends Scene {
    constructor() {
        super('GameScene');
    }

    create() {
        this.mineGrid = null;
        this.tileSprites = [];
        this.pendingGold = 0;
        this.currentMultiplier = 1;
        this.safeRevealCount = 0;
        this.radarHighlights = [];
        this.phase = 'pregame';

        this._createHud();
        this._showDifficultyOverlay();
    }

    _createHud() {
        this.hudTexts = {
            hp: this.add.text(16, 12, '', { fontFamily: 'Arial', fontSize: '16px', color: '#ff6666' }),
            gold: this.add.text(16, 34, '', { fontFamily: 'Arial', fontSize: '16px', color: '#ffcc00' }),
            floor: this.add.text(16, 56, '', { fontFamily: 'Arial', fontSize: '16px', color: '#aaaaaa' }),
            pending: this.add.text(16, 78, '', { fontFamily: 'Arial', fontSize: '16px', color: '#88ff88' }),
            multiplier: this.add.text(16, 100, '', { fontFamily: 'Arial', fontSize: '16px', color: '#88ccff' }),
            items: this.add.text(16, 122, '', { fontFamily: 'Arial', fontSize: '14px', color: '#cccccc' }),
        };

        this.cashOutBtn = this._createButton(680, 540, 'CASH OUT', 0x225522, () => this._onCashOut());
        this.cashOutBtn.setAlpha(0.4);
        this.cashOutBtn.disableInteractive();

        this.radarBtn = this._createButton(560, 540, 'RADAR', 0x223355, () => this._onRadar());

        this._refreshHud();
    }

    _refreshHud() {
        const gm = gameManager;
        this.hudTexts.hp.setText(`HP: ${gm.hp} / ${gm.maxHp}`);
        this.hudTexts.gold.setText(`Banked Gold: ${gm.bankedGold}`);
        this.hudTexts.floor.setText(`Floor: ${gm.currentFloor}`);
        this.hudTexts.pending.setText(`Pending Gold: ${Math.floor(this.pendingGold)}`);
        this.hudTexts.multiplier.setText(`Multiplier: ${this.currentMultiplier.toFixed(2)}x`);
        this.hudTexts.items.setText(
            `Shields: ${gm.inventory.shields}  |  Radars: ${gm.inventory.radars}`
        );
    }

    _createButton(x, y, label, color, onClick) {
        const btn = this.add.container(x, y);

        const bg = this.add.rectangle(0, 0, 110, 36, color);
        bg.setStrokeStyle(2, 0xffffff, 0.5);

        const text = this.add.text(0, 0, label, {
            fontFamily: 'Arial',
            fontSize: '13px',
            color: '#ffffff',
        });
        text.setOrigin(0.5);

        btn.add([bg, text]);
        btn.setSize(110, 36);
        btn.setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => bg.setFillStyle(color + 0x111111));
        btn.on('pointerout', () => bg.setFillStyle(color));
        btn.on('pointerdown', onClick);

        return btn;
    }

    _showDifficultyOverlay() {
        this.phase = 'pregame';

        const overlay = this.add.container(0, 0);
        const dim = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.75);
        dim.setInteractive();

        const title = this.add.text(400, 180, `FLOOR ${gameManager.currentFloor}`, {
            fontFamily: 'Arial Black',
            fontSize: '28px',
            color: '#ffffff',
        });
        title.setOrigin(0.5);

        const subtitle = this.add.text(400, 220, 'Select mine count (risk level)', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#aaaaaa',
        });
        subtitle.setOrigin(0.5);

        const options = [
            { mines: 3, label: '3 Mines\n(Low Risk)', color: 0x226633 },
            { mines: 5, label: '5 Mines\n(Medium)', color: 0x665522 },
            { mines: 10, label: '10 Mines\n(High Risk)', color: 0x662222 },
        ];

        const buttons = options.map((opt, i) => {
            const btn = this._createButton(200 + i * 200, 340, opt.label, opt.color, () => {
                this._unlockAudio();
                overlay.destroy();
                this._startRound(opt.mines);
            });
            btn.list[1].setFontSize(12);
            return btn;
        });

        overlay.add([dim, title, subtitle, ...buttons]);
        this.difficultyOverlay = overlay;
    }

    _startRound(mineCount) {
        this.phase = 'playing';
        this.mineGrid = new MineGrid(GRID_ROWS, GRID_COLS, mineCount);
        this.pendingGold = 0;
        this.currentMultiplier = 1;
        this.safeRevealCount = 0;
        this.radarHighlights = [];

        this._clearGrid();
        this._buildGrid();
        this._refreshHud();

        this.cashOutBtn.setAlpha(0.4);
        this.cashOutBtn.disableInteractive();
    }

    _clearGrid() {
        if (this.gridContainer) {
            this.gridContainer.destroy();
        }
        this.tileSprites = [];
    }

    _buildGrid() {
        const totalW = GRID_COLS * (TILE_SIZE + TILE_GAP) - TILE_GAP;
        const totalH = GRID_ROWS * (TILE_SIZE + TILE_GAP) - TILE_GAP;
        const startX = (800 - totalW) / 2 + TILE_SIZE / 2;
        const startY = (600 - totalH) / 2 + TILE_SIZE / 2 + 20;

        this.gridContainer = this.add.container(0, 0);

        for (let r = 0; r < GRID_ROWS; r++) {
            this.tileSprites[r] = [];
            for (let c = 0; c < GRID_COLS; c++) {
                const x = startX + c * (TILE_SIZE + TILE_GAP);
                const y = startY + r * (TILE_SIZE + TILE_GAP);

                const tile = this.add.rectangle(x, y, TILE_SIZE, TILE_SIZE, COLORS.hidden);
                tile.setStrokeStyle(2, 0x666677);
                tile.setInteractive({ useHandCursor: true });

                tile.on('pointerover', () => {
                    if (!this.mineGrid.revealed[r][c]) {
                        tile.setFillStyle(COLORS.hiddenHover);
                    }
                });
                tile.on('pointerout', () => {
                    if (!this.mineGrid.revealed[r][c]) {
                        tile.setFillStyle(COLORS.hidden);
                    }
                });
                tile.on('pointerdown', () => this._onTileClick(r, c, tile));

                this.tileSprites[r][c] = tile;
                this.gridContainer.add(tile);
            }
        }
    }

    _onTileClick(r, c, tile) {
        if (this.phase !== 'playing' || !this.mineGrid) return;

        const result = this.mineGrid.revealCell(r, c, BASE_BET);

        if (result.status === 'already_revealed') return;

        if (result.status === 'safe') {
            tile.setFillStyle(COLORS.safe);
            tile.disableInteractive();
            this.pendingGold = result.pendingGold;
            this.currentMultiplier = result.multiplier;
            this.safeRevealCount += 1;

            this._playRevealSound(this.safeRevealCount);
            this._refreshHud();

            this.cashOutBtn.setAlpha(1);
            this.cashOutBtn.setInteractive({ useHandCursor: true });
            return;
        }

        if (result.status === 'mine') {
            if (gameManager.inventory.shields > 0) {
                gameManager.inventory.shields -= 1;
                tile.setFillStyle(COLORS.shielded);
                tile.disableInteractive();
                this._refreshHud();
                return;
            }

            tile.setFillStyle(COLORS.mine);
            tile.disableInteractive();
            this._revealAllMines(r, c);
            this.cameras.main.shake(300, 0.015);
            gameManager.takeDamage(1);
            this._refreshHud();

            if (gameManager.hp <= 0) {
                this.time.delayedCall(600, () => {
                    this.scene.start('GameOverScene');
                });
                return;
            }

            this.pendingGold = 0;
            gameManager.nextFloor();
            this.time.delayedCall(800, () => {
                this.scene.restart();
            });
        }
    }

    _revealAllMines(exceptR, exceptC) {
        for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
                if (this.mineGrid.grid[r][c] === 1 && !(r === exceptR && c === exceptC)) {
                    const tile = this.tileSprites[r][c];
                    if (!this.mineGrid.revealed[r][c]) {
                        tile.setFillStyle(COLORS.mine);
                        tile.setAlpha(0.6);
                    }
                }
            }
        }
    }

    _onCashOut() {
        if (this.phase !== 'playing' || this.pendingGold <= 0) return;

        gameManager.addGold(Math.floor(this.pendingGold));
        this.pendingGold = 0;
        gameManager.nextFloor();

        if (gameManager.currentFloor % 3 === 0) {
            this.scene.start('ShopScene');
        } else {
            this.scene.restart();
        }
    }

    _onRadar() {
        if (this.phase !== 'playing' || !this.mineGrid) return;
        if (gameManager.inventory.radars <= 0) return;

        const cell = this.mineGrid.findRandomUnrevealedSafeCell();
        if (!cell) return;

        gameManager.inventory.radars -= 1;
        const tile = this.tileSprites[cell.r][cell.c];
        tile.setFillStyle(COLORS.radar);
        tile.setStrokeStyle(3, 0x88ccff);

        this.radarHighlights.push({ r: cell.r, c: cell.c, tile });
        this._refreshHud();
    }

    _unlockAudio() {
        if (this.sound.locked) {
            this.sound.unlock();
        }
    }

    _playRevealSound(revealIndex) {
        const ctx = this.sound.context;
        if (!ctx) return;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.value = 220 * Math.pow(1.12, revealIndex - 1);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.18);
    }
}
