// 游戏状态
const gameState = {
    playerWins: 0,
    aiWins: 0,
    ties: 0,
    totalRounds: 0,
    currentPersonality: 'balanced',
    playerHistory: [],
    isPlaying: false
};

// AI性格配置
const aiPersonalities = {
    balanced: {
        name: '均衡型',
        description: 'AI会随机选择，但会稍微针对玩家最常用的选择',
        baseProbabilities: { rock: 0.33, paper: 0.33, scissors: 0.34 },
        adaptationRate: 0.1
    },
    conservative: {
        name: '保守型',
        description: 'AI倾向于出石头，防守型策略',
        baseProbabilities: { rock: 0.5, paper: 0.25, scissors: 0.25 },
        adaptationRate: 0.05
    },
    aggressive: {
        name: '激进型',
        description: 'AI倾向于出布，攻击型策略',
        baseProbabilities: { rock: 0.25, paper: 0.5, scissors: 0.25 },
        adaptationRate: 0.15
    },
    mimic: {
        name: '模仿型',
        description: 'AI会模仿玩家的模式或针对玩家习惯',
        baseProbabilities: { rock: 0.33, paper: 0.33, scissors: 0.34 },
        adaptationRate: 0.2
    }
};

// DOM元素
const playerIcon = document.getElementById('player-icon');
const aiIcon = document.getElementById('ai-icon');
const resultText = document.getElementById('result-text');
const playerWinsEl = document.getElementById('player-wins');
const aiWinsEl = document.getElementById('ai-wins');
const tiesEl = document.getElementById('ties');
const totalRoundsEl = document.getElementById('total-rounds');
const personalitySelect = document.getElementById('personality-select');
const resetBtn = document.getElementById('reset-btn');
const choiceButtons = document.querySelectorAll('.choice-btn');

// AI分析元素
const rockProb = document.getElementById('rock-prob');
const paperProb = document.getElementById('paper-prob');
const scissorsProb = document.getElementById('scissors-prob');
const rockPercent = document.getElementById('rock-percent');
const paperPercent = document.getElementById('paper-percent');
const scissorsPercent = document.getElementById('scissors-percent');
const aiHint = document.getElementById('ai-hint');

// 初始化游戏
function initGame() {
    // 设置事件监听器
    choiceButtons.forEach(button => {
        button.addEventListener('click', () => {
            const choice = button.getAttribute('data-choice');
            playRound(choice);
        });
    });

    personalitySelect.addEventListener('change', (e) => {
        gameState.currentPersonality = e.target.value;
        updateAIAnalysis();
    });

    resetBtn.addEventListener('click', resetGame);

    // 初始化AI分析
    updateAIAnalysis();
}

// 进行一轮游戏
function playRound(playerChoice) {
    if (gameState.isPlaying) return;
    
    gameState.isPlaying = true;
    
    // 显示玩家选择
    showPlayerChoice(playerChoice);
    
    // AI做出选择
    const aiChoice = makeAIChoice();
    
    // 显示AI选择（延迟一点增加悬念）
    setTimeout(() => {
        showAIChoice(aiChoice);
        
        // 判断结果
        const result = determineWinner(playerChoice, aiChoice);
        
        // 更新游戏状态
        updateGameState(result, playerChoice);
        
        // 显示结果
        showResult(result);
        
        // 更新AI分析
        updateAIAnalysis();
        
        // 重置游戏状态
        setTimeout(() => {
            gameState.isPlaying = false;
        }, 1000);
    }, 1000);
}

// 显示玩家选择
function showPlayerChoice(choice) {
    playerIcon.textContent = getChoiceIcon(choice);
    playerIcon.parentElement.classList.add('pulse');
    setTimeout(() => {
        playerIcon.parentElement.classList.remove('pulse');
    }, 500);
}

// 显示AI选择
function showAIChoice(choice) {
    aiIcon.textContent = getChoiceIcon(choice);
    aiIcon.parentElement.classList.add('pulse');
    setTimeout(() => {
        aiIcon.parentElement.classList.remove('pulse');
    }, 500);
}

