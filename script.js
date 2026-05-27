// Wipe any existing browser save data once on load
localStorage.clear(); 

// Explicitly reset core stats to ensure a fresh start on every reload
// This acts as a safeguard even if localStorage.clear() has subtle browser-specific behaviors.
const gameState = {
    clickCount: 0,
    score: 0,
    baseClickValue: 1,
    clickMultiplier: 1,
    autoClickerBalls: 0,
    autoClickerBallsData: [],
    colorIndex: 0, // chip colors, not costs
    currentCosts: [100, 250, 1000],
    purchaseCounts: [0, 0, 0],
    casinoGames: [
        { name: 'Slots', cost: 100, owned: false }, 
        { name: 'Blackjack', cost: 1500, owned: false } 
    ]
};

const dom = {
    clickerBtn: document.getElementById('clickerBtn'),
    clickCountDisplay: document.getElementById('clickCount'),
    scoreDisplay: document.getElementById('score'),

    upgradeBtns: document.querySelectorAll('.upgrade-btn'),
    upgradeItems: document.querySelectorAll('.upgrade-item p'),
    casinoBtns: document.querySelectorAll('.game-btn'),
    casinoItems: document.querySelectorAll('.game-item p'),

    slotsModal: document.getElementById('slotsModal'),
    closeSlotsBtn: document.querySelector('.close-btn'),
    spinBtn: document.getElementById('spinBtn'),
    betInput: document.getElementById('betAmount'),
    slotMessage: document.getElementById('slotMessage'),
    modalBalance: document.getElementById('modalBalance'),

    bjModal: document.getElementById('blackjackModal'),
    closeBjBtn: document.querySelector('.close-bj-btn'),
    bjDealBtn: document.getElementById('bjDealBtn'),
    bjHitBtn: document.getElementById('bjHitBtn'),
    bjSplitBtn: document.getElementById('bjSplitBtn'),
    bjStandBtn: document.getElementById('bjStandBtn'),
    bjBetInput: document.getElementById('bjBetAmount'),
    bjMessage: document.getElementById('bjMessage'),
    bjBalance: document.getElementById('bjBalanceDisplay'),
    playerCards: document.getElementById('playerCards'),
    dealerCards: document.getElementById('dealerCards'),
    playerTotal: document.getElementById('playerTotal'),
    dealerTotal: document.getElementById('dealerTotal'),
    splitCards: document.getElementById('splitCards'),
    splitTotal: document.getElementById('splitTotal'),
    
    splitTotalLabel: document.getElementById('splitTotalLabel'),
    ballsContainer: (() => {
        const container = document.createElement('div');
        container.id = 'balls-container';
        document.body.appendChild(container);
        return container;
    })()
};

const chipColors = ['#ffd700', '#ff6b6b', '#4ecdc4', '#95e1d3', '#ff1493', '#00ff00', '#ff8c00', '#1e90ff', '#32cd32', '#ff69b4'];

// main clicker button interaction.
// Increments click count, adds score based on base value and multiplier, updates display, and shows floating text.
dom.clickerBtn.addEventListener('click', () => {
    const actualClickValue = gameState.baseClickValue * gameState.clickMultiplier;
    gameState.clickCount++;
    gameState.score += actualClickValue;
    updateDisplay();
    showFloatingText(actualClickValue);
});

// Creates and displays a floating text animation for score gains.
// appears above the clicker button, floats up, and fades out.
function showFloatingText(value) {
    const floatingText = document.createElement('div');
    floatingText.textContent = `+${value}`;
    floatingText.className = 'floating-text';

    // Get the position of the clicker button to place the floating text
    // Blue color and styling
    Object.assign(floatingText.style, {
        position: 'fixed',
        color: '#00aaff',
        fontSize: '24px',
        fontWeight: 'bold',
        pointerEvents: 'none',
        zIndex: '1000'
    });

    const rect = dom.clickerBtn.getBoundingClientRect();
    floatingText.style.left = rect.left + rect.width / 2 + 'px';
    floatingText.style.top = rect.top + 'px';
    floatingText.style.transform = 'translateX(-50%)';

    document.body.appendChild(floatingText);

    requestAnimationFrame(() => {
        floatingText.style.transition = 'top 1s ease-out, opacity 1s ease-out';
        floatingText.style.top = (rect.top - 60) + 'px';
        floatingText.style.opacity = '0';
    });

    setTimeout(() => {
        floatingText.remove();
    }, 1000);
}

