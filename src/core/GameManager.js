class GameManager {
    constructor() {
        this.resetRun();
    }

    resetRun() {
        this.hp = 3;
        this.maxHp = 3;
        this.bankedGold = 0;
        this.currentFloor = 1;
        this.inventory = { shields: 0, radars: 0 };
    }

    takeDamage(amt) {
        this.hp = Math.max(0, this.hp - amt);
    }

    heal(amt) {
        this.hp = Math.min(this.maxHp, this.hp + amt);
    }

    addGold(amt) {
        this.bankedGold += amt;
    }

    nextFloor() {
        this.currentFloor += 1;
    }
}

export const gameManager = new GameManager();