// 获取选择图标
function getChoiceIcon(choice) {
    switch (choice) {
        case 'rock': return '✊';
        case 'paper': return '✋';
        case 'scissors': return '✌️';
        default: return '?';
    }
}

// AI做出选择
function makeAIChoice() {
    const personality = aiPersonalities[gameState.currentPersonality];
    let probabilities = { ...personality.baseProbabilities };
    
    // 根据玩家历史调整概率
    if (gameState.playerHistory.length > 0) {
        adaptProbabilities(probabilities, personality);
    }
    
    // 根据概率随机选择
    const random = Math.random();
    let cumulativeProbability = 0;
    
    for (const [choice, probability] of Object.entries(probabilities)) {
        cumulativeProbability += probability;
        if (random < cumulativeProbability) {
            return choice;
        }
    }
    
    return 'rock'; // 默认返回石头
}

// 根据玩家历史调整概率
function adaptProbabilities(probabilities, personality) {
    // 统计玩家选择
    const playerChoiceCount = { rock: 0, paper: 0, scissors: 0 };
    
    gameState.playerHistory.forEach(choice => {
        playerChoiceCount[choice]++;
    });
    
    const totalChoices = gameState.playerHistory.length;
    
    // 根据AI性格调整策略
    switch (gameState.currentPersonality) {
        case 'balanced':
            // 均衡型：稍微针对玩家最常用的选择
            adaptToPlayerFrequentChoice(probabilities, playerChoiceCount, totalChoices, personality.adaptationRate);
            break;
            
        case 'conservative':
            // 保守型：保持原有倾向，略微调整
            adaptToPlayerFrequentChoice(probabilities, playerChoiceCount, totalChoices, personality.adaptationRate * 0.5);
            break;
            
        case 'aggressive':
            // 激进型：更积极地针对玩家最常用的选择
            adaptToPlayerFrequentChoice(probabilities, playerChoiceCount, totalChoices, personality.adaptationRate * 1.5);
            break;
            
        case 'mimic':
            // 模仿型：模仿玩家模式或针对玩家习惯
            if (Math.random() < 0.6 && gameState.playerHistory.length > 0) {
                // 60%概率模仿玩家上一次选择
                const lastChoice = gameState.playerHistory[gameState.playerHistory.length - 1];
                probabilities[lastChoice] += personality.adaptationRate;
                normalizeProbabilities(probabilities);
            } else {
                // 40%概率针对玩家最常用的选择
                adaptToPlayerFrequentChoice(probabilities, playerChoiceCount, totalChoices, personality.adaptationRate);
            }
            break;
    }
}

// 针对玩家最常用的选择调整概率
function adaptToPlayerFrequentChoice(probabilities, playerChoiceCount, totalChoices, adaptationRate) {
    // 找出玩家最常用的选择
    let mostFrequentChoice = 'rock';
    let maxCount = 0;
    
    for (const [choice, count] of Object.entries(playerChoiceCount)) {
        if (count > maxCount) {
            maxCount = count;
            mostFrequentChoice = choice;
        }
    }
    
    // 增加克制玩家最常用选择的概率
    const counterChoice = getCounterChoice(mostFrequentChoice);
    probabilities[counterChoice] += adaptationRate;
    
    // 重新归一化概率
    normalizeProbabilities(probabilities);
}

// 获取克制指定选择的选项
function getCounterChoice(choice) {
    switch (choice) {
        case 'rock': return 'paper'; // 布克石头
        case 'paper': return 'scissors'; // 剪刀克布
        case 'scissors': return 'rock'; // 石头克剪刀
        default: return 'rock';
    }
}

// 归一化概率
function normalizeProbabilities(probabilities) {
    const total = Object.values(probabilities).reduce((sum, prob) => sum + prob, 0);
    
    for (const choice in probabilities) {
        probabilities[choice] /= total;
    }
}

// 判断游戏结果
function determineWinner(playerChoice, aiChoice) {
    if (playerChoice === aiChoice) return 'tie';
    
    if (
        (playerChoice === 'rock' && aiChoice === 'scissors') ||
        (playerChoice === 'paper' && aiChoice === 'rock') ||
        (playerChoice === 'scissors' && aiChoice === 'paper')
    ) {
        return 'win';
    }
    
    return 'lose';
}