// Updates all relevant display elements on the page.
// This includes click count, money, modal balances, and refreshes upgrade/casino button states.
function updateDisplay() {
    dom.clickCountDisplay.textContent = `Clicks: ${gameState.clickCount}`;
    dom.scoreDisplay.textContent = `Money: $${gameState.score}`;
    if(dom.modalBalance) dom.modalBalance.textContent = `$${gameState.score}`;
    if(dom.bjBalance) dom.bjBalance.textContent = `$${gameState.score}`;
    gameState.casinoGames.forEach((_, i) => updateCasinoButton(i));
    gameState.currentCosts.forEach((_, i) => updateUpgradeButton(i));
}

// Updates the text and appearance of a specific upgrade button.
// Shows the current cost and, for the click multiplier, its current bonus.
function updateUpgradeButton(index) {
    const btn = dom.upgradeBtns[index];
    const costDisplay = dom.upgradeItems[index];
    const cost = gameState.currentCosts[index];
    const count = gameState.purchaseCounts[index];

    costDisplay.textContent = `Cost: $${cost}`;
    btn.textContent = (index === 0 && count > 0) ? `+${(1 + count * 0.25).toFixed(2)}x` : `Buy`;
}

const slotSymbols = ['🍒', '🍋', '🔔', '💎', '7️⃣','🍇'];
// Opens the slots modal, resets the message, and updates the display.
function openSlots() {
    dom.slotsModal.style.display = 'flex';
    dom.slotMessage.textContent = "Good Luck!";
    dom.slotMessage.style.color = "white";
    updateDisplay();
}
// Closes the slots modal.
function closeSlots() {
    dom.slotsModal.style.display = 'none';
}

// Initiates a spin on the slot machine.
// Validates the bet, deducts from score, disables the spin button,
// and starts an interval to animate the reels before finalizing the spin.
function spinSlots() {
    const bet = parseInt(dom.betInput.value);
    if (isNaN(bet) || bet <= 0) {
        dom.slotMessage.textContent = "Enter a valid bet!";
        return;
    }
    if (gameState.score < bet) {
        dom.slotMessage.textContent = "Not enough money!";
        return;
    }

    gameState.score -= bet;
    updateDisplay();
    dom.spinBtn.disabled = true;
    dom.slotMessage.textContent = "Spinning...";

    let iterations = 0;
    const reels = [document.getElementById('reel1'), document.getElementById('reel2'), document.getElementById('reel3')];
    
    const interval = setInterval(() => {
        reels.forEach(reel => {
            reel.textContent = slotSymbols[Math.floor(Math.random() * slotSymbols.length)];
        });
        iterations++;
        if (iterations > 15) {
            clearInterval(interval);
            finalizeSpin(bet, reels);
        }
    }, 70);
}

// Determines the outcome of the slot spin, calculates winnings, and updates the display.
// Re-enables the spin button.
function finalizeSpin(bet, reels) {
    const results = reels.map(reel => reel.textContent);
    dom.spinBtn.disabled = false;

    if (results[0] === results[1] && results[1] === results[2]) {
        const mult = results[0] === '7️⃣' ? 50 : (results[0] === '💎' ? 20 : 10);
        const win = bet * mult;
        gameState.score += win;
        dom.slotMessage.textContent = `JACKPOT! +$${win}`;
        dom.slotMessage.style.color = "#ffd700";
    } else if (results[0] === results[1] || results[1] === results[2] || results[0] === results[2]) {
        const win = Math.floor(bet * 2);
        gameState.score += win;
        dom.slotMessage.textContent = `Nice! +$${win}`;
        dom.slotMessage.style.color = "#4ecdc4";
    } else {
        dom.slotMessage.textContent = "Try again!";
        dom.slotMessage.style.color = "#ff6b6b";
    }
    updateDisplay();
}

let deck = [];
let playerHand = [];
let splitHand = [];
let dealerHand = [];
let currentBjBet = 0;
let isSplit = false;
let activeHandIndex = 0; // 0 for playerHand, 1 for splitHand

const sleep = (ms) => new Promise(res => setTimeout(res, ms));

// Creates a standard 52-card deck, shuffles it, and stores it in the global `deck` array.
// Each card is an object with a value (v) and suit (s).
function createDeck() {
    const suits = ['♠', '♣', '♥', '♦'];
    const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    deck = [];
    for (let s of suits) for (let v of values) deck.push({ v, s });
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
}

