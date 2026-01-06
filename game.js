class SnakeGame {
    constructor() {
        // 获取DOM元素
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('score');
        this.levelElement = document.getElementById('level');
        this.lengthElement = document.getElementById('length');
        this.gameOverlay = document.getElementById('game-overlay');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.levelCompleteScreen = document.getElementById('level-complete-screen');
        this.finalScoreElement = document.getElementById('final-score');
        
        // 游戏状态
        this.gameState = 'start'; // start, playing, gameOver, levelComplete
        this.score = 0;
        this.level = 1;
        this.snakeLength = 1;
        
        // 游戏参数
        this.gridSize = 15; // 减小网格大小，增加地图细节
        this.speed = 200; // 调整速度，更丝滑的移动
        this.apples = [];
        this.obstacles = [];
        // 关卡背景色
        this.levelColors = [
            '#3498db', // 蓝色 - 关卡1
            '#f39c12', // 橙色 - 关卡2
            '#9b59b6'  // 紫色 - 关卡3
        ];
        // 优化游戏循环，使用requestAnimationFrame替代setTimeout
        this.lastMoveTime = 0;
        this.moveInterval = this.speed;
        
        // 蛇的属性
        this.snake = [];
        this.direction = 'right';
        this.nextDirection = 'right';
        this.moving = false;
        
        // 键盘控制
        this.keys = {};
        
        // 触屏控制
        this.touchStartX = 0;
        this.touchStartY = 0;
        
        // 音频系统
        this.audioContext = null;
        this.initAudio();
        
        // 初始化游戏
        this.init();
    }
 // 初始化音频系统
    initAudio() {
        // 尝试初始化音频上下文
        try {
            window.AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();
        } catch (e) {
            console.log('Web Audio API 不支持: ', e);
            this.audioContext = null;
        }
    }
    
    // 播放吃苹果音效
    playEatSound() {
        if (!this.audioContext) return;
        
        try {
            // 创建振荡器节点
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            // 连接节点
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            // 设置音效参数
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(440, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(880, this.audioContext.currentTime + 0.1);
            oscillator.frequency.exponentialRampToValueAtTime(220, this.audioContext.currentTime + 0.2);
            
            // 设置音量
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
            
            // 播放音效
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.2);
        } catch (e) {
            console.error('播放音效失败: ', e);
        }
    }
    
    // 初始化游戏 - 优化初始化顺序，确保所有元素都正确初始化
    init() {
        // 先设置事件监听器
        this.setupEventListeners();
        
        // 确保canvas尺寸正确
        this.canvas.width = this.canvas.offsetWidth;
        this.canvas.height = this.canvas.offsetHeight;
        
        // 重置游戏状态
        this.resetGame();
        
        // 最后启动游戏循环
        this.gameLoop();
    }
    
    // 设置事件监听器
    setupEventListeners() {
        // 开始游戏按钮
        document.getElementById('start-btn').addEventListener('click', () => {
            // 激活音频上下文（Web Audio API需要用户交互）
            if (this.audioContext && this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
            this.startGame();
        });
        
        // 重新开始按钮
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.restartGame();
        });
        
        // 下一关按钮
        document.getElementById('next-btn').addEventListener('click', () => {
            this.nextLevel();
        });
        
        // 键盘事件
        document.addEventListener('keydown', (e) => {
            this.handleKeyDown(e);
        });
        
        document.addEventListener('keyup', (e) => {
            this.handleKeyUp(e);
        });
        
        // 触屏事件
        this.canvas.addEventListener('touchstart', (e) => {
            this.handleTouchStart(e);
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            this.handleTouchEnd(e);
        });
    }
    
    // 处理键盘按下
    handleKeyDown(e) {
        if (this.gameState !== 'playing') return;
        
        switch(e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                if (this.direction !== 'down') {
                    this.nextDirection = 'up';
                    this.moving = true;
                }
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                if (this.direction !== 'up') {
                    this.nextDirection = 'down';
                    this.moving = true;
                }
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                if (this.direction !== 'right') {
                    this.nextDirection = 'left';
                    this.moving = true;
                }
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                if (this.direction !== 'left') {
                    this.nextDirection = 'right';
                    this.moving = true;
                }
                break;
        }
    }
    
    // 处理键盘松开
    handleKeyUp(e) {
        if (this.gameState !== 'playing') return;
        
        // 松开方向键时停止移动
        switch(e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
            case 'ArrowDown':
            case 's':
            case 'S':
            case 'ArrowLeft':
            case 'a':
            case 'A':
            case 'ArrowRight':
            case 'd':
            case 'D':
                this.moving = false;
                break;
        }
    }
    
    // 处理触摸开始
    handleTouchStart(e) {
        e.preventDefault();
        this.touchStartX = e.touches[0].clientX;
        this.touchStartY = e.touches[0].clientY;
        
        if (this.gameState !== 'playing') return;
        
        const touch = e.touches[0];
        const x = touch.clientX;
        const y = touch.clientY;
        
        // 左半屏控制移动
        if (x < this.canvas.width / 2) {
            if (x < this.canvas.width / 4) {
                // 左半屏左侧 - 向左移动
                if (this.direction !== 'right') {
                    this.nextDirection = 'left';
                    this.moving = true;
                }
            } else {
                // 左半屏右侧 - 向右移动
                if (this.direction !== 'left') {
                    this.nextDirection = 'right';
                    this.moving = true;
                }
            }
        }
        // 右半屏控制跳跃（这里改为控制上下移动）
        else {
            if (y < this.canvas.height / 2) {
                // 右半屏上半部分 - 向上移动
                if (this.direction !== 'down') {
                    this.nextDirection = 'up';
                    this.moving = true;
                }
            } else {
                // 右半屏下半部分 - 向下移动
                if (this.direction !== 'up') {
                    this.nextDirection = 'down';
                    this.moving = true;
                }
            }
        }
    }
    
    // 处理触摸结束
    handleTouchEnd(e) {
        e.preventDefault();
        if (this.gameState !== 'playing') return;
        
        // 触屏松开时停止移动
        this.moving = false;
    }
    
    // 开始游戏
    startGame() {
        // 隐藏开始屏幕
        this.gameOverlay.classList.remove('visible');
        this.startScreen.classList.add('hidden');
        
        // 设置游戏状态
        this.gameState = 'playing';
        this.moving = true;
        
        // 游戏循环已经在init()中启动，无需重复调用
    }
    
    // 重置游戏
    resetGame() {
        // 重置游戏属性
        this.score = 0;
        this.level = 1;
        this.snakeLength = 3; // 初始蛇长度为3
        this.direction = 'right';
        this.nextDirection = 'right';
        this.moving = false;
        
        // 初始化蛇，使用gridSize的整数倍作为坐标
        const startX = this.gridSize * 10;
        const startY = this.gridSize * 10;
        this.snake = [
            { x: startX, y: startY },
            { x: startX - this.gridSize, y: startY },
            { x: startX - this.gridSize * 2, y: startY }
        ];
        
        // 清空苹果和障碍物
        this.apples = [];
        this.obstacles = [];
        
        // 生成苹果和障碍物
        this.generateApples();
        this.generateObstacles();
        
        // 更新UI
        this.updateUI();
    }
    
    // 重新开始游戏
    restartGame() {
        // 隐藏游戏结束屏幕
        this.gameOverScreen.classList.add('hidden');
        this.gameOverlay.classList.remove('visible');
        
        // 重置游戏
        this.resetGame();
        
        // 显示开始屏幕
        this.startScreen.classList.remove('hidden');
        this.gameOverlay.classList.add('visible');
        this.gameState = 'start';
    }
    
    // 进入下一关
    nextLevel() {
        // 增加关卡
        this.level++;
        
        // 增加难度，但保持合理速度
        this.speed = Math.max(150, this.speed - 20);
        this.moveInterval = this.speed;
        
        // 重置蛇的位置，使用gridSize的整数倍
        const startX = this.gridSize * 10;
        const startY = this.gridSize * 10;
        
        // 保留当前蛇的长度，只重置位置
        const currentLength = this.snakeLength;
        this.snake = [
            { x: startX, y: startY },
            { x: startX - this.gridSize, y: startY },
            { x: startX - this.gridSize * 2, y: startY }
        ];
        
        // 恢复当前长度
        this.snakeLength = currentLength;
        this.direction = 'right';
        this.nextDirection = 'right';
        this.moving = true;
        
        // 清空苹果和障碍物
        this.apples = [];
        this.obstacles = [];
        
        // 生成新的苹果和障碍物
        this.generateApples();
        this.generateObstacles();
        
        // 更新UI
        this.updateUI();
        
        // 设置游戏状态
        this.gameState = 'playing';
    }
    
    // 生成苹果
    generateApples() {
        // 根据关卡生成不同数量的苹果
        const appleCount = this.level + 2;
        
        for (let i = 0; i < appleCount; i++) {
            this.generateApple();
        }
    }
    
    // 生成单个苹果 - 优化性能和生成逻辑
    generateApple() {
        let x, y, valid;
        let attempts = 0;
        const maxAttempts = 50; // 限制尝试次数，防止无限循环
        
        // 生成有效的苹果位置
        do {
            valid = true;
            attempts++;
            
            // 生成随机位置
            x = Math.floor(Math.random() * (this.canvas.width / this.gridSize)) * this.gridSize;
            y = Math.floor(Math.random() * (this.canvas.height / this.gridSize)) * this.gridSize;
            
            // 检查是否与蛇重叠
            for (const segment of this.snake) {
                if (segment.x === x && segment.y === y) {
                    valid = false;
                    break;
                }
            }
            
            // 检查是否与障碍物重叠
            if (valid) {
                for (const obstacle of this.obstacles) {
                    if (obstacle.x === x && obstacle.y === y) {
                        valid = false;
                        break;
                    }
                }
            }
            
            // 检查是否与其他苹果重叠
            if (valid) {
                for (const apple of this.apples) {
                    if (apple.x === x && apple.y === y) {
                        valid = false;
                        break;
                    }
                }
            }
            
            // 检查是否在蛇的前方路径上（避免刚生成就被吃掉）
            if (valid) {
                // 检查蛇头前方3个网格内是否有苹果位置
                const head = this.snake[0];
                let isInPath = false;
                
                for (let i = 1; i <= 3; i++) {
                    let checkX = head.x;
                    let checkY = head.y;
                    
                    // 根据当前方向检查前方位置
                    switch (this.direction) {
                        case 'up':
                            checkY = head.y - (i * this.gridSize);
                            break;
                        case 'down':
                            checkY = head.y + (i * this.gridSize);
                            break;
                        case 'left':
                            checkX = head.x - (i * this.gridSize);
                            break;
                        case 'right':
                            checkX = head.x + (i * this.gridSize);
                            break;
                    }
                    
                    if (checkX === x && checkY === y) {
                        isInPath = true;
                        break;
                    }
                }
                
                if (isInPath) {
                    valid = false;
                }
            }
            
            // 如果尝试次数过多，放宽条件
            if (attempts > maxAttempts) {
                // 只检查不与蛇头重叠
                valid = true;
                for (const segment of this.snake.slice(0, 5)) {
                    if (segment.x === x && segment.y === y) {
                        valid = false;
                        break;
                    }
                }
            }
        } while (!valid);
        
        // 随机生成红苹果或绿苹果
        const color = Math.random() > 0.5 ? '#e74c3c' : '#2ecc71';
        
        this.apples.push({ x, y, color });
    }
    
    // 生成障碍物 - 修复初始位置重叠问题
    generateObstacles() {
        // 重新设置关卡难度，减少障碍物数量，更合理的难度曲线
        let obstacleCount;
        switch(this.level) {
            case 1:
                obstacleCount = 2; // 关卡1：少量障碍物，容易上手
                break;
            case 2:
                obstacleCount = 5; // 关卡2：中等障碍物
                break;
            case 3:
                obstacleCount = 8; // 关卡3：较多障碍物，但仍可操作
                break;
            default:
                obstacleCount = Math.floor(this.level * 2);
        }
        
        for (let i = 0; i < obstacleCount; i++) {
            let x, y, valid;
            let attempts = 0;
            const maxAttempts = 30;
            
            // 生成有效的障碍物位置，避免生成在蛇的周围
            do {
                valid = true;
                attempts++;
                
                // 生成随机位置
                x = Math.floor(Math.random() * (this.canvas.width / this.gridSize)) * this.gridSize;
                y = Math.floor(Math.random() * (this.canvas.height / this.gridSize)) * this.gridSize;
                
                // 检查是否与蛇重叠或距离过近
                const minDistance = this.gridSize * 4; // 保持至少4个网格的距离
                for (const segment of this.snake) {
                    const distance = Math.sqrt(
                        Math.pow(segment.x - x, 2) + Math.pow(segment.y - y, 2)
                    );
                    if (distance < minDistance) {
                        valid = false;
                        break;
                    }
                }
                
                // 检查是否与苹果重叠
                for (const apple of this.apples) {
                    if (x === apple.x && y === apple.y) {
                        valid = false;
                        break;
                    }
                }
                
                // 检查是否与其他障碍物重叠
                for (const obstacle of this.obstacles) {
                    if (x === obstacle.x && y === obstacle.y) {
                        valid = false;
                        break;
                    }
                }
                
                // 如果尝试次数过多，放宽条件
                if (attempts > maxAttempts) {
                    break;
                }
            } while (!valid);
            
            // 只添加有效的障碍物
            if (valid) {
                this.obstacles.push({ x, y });
            }
        }
    }
    
    // 更新蛇的位置 - 修复初始即结束的问题
    updateSnake() {
        // 只有按下方向键才移动
        if (!this.moving) return;
        
        // 更新方向
        this.direction = this.nextDirection;
        
        // 创建新的头部
        const head = { ...this.snake[0] };
        
        // 根据方向移动头部
        switch (this.direction) {
            case 'up':
                head.y -= this.gridSize;
                break;
            case 'down':
                head.y += this.gridSize;
                break;
            case 'left':
                head.x -= this.gridSize;
                break;
            case 'right':
                head.x += this.gridSize;
                break;
        }
        
        // 添加新的头部
        this.snake.unshift(head);
        
        // 检查是否吃到苹果
        this.checkAppleCollision();
        
        // 检查是否撞墙或撞到自己
        // 确保蛇至少移动了一步后才检查碰撞，防止初始即结束
        // 添加一个计数器来跟踪蛇移动的步数
        if (!this.moveCount) this.moveCount = 0;
        this.moveCount++;
        
        // 确保蛇至少移动了2步后才检查碰撞
        if (this.moveCount > 2) {
            if (this.checkWallCollision() || this.checkSelfCollision() || this.checkObstacleCollision()) {
                this.gameOver();
                return;
            }
        }
        
        // 检查是否通关
        if (this.apples.length === 0) {
            this.levelComplete();
            return;
        }
        
        // 如果没有吃到苹果，移除尾部
        if (this.snake.length > this.snakeLength) {
            this.snake.pop();
        }
        
        // 不再重置移动状态，保持连续移动
        // this.moving = false;
    }
    
    // 检查是否吃到苹果 - 使用更灵活的碰撞检测
    checkAppleCollision() {
        const head = this.snake[0];
        
        for (let i = 0; i < this.apples.length; i++) {
            const apple = this.apples[i];
            
            // 使用更灵活的碰撞检测，检查蛇头是否与苹果重叠
            const headLeft = head.x;
            const headRight = head.x + this.gridSize;
            const headTop = head.y;
            const headBottom = head.y + this.gridSize;
            
            const appleLeft = apple.x;
            const appleRight = apple.x + this.gridSize;
            const appleTop = apple.y;
            const appleBottom = apple.y + this.gridSize;
            
            if (
                headLeft < appleRight &&
                headRight > appleLeft &&
                headTop < appleBottom &&
                headBottom > appleTop
            ) {
                // 播放吃苹果音效
                this.playEatSound();
                
                // 添加吃苹果粒子效果
                this.addParticles(
                    apple.x + this.gridSize / 2,
                    apple.y + this.gridSize / 2,
                    apple.color,
                    8
                );
                
                // 移除被吃掉的苹果
                this.apples.splice(i, 1);
                
                // 增加蛇的长度
                this.snakeLength++;
                
                // 增加分数
                this.score += 10;
                
                // 生成新的苹果
                this.generateApple();
                
                // 更新UI
                this.updateUI();
                break;
            }
        }
    }
    
    // 检查是否撞墙 - 修复初始即结束的问题
    checkWallCollision() {
        const head = this.snake[0];
        
        // 确保蛇头完全在画布内
        // 使用更严格的边界检查，避免初始位置碰撞
        return (
            head.x <= 0 ||
            head.x + this.gridSize >= this.canvas.width ||
            head.y <= 0 ||
            head.y + this.gridSize >= this.canvas.height
        );
    }
    
    // 检查是否撞到自己 - 优化性能，减少不必要的检查
    checkSelfCollision() {
        const head = this.snake[0];
        
        // 只检查蛇头周围的几个身体段，而不是整个蛇身
        // 因为蛇只能向前移动，只能撞到前面的身体段
        const checkSegments = Math.min(this.snake.length, 10); // 最多检查前10个身体段
        
        for (let i = 1; i < checkSegments; i++) {
            if (head.x === this.snake[i].x && head.y === this.snake[i].y) {
                return true;
            }
        }
        
        return false;
    }
    
    // 检查是否撞到障碍物 - 优化性能，使用矩形碰撞检测
    checkObstacleCollision() {
        const head = this.snake[0];
        const headLeft = head.x;
        const headRight = head.x + this.gridSize;
        const headTop = head.y;
        const headBottom = head.y + this.gridSize;
        
        for (const obstacle of this.obstacles) {
            const obstacleLeft = obstacle.x;
            const obstacleRight = obstacle.x + this.gridSize;
            const obstacleTop = obstacle.y;
            const obstacleBottom = obstacle.y + this.gridSize;
            
            if (
                headLeft < obstacleRight &&
                headRight > obstacleLeft &&
                headTop < obstacleBottom &&
                headBottom > obstacleTop
            ) {
                return true;
            }
        }
        
        return false;
    }
    
    // 游戏结束
    gameOver() {
        // 设置游戏状态
        this.gameState = 'gameOver';
        
        // 更新最终得分
        this.finalScoreElement.textContent = `最终得分: ${this.score}`;
        
        // 显示游戏结束屏幕
        this.gameOverScreen.classList.remove('hidden');
        this.gameOverlay.classList.add('visible');
    }
    
    // 关卡完成
    levelComplete() {
        // 检查是否完成所有关卡
        if (this.level >= 3) {
            // 显示游戏结束屏幕（通关）
            this.finalScoreElement.textContent = `恭喜通关！总得分: ${this.score}`;
            this.gameOverScreen.classList.remove('hidden');
            this.gameOverlay.classList.add('visible');
            this.gameState = 'gameOver';
        } else {
            // 自动进入下一关，无需弹窗确认
            setTimeout(() => {
                this.nextLevel();
            }, 1000); // 1秒后自动进入下一关
        }
    }
    
    // 更新UI
    updateUI() {
        this.scoreElement.textContent = `得分: ${this.score}`;
        this.levelElement.textContent = `关卡: ${this.level}`;
        this.lengthElement.textContent = `长度: ${this.snakeLength}`;
    }
    
    // 绘制游戏 - 优化绘制顺序和添加粒子效果
    draw() {
        // 清空画布，使用当前关卡的背景色
        const bgColor = this.levelColors[this.level - 1] || '#16a085';
        this.ctx.fillStyle = bgColor;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格
        this.drawGrid();
        
        // 绘制障碍物
        this.drawObstacles();
        
        // 绘制苹果
        this.drawApples();
        
        // 绘制蛇
        this.drawSnake();
        
        // 绘制粒子效果
        this.drawParticles();
    }
    
    // 绘制网格
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        // 绘制垂直线
        for (let x = 0; x <= this.canvas.width; x += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        // 绘制水平线
        for (let y = 0; y <= this.canvas.height; y += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }
    
    // 绘制蛇 - 优化视觉效果，添加平滑过渡
    drawSnake() {
        for (let i = 0; i < this.snake.length; i++) {
            const segment = this.snake[i];
            
            // 绘制蛇身
            if (i === 0) {
                // 蛇头（红色毛绒效果）
                // 绘制蛇头阴影
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
                this.ctx.fillRect(segment.x + 1, segment.y + 1, this.gridSize, this.gridSize);
                
                // 绘制蛇头主体
                this.ctx.fillStyle = '#e74c3c';
                this.ctx.fillRect(segment.x, segment.y, this.gridSize, this.gridSize);
                
                // 绘制蛇头高光效果
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
                this.ctx.fillRect(segment.x + 5, segment.y + 5, this.gridSize - 10, this.gridSize - 10);
                
                // 绘制蛇眼 - 更生动的眼睛
                this.ctx.fillStyle = 'white';
                this.ctx.fillRect(segment.x + 4, segment.y + 4, 5, 5);
                this.ctx.fillRect(segment.x + 11, segment.y + 4, 5, 5);
                
                // 绘制眼珠，随方向变化位置
                this.ctx.fillStyle = 'black';
                if (this.direction === 'right') {
                    this.ctx.fillRect(segment.x + 8, segment.y + 5, 3, 3);
                    this.ctx.fillRect(segment.x + 15, segment.y + 5, 3, 3);
                } else if (this.direction === 'left') {
                    this.ctx.fillRect(segment.x + 5, segment.y + 5, 3, 3);
                    this.ctx.fillRect(segment.x + 12, segment.y + 5, 3, 3);
                } else if (this.direction === 'up') {
                    this.ctx.fillRect(segment.x + 6, segment.y + 5, 3, 3);
                    this.ctx.fillRect(segment.x + 13, segment.y + 5, 3, 3);
                } else {
                    this.ctx.fillRect(segment.x + 6, segment.y + 7, 3, 3);
                    this.ctx.fillRect(segment.x + 13, segment.y + 7, 3, 3);
                }
            } else {
                // 蛇身 - 渐变效果
                // 绘制蛇身阴影
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
                this.ctx.fillRect(segment.x + 1, segment.y + 1, this.gridSize, this.gridSize);
                
                // 蛇身颜色随长度变化，尾部逐渐变浅
                const bodyColorIntensity = 1 - (i / this.snake.length) * 0.3;
                this.ctx.fillStyle = `rgba(192, 57, 43, ${bodyColorIntensity})`;
                this.ctx.fillRect(segment.x, segment.y, this.gridSize, this.gridSize);
                
                // 绘制蛇身纹理 - 更细腻的效果
                this.ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + (i / this.snake.length) * 0.2})`;
                this.ctx.fillRect(segment.x + 3, segment.y + 3, this.gridSize - 6, this.gridSize - 6);
                
                // 绘制蛇身节段线
                this.ctx.strokeStyle = `rgba(0, 0, 0, ${0.1 + (i / this.snake.length) * 0.1})`;
                this.ctx.lineWidth = 1;
                this.ctx.strokeRect(segment.x, segment.y, this.gridSize, this.gridSize);
            }
        }
    }
    
    // 绘制苹果 - 优化视觉效果，添加动态效果
    drawApples() {
        for (const apple of this.apples) {
            // 添加苹果呼吸效果
            const time = Date.now() / 1000;
            const pulse = Math.sin(time * 3) * 0.05 + 1;
            const scaledSize = this.gridSize * pulse;
            const offset = (this.gridSize - scaledSize) / 2;
            
            // 绘制苹果阴影
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            this.ctx.fillRect(apple.x + 1, apple.y + 1, this.gridSize, this.gridSize);
            
            // 绘制苹果主体 - 更圆润的苹果
            this.ctx.fillStyle = apple.color;
            this.ctx.fillRect(apple.x + offset, apple.y + offset, scaledSize, scaledSize);
            
            // 绘制苹果高光
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.fillRect(apple.x + 4, apple.y + 4, this.gridSize - 8, this.gridSize - 8);
            
            // 绘制苹果纹理 - 放射状线条
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            this.ctx.lineWidth = 1;
            for (let i = 0; i < 4; i++) {
                this.ctx.beginPath();
                this.ctx.moveTo(apple.x + this.gridSize / 2, apple.y + this.gridSize / 2);
                this.ctx.lineTo(
                    apple.x + this.gridSize / 2 + Math.cos(i * Math.PI / 2) * (this.gridSize / 2 - 3),
                    apple.y + this.gridSize / 2 + Math.sin(i * Math.PI / 2) * (this.gridSize / 2 - 3)
                );
                this.ctx.stroke();
            }
            
            // 绘制苹果蒂
            this.ctx.fillStyle = '#27ae60';
            this.ctx.fillRect(apple.x + 7, apple.y + 2, 4, 4);
        }
    }
    
    // 绘制障碍物 - 优化视觉效果，添加3D效果
    drawObstacles() {
        for (const obstacle of this.obstacles) {
            // 绘制障碍物阴影
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            this.ctx.fillRect(obstacle.x + 1, obstacle.y + 1, this.gridSize, this.gridSize);
            
            // 绘制障碍物主体 - 深色石块效果
            this.ctx.fillStyle = '#34495e';
            this.ctx.fillRect(obstacle.x, obstacle.y, this.gridSize, this.gridSize);
            
            // 绘制障碍物纹理 - 更立体的效果
            this.ctx.strokeStyle = '#2c3e50';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(obstacle.x + 2, obstacle.y + 2, this.gridSize - 4, this.gridSize - 4);
            
            // 绘制障碍物高光
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            this.ctx.fillRect(obstacle.x + 3, obstacle.y + 3, this.gridSize - 6, this.gridSize - 6);
            
            // 添加石块纹理线
            this.ctx.strokeStyle = '#2c3e50';
            this.ctx.lineWidth = 1;
            this.ctx.beginPath();
            this.ctx.moveTo(obstacle.x + 5, obstacle.y + 5);
            this.ctx.lineTo(obstacle.x + this.gridSize - 5, obstacle.y + this.gridSize - 5);
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.moveTo(obstacle.x + this.gridSize - 5, obstacle.y + 5);
            this.ctx.lineTo(obstacle.x + 5, obstacle.y + this.gridSize - 5);
            this.ctx.stroke();
        }
    }
    
    // 粒子系统 - 优化游戏反馈
    drawParticles() {
        if (!this.particles) this.particles = [];
        
        // 绘制并更新粒子
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            
            // 更新粒子位置
            particle.x += particle.vx;
            particle.y += particle.vy;
            
            // 减少粒子生命值
            particle.life -= 0.02;
            
            // 绘制粒子
            this.ctx.fillStyle = particle.color;
            this.ctx.globalAlpha = particle.life;
            this.ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
            
            // 移除死亡粒子
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
        
        // 恢复透明度
        this.ctx.globalAlpha = 1;
    }
    
    // 添加粒子效果
    addParticles(x, y, color, count = 5) {
        if (!this.particles) this.particles = [];
        
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                size: Math.random() * 4 + 2,
                color: color,
                life: 1
            });
        }
    }
    
    // 游戏主循环 - 优化性能和稳定性
    gameLoop(currentTime = 0) {
        try {
            // 绘制游戏
            this.draw();
            
            // 更新游戏状态
            if (this.gameState === 'playing') {
                // 控制移动间隔，确保稳定的移动速度
                if (currentTime - this.lastMoveTime >= this.moveInterval) {
                    this.updateSnake();
                    this.lastMoveTime = currentTime;
                }
            }
        } catch (error) {
            console.error('游戏错误:', error);
            // 防止游戏崩溃，重置游戏状态
            this.gameState = 'gameOver';
            this.gameOverScreen.classList.remove('hidden');
            this.gameOverlay.classList.add('visible');
        }
        
        // 递归调用游戏循环
        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// 游戏初始化
window.addEventListener('load', () => {
    new SnakeGame();
});