// 更新游戏状态
function updateGameState(result, playerChoice) {
    gameState.totalRounds++;
    gameState.playerHistory.push(playerChoice);
    
    // 限制历史记录长度
    if (gameState.playerHistory.length > 10) {
        gameState.playerHistory.shift();
    }
    
    switch (result) {
        case 'win':
            gameState.playerWins++;
            break;
        case 'lose':
            gameState.aiWins++;
            break;
        case 'tie':
            gameState.ties++;
            break;
    }
    
    // 更新UI
    playerWinsEl.textContent = gameState.playerWins;
    aiWinsEl.textContent = gameState.aiWins;
    tiesEl.textContent = gameState.ties;
    totalRoundsEl.textContent = gameState.totalRounds;
}

// 显示结果
function showResult(result) {
    resultText.textContent = getResultText(result);
    resultText.className = 'result-text';
    
    switch (result) {
        case 'win':
            resultText.classList.add('win');
            break;
        case 'lose':
            resultText.classList.add('lose');
            break;
        case 'tie':
            resultText.classList.add('tie');
            break;
    }
}

// 获取结果文本
function getResultText(result) {
    switch (result) {
        case 'win': return '你赢了!';
        case 'lose': return 'AI赢了!';
        case 'tie': return '平局!';
        default: return '准备开始';
    }
}

// 更新AI分析
function updateAIAnalysis() {
    const personality = aiPersonalities[gameState.currentPersonality];
    let probabilities = { ...personality.baseProbabilities };
    
    // 根据玩家历史调整概率
    if (gameState.playerHistory.length > 0) {
        adaptProbabilities(probabilities, personality);
    }
    
    // 更新概率显示
    updateProbabilityDisplay(probabilities);
    
    // 更新AI提示
    updateAIHint(probabilities);
}

// 更新概率显示
function updateProbabilityDisplay(probabilities) {
    // 更新概率条
    rockProb.style.width = `${probabilities.rock * 100}%`;
    paperProb.style.width = `${probabilities.paper * 100}%`;
    scissorsProb.style.width = `${probabilities.scissors * 100}%`;
    
    // 更新百分比文本
    rockPercent.textContent = `${Math.round(probabilities.rock * 100)}%`;
    paperPercent.textContent = `${Math.round(probabilities.paper * 100)}%`;
    scissorsPercent.textContent = `${Math.round(probabilities.scissors * 100)}%`;
}

// 更新AI提示
function updateAIHint(probabilities) {
    // 找出AI最可能的选择
    let mostLikelyChoice = 'rock';
    let maxProbability = 0;
    
    for (const [choice, probability] of Object.entries(probabilities)) {
        if (probability > maxProbability) {
            maxProbability = probability;
            mostLikelyChoice = choice;
        }
    }
    
    // 获取克制AI最可能选择的选项
    const recommendedChoice = getCounterChoice(mostLikelyChoice);
    
    // 更新提示文本
    aiHint.innerHTML = `<p>提示: AI可能出${getChoiceName(mostLikelyChoice)} (${Math.round(maxProbability * 100)}%)，建议出${getChoiceName(recommendedChoice)}</p>`;
}

// 获取选择名称
function getChoiceName(choice) {
    switch (choice) {
        case 'rock': return '石头';
        case 'paper': return '布';
        case 'scissors': return '剪刀';
        default: return '未知';
    }
}

// 重置游戏
function resetGame() {
    gameState.playerWins = 0;
    gameState.aiWins = 0;
    gameState.ties = 0;
    gameState.totalRounds = 0;
    gameState.playerHistory = [];
    
    // 更新UI
    playerWinsEl.textContent = '0';
    aiWinsEl.textContent = '0';
    tiesEl.textContent = '0';
    totalRoundsEl.textContent = '0';
    
    playerIcon.textContent = '?';
    aiIcon.textContent = '?';
    resultText.textContent = '准备开始';
    resultText.className = 'result-text';
    
    // 更新AI分析
    updateAIAnalysis();
}

// 初始化游戏
initGame();