// Calculates the value of a given Blackjack hand.
// Handles Ace values (1 or 11) correctly.
function getHandValue(hand) {
    let val = 0, aces = 0;
    for (let c of hand) {
        if (c.v === 'A') { aces++; val += 11; }
        else if (['J', 'Q', 'K'].includes(c.v)) val += 10;
        else val += parseInt(c.v);
    }
    while (val > 21 && aces > 0) { val -= 10; aces--; }
    return val;
}

// Adds a single card element to the UI with an optional dealing animation.
// `isHidden` is used for the dealer's first card.
async function addCardToUI(hand, card, element, isHidden) {
    const cardDiv = document.createElement('div');
    cardDiv.className = 'card dealing';
    cardDiv.style.color = (card.s === '♥' || card.s === '♦') ? 'red' : 'black';
    cardDiv.textContent = isHidden ? '?' : `${card.v}${card.s}`;
    element.appendChild(cardDiv);
    await sleep(300);
}

// Renders an entire Blackjack hand to a specified DOM element.
// Can hide the first card for the dealer's initial hand.
async function renderBjHand(hand, element, hideFirst) {
    element.innerHTML = '';
    for (let i = 0; i < hand.length; i++) {
        const isHidden = hideFirst && i === 0;
        await addCardToUI(hand, hand[i], element, isHidden);
    }
}

// Starts a new round of Blackjack.
// Validates the bet, deducts from score, deals initial cards with animation,
// and enables appropriate action buttons. Checks for split possibility.
async function startBlackjack() {
    const bet = parseInt(dom.bjBetInput.value);
    if (gameState.score < bet || bet <= 0) return dom.bjMessage.textContent = "Insufficient funds!";
    
    gameState.score -= bet;
    currentBjBet = bet;
    updateDisplay();

    isSplit = false;
    activeHandIndex = 0;
    splitHand = [];
    dom.playerCards.innerHTML = '';
    dom.splitCards.innerHTML = '';
    dom.splitCards.style.display = 'none';
    dom.splitTotalLabel.style.display = 'none';
    dom.dealerCards.innerHTML = '';
    dom.bjMessage.textContent = "Dealing...";
    dom.bjDealBtn.disabled = true;

    createDeck();
    playerHand = [deck.pop(), deck.pop()];
    dealerHand = [deck.pop(), deck.pop()];
    
    // Animated Deal Sequence
    await addCardToUI(playerHand, playerHand[0], dom.playerCards, false);
    await addCardToUI(dealerHand, dealerHand[0], dom.dealerCards, true);
    await addCardToUI(playerHand, playerHand[1], dom.playerCards, false);
    await addCardToUI(dealerHand, dealerHand[1], dom.dealerCards, false);

    dom.bjHitBtn.disabled = dom.bjStandBtn.disabled = false;
    
    // Check for Split possibility
    if (playerHand[0].v === playerHand[1].v && gameState.score >= currentBjBet) {
        dom.bjSplitBtn.disabled = false;
    }

    dom.bjMessage.textContent = "Hit or Stand?";
    dom.playerTotal.textContent = getHandValue(playerHand);
    dom.dealerTotal.textContent = "?";
}

// Handles the 'Split' action in Blackjack.
// Deducts an additional bet, creates a new split hand, deals new cards to both hands,
// and updates the UI to show the split hand.
async function bjSplit() {
    gameState.score -= currentBjBet;
    isSplit = true;
    activeHandIndex = 0;
    dom.bjSplitBtn.disabled = true;
    dom.splitCards.style.display = 'flex';
    dom.splitTotalLabel.style.display = 'block';
    updateDisplay();

    splitHand = [playerHand.pop()];
    playerHand.push(deck.pop());
    splitHand.push(deck.pop());

    dom.bjMessage.textContent = "Hand 1: Hit or Stand?";
    await renderBjHand(playerHand, dom.playerCards, false);
    await renderBjHand(splitHand, dom.splitCards, false);
    dom.playerTotal.textContent = getHandValue(playerHand);
    dom.splitTotal.textContent = getHandValue(splitHand);
}

// Handles the 'Hit' action in Blackjack.
// Deals a new card to the active hand, updates its value, and checks for bust.
async function bjHit() {
    dom.bjSplitBtn.disabled = true;
    const currentHand = activeHandIndex === 0 ? playerHand : splitHand;
    const currentElement = activeHandIndex === 0 ? dom.playerCards : dom.splitCards;
    const currentTotalDisplay = activeHandIndex === 0 ? dom.playerTotal : dom.splitTotal;

    const newCard = deck.pop();
    currentHand.push(newCard);
    
    await addCardToUI(currentHand, newCard, currentElement, false);
    
    const val = getHandValue(currentHand);
    currentTotalDisplay.textContent = val;

    if (val > 21) {
        if (isSplit && activeHandIndex === 0) {
            dom.bjMessage.textContent = "Hand 1 Bust! Switching...";
            bjStand(); // Move to next hand
        } else {
            if (!isSplit) endBj("Bust! Dealer wins.");
            else bjStand(); // Finish hand 2
        }
    }
}

