export class MineGrid {
    /**
     * @param {number} rows
     * @param {number} cols
     * @param {number} mineCount
     */
    constructor(rows, cols, mineCount) {
        this.rows = rows;
        this.cols = cols;
        this.mineCount = mineCount;
        this.totalTiles = rows * cols;
        this.safeRevealedCount = 0;
        this.currentMultiplier = 1;
        this.grid = this._generateGrid();
        this.revealed = Array.from({ length: rows }, () =>
            Array(cols).fill(false)
        );
    }

    _generateGrid() {
        const grid = Array.from({ length: this.rows }, () =>
            Array(this.cols).fill(0)
        );

        const positions = [];
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                positions.push([r, c]);
            }
        }

        for (let i = positions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [positions[i], positions[j]] = [positions[j], positions[i]];
        }

        for (let i = 0; i < this.mineCount; i++) {
            const [r, c] = positions[i];
            grid[r][c] = 1;
        }

        return grid;
    }

    calculateNextMultiplier() {
        const n = this.totalTiles;
        const m = this.mineCount;
        const k = this.safeRevealedCount;

        if (k === 0) {
            return 1;
        }

        let product = 1;
        for (let i = 0; i < k; i++) {
            product *= (n - i) / (n - m - i);
        }

        return product * 0.98;
    }

    /**
     * @param {number} r
     * @param {number} c
     * @param {number} baseBet
     * @returns {{ status: 'safe'|'mine'|'already_revealed', multiplier: number, pendingGold: number }}
     */
    revealCell(r, c, baseBet) {
        if (this.revealed[r][c]) {
            return {
                status: 'already_revealed',
                multiplier: this.currentMultiplier,
                pendingGold: baseBet * this.currentMultiplier,
            };
        }

        this.revealed[r][c] = true;

        if (this.grid[r][c] === 1) {
            return {
                status: 'mine',
                multiplier: 0,
                pendingGold: 0,
            };
        }

        this.safeRevealedCount += 1;
        this.currentMultiplier = this.calculateNextMultiplier();
        const pendingGold = baseBet * this.currentMultiplier;

        return {
            status: 'safe',
            multiplier: this.currentMultiplier,
            pendingGold,
        };
    }

    /**
     * Returns coordinates of one random unrevealed safe tile, or null if none.
     * @returns {{ r: number, c: number } | null}
     */
    findRandomUnrevealedSafeCell() {
        const candidates = [];

        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (!this.revealed[r][c] && this.grid[r][c] === 0) {
                    candidates.push({ r, c });
                }
            }
        }

        if (candidates.length === 0) {
            return null;
        }

        return candidates[Math.floor(Math.random() * candidates.length)];
    }
}