// Handles the 'Stand' action in Blackjack.
// If splitting, moves to the next hand. Otherwise, it's the dealer's turn.
// Dealer draws cards until value is 17 or more, then determines the winner(s) and pays out.
async function bjStand() {
    if (isSplit && activeHandIndex === 0) {
        activeHandIndex = 1;
        dom.bjMessage.textContent = "Hand 2: Hit or Stand?";
        return;
    }

    dom.bjHitBtn.disabled = dom.bjStandBtn.disabled = dom.bjSplitBtn.disabled = true;
    dom.bjMessage.textContent = "Dealer's turn...";

    await renderBjHand(dealerHand, dom.dealerCards, false);
    let dVal = getHandValue(dealerHand);
    dom.dealerTotal.textContent = dVal;

    while (dVal < 17) {
        await sleep(500);
        dealerHand.push(deck.pop());
        await addCardToUI(dealerHand, dealerHand[dealerHand.length - 1], dom.dealerCards, false);
        dVal = getHandValue(dealerHand);
        dom.dealerTotal.textContent = dVal;
    }

    // Payout Logic
    if (isSplit) {
        let winAmount = 0;
        [playerHand, splitHand].forEach(hand => {
            const pVal = getHandValue(hand);
            if (pVal <= 21) {
                if (dVal > 21 || pVal > dVal) winAmount += currentBjBet * 2;
                else if (pVal === dVal) winAmount += currentBjBet;
            }
        });
        endBj(winAmount > 0 ? `Result: $${winAmount}` : "Dealer wins both.", 0, winAmount);
    } else {
        const pVal = getHandValue(playerHand);
        if (pVal > 21) endBj("Bust! Dealer wins.");
        else if (dVal > 21) endBj(`Dealer Busts! You win $${currentBjBet * 2}`, 2);
        else if (pVal > dVal) endBj(`You win $${currentBjBet * 2}!`, 2);
        else if (pVal < dVal) endBj("Dealer wins.");
        else endBj("Push (Tie)", 1);
    }
}

// Ends the Blackjack round, displays the result message, updates the player's score,
// and resets buttons for a new game.
function endBj(msg, mult = 0, flatWin = -1) {
    dom.bjMessage.textContent = msg;
    gameState.score += flatWin >= 0 ? flatWin : Math.floor(currentBjBet * mult);
    dom.bjDealBtn.disabled = false;
    dom.bjHitBtn.disabled = dom.bjStandBtn.disabled = dom.bjSplitBtn.disabled = true;
    updateDisplay();
}

// Updates the text and appearance of a specific casino game button.
// Shows cost if not owned, or "Play" if owned.
function updateCasinoButton(index) {
    const btn = dom.casinoBtns[index];
    const costDisplay = dom.casinoItems[index];
    const game = gameState.casinoGames[index];

    if (game.owned) {
        costDisplay.textContent = `Status: Owned`;
        btn.textContent = `Play`;
        btn.style.background = '#4CAF50';
    } else {
        costDisplay.textContent = `Cost: $${game.cost}`;
        btn.textContent = `Buy`;
    }
}

// Creates a new auto-clicker ball element and adds it to the DOM.
// Stores a reference to the ball in `gameState.autoClickerBallsData`.
function createAutoClickerBall(ballNumber) {
    const ball = document.createElement('div');
    ball.className = 'auto-clicker-ball';
    Object.assign(ball.style, {
        width: '10px', height: '10px', borderRadius: '50%',
        background: '#4ecdc4', position: 'fixed', zIndex: '999', boxShadow: '0 0 8px #4ecdc4'
    });

    dom.ballsContainer.appendChild(ball);
    gameState.autoClickerBallsData.push({ element: ball, id: ballNumber });
}

function animate() {
    const rect = dom.clickerBtn.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const time = Date.now() / 16; // Time-based animation for smooth movement
    const totalBalls = gameState.autoClickerBallsData.length;

    if (totalBalls === 0) return requestAnimationFrame(animate);

    gameState.autoClickerBallsData.forEach((ballData, i) => {
        const ball = ballData.element;
        
        const angle = (i / totalBalls) * (Math.PI * 2) + time * 0.02; // Calculate angle for circular motion

        const baseRadius = 100;
        const clickMotion = Math.sin(time * 0.1 + i) * 15;
        const radius = baseRadius + clickMotion + (totalBalls * 0.1);

        x = centerX + Math.cos(angle) * radius;
        y = centerY + Math.sin(angle) * radius;

        ball.style.left = x + 'px';
        ball.style.top = y + 'px';
        ball.style.transform = 'translate(-50%, -50%)';
    });
    requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

// Starts an interval that periodically adds income to the player's score
// based on the number of auto-clicker balls owned.
// Also shows floating text for the income.
function startAutoClickerIncome() {
    setInterval(() => {
        if (gameState.autoClickerBalls > 0) {
            const income = gameState.autoClickerBalls * 3;
            gameState.score += income;
            updateDisplay();
            showFloatingText(income);
        }
    }, 1000);
}

// Sets up event listeners for all upgrade buttons.
// Handles purchasing upgrades, updating costs, applying effects, and changing chip color.
dom.upgradeBtns.forEach((btn, index) => {
    updateUpgradeButton(index);
    btn.addEventListener('click', () => {
        const cost = gameState.currentCosts[index];
        if (gameState.score >= cost) {
            gameState.score -= cost;
            gameState.currentCosts[index] = Math.floor(cost * (index === 1 ? 1.35 : 1.75));
            gameState.purchaseCounts[index]++;

            const nextColor = chipColors[gameState.colorIndex++ % chipColors.length];

            if (index === 0) {
                gameState.clickMultiplier += 0.25;
                if (gameState.purchaseCounts[0] === 3) gameState.clickMultiplier += 0.5;
            } else if (index === 1) {
                gameState.autoClickerBalls++;
                createAutoClickerBall(gameState.autoClickerBalls - 1);
                if (gameState.autoClickerBalls === 1) startAutoClickerIncome();
            } else if (index === 2) {
                gameState.baseClickValue += 10;
            }

            changeChipColor(nextColor);
            updateDisplay();
        } else {
            dom.clickerBtn.style.animation = 'shake 0.2s ease-in-out 0s 2';
            setTimeout(() => dom.clickerBtn.style.animation = '', 400);
        }
    });
});

// Changes the border and shadow color of the main clicker button.
// Used to visually indicate an upgrade purchase.
function changeChipColor(color) {
    dom.clickerBtn.style.borderColor = color;
    dom.clickerBtn.style.boxShadow = `0 12px 32px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.4), inset 0 -2px 4px rgba(0,0,0,0.3), 0 0 0 2px ${color}, 0 0 0 4px ${color}`;
}

dom.casinoBtns.forEach((btn, index) => {
    updateCasinoButton(index);
    // Sets up event listeners for all casino game buttons.
    // Handles purchasing games or opening their respective modals if already owned.
    btn.addEventListener('click', () => {
        const game = gameState.casinoGames[index];

        if (!game.owned) {
            if (gameState.score >= game.cost) {
                gameState.score -= game.cost;
                game.owned = true;
                updateCasinoButton(index);
                updateDisplay();
            } else {
                btn.style.animation = 'shake 0.2s ease-in-out';
                setTimeout(() => btn.style.animation = '', 200);
            }
        } else {
            if (index === 0) {
                openSlots();
            } else if (index === 1) {
                dom.bjModal.style.display = 'flex';
                updateDisplay();
            }
        }
    });
});

// Event listener for the Blackjack 'Deal' button.
dom.bjDealBtn.addEventListener('click', startBlackjack);
// Event listener for the Blackjack 'Hit' button.
dom.bjHitBtn.addEventListener('click', bjHit);
// Event listener for the Blackjack 'Stand' button.
dom.bjStandBtn.addEventListener('click', bjStand);
// Event listener for the Blackjack 'Split' button.
dom.bjSplitBtn.addEventListener('click', bjSplit);
// Event listener to close the Blackjack modal.
dom.closeBjBtn.addEventListener('click', () => dom.bjModal.style.display = 'none');
// Event listener to close the Slots modal.
dom.closeSlotsBtn.addEventListener('click', closeSlots);
// Event listener for the Slots 'Spin' button.
dom.spinBtn.addEventListener('click', spinSlots);
// Global click handler to close modals if clicking outside their content.
window.onclick = (event) => { 
    if (event.target == dom.slotsModal) closeSlots();
    if (event.target == dom.bjModal) dom.bjModal.style.display = 'none';
};

updateDisplay();
