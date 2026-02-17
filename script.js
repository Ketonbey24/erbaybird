const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const mainMenu = document.getElementById("main-menu");
const startButton = document.getElementById("start-button");

canvas.width = 320;
canvas.height = 480;

// --- GÖRSELLER ---
const erbayImg = new Image();
erbayImg.src = 'erbay.png'; 
const muzImg = new Image();
muzImg.src = 'muz.png';
const arkaPlanImg = new Image();
arkaPlanImg.src = 'arka-plan.png'; 
const kralImg = new Image(); 
kralImg.src = 'kral.png'; 

// --- SES EFEKTLERİ ---
const muzSesi = new Audio('muz_sesi.mp3');
const aglamaSesi = new Audio('aglama_sesi.mp3');
const altinSesi = new Audio('altin_sesi.mp3'); // ALTIN BORU SESİ EKLENDİ

// --- OYUN DURUMU ---
let gameStarted = false;
let highScore = localStorage.getItem("erbayBirdHighScore") || 0;

// --- OYUN DEĞİŞKENLERİ ---
let erbay, pipes, bananas, score, frame, showGameOver, bgX, gameSpeed, bgSpeed, pipeCount;

function initVariables() {
    erbay = { x: 50, y: 150, width: 40, height: 40, gravity: 0.15, lift: -4.5, velocity: 0 };
    pipes = [];
    bananas = [];
    score = 0;
    frame = 0;
    pipeCount = 0; 
    showGameOver = false;
    bgX = 0;
    gameSpeed = 1.5;
    bgSpeed = 0.5;
    scoreElement.innerText = "0";
}

// --- KONTROLLER ---
function jump() {
    if (showGameOver) {
        aglamaSesi.pause();
        aglamaSesi.currentTime = 0;
        initVariables();
        return;
    }
    if (gameStarted) {
        erbay.velocity = erbay.lift;
    }
}

startButton.addEventListener("click", () => {
    mainMenu.style.display = "none";
    gameStarted = true;
    initVariables();
});

window.addEventListener("keydown", (e) => { if (e.code === "Space") jump(); });
window.addEventListener("mousedown", jump);
window.addEventListener("touchstart", (e) => { e.preventDefault(); jump(); });

// --- OYUN MANTIĞI ---
function update() {
    if (!gameStarted || showGameOver) return;

    let currentLevelSpeed = gameSpeed + (Math.floor(score / 5) * 0.2);
    let currentBgSpeed = bgSpeed + (Math.floor(score / 5) * 0.1);

    bgX -= currentBgSpeed;
    if (bgX <= -canvas.width) bgX = 0;

    erbay.velocity += erbay.gravity;
    erbay.y += erbay.velocity;

    let spawnInterval = Math.max(80, 150 - (Math.floor(score / 5) * 10));
    if (frame % spawnInterval === 0) {
        pipeCount++; 
        let isGolden = (pipeCount % 7 === 0); 
        
        let gap = 150; 
        let pipeHeight = Math.floor(Math.random() * (canvas.height / 2.5)) + 50;
        
        pipes.push({ x: canvas.width, y: 0, w: 50, h: pipeHeight, golden: isGolden, passed: false });
        pipes.push({ x: canvas.width, y: pipeHeight + gap, w: 50, h: canvas.height, golden: isGolden, passed: false });
        bananas.push({ x: canvas.width + 12, y: pipeHeight + gap / 2 - 12, w: 25, h: 25, collected: false });
    }

    for (let i = pipes.length - 1; i >= 0; i--) {
        pipes[i].x -= currentLevelSpeed; 

        if (!pipes[i].passed && erbay.x > pipes[i].x + pipes[i].w) {
            pipes[i].passed = true;
            if (pipes[i].golden) {
                if (i % 2 === 0) { // Sadece üst boru geçildiğinde sesi çal ve puanı ekle
                    score += 10;
                    altinSesi.currentTime = 0; // Sesi başa sar
                    altinSesi.play(); // ÖZEL ALTIN SESİ ÇALIYOR
                }
            }
            scoreElement.innerText = score;
        }

        if (erbay.x < pipes[i].x + pipes[i].w && erbay.x + erbay.width > pipes[i].x &&
            erbay.y < pipes[i].y + pipes[i].h && erbay.y + erbay.height > pipes[i].y) {
            triggerGameOver();
        }

        if (pipes[i].x + pipes[i].w < 0) pipes.splice(i, 1);
    }

    for (let i = bananas.length - 1; i >= 0; i--) {
        bananas[i].x -= currentLevelSpeed;
        if (!bananas[i].collected && erbay.x < bananas[i].x + bananas[i].w && erbay.x + erbay.width > bananas[i].x &&
            erbay.y < bananas[i].y + bananas[i].h && erbay.y + erbay.height > bananas[i].y) {
            bananas[i].collected = true;
            score++;
            scoreElement.innerText = score;
            muzSesi.currentTime = 0;
            muzSesi.play();
        }
        if (bananas[i].x + bananas[i].w < 0) bananas.splice(i, 1);
    }

    if (erbay.y + erbay.height > canvas.height || erbay.y < 0) triggerGameOver();
    frame++;
}

// --- ÇİZİM ---
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (arkaPlanImg.complete) {
        ctx.drawImage(arkaPlanImg, bgX, 0, canvas.width, canvas.height);
        ctx.drawImage(arkaPlanImg, bgX + canvas.width, 0, canvas.width, canvas.height);
    }

    if (!gameStarted) return;

    if (score >= 100 && kralImg.complete) {
        ctx.drawImage(kralImg, erbay.x, erbay.y, erbay.width, erbay.height);
    } else if (erbayImg.complete) {
        ctx.drawImage(erbayImg, erbay.x, erbay.y, erbay.width, erbay.height);
    }

    pipes.forEach(p => {
        ctx.fillStyle = p.golden ? "#FFD700" : "#2e7d32";
        if(p.golden) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = "yellow";
        } else {
            ctx.shadowBlur = 0;
        }
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.shadowBlur = 0;
    });

    bananas.forEach(b => {
        if (!b.collected && muzImg.complete) ctx.drawImage(muzImg, b.x, b.y, b.w, b.h);
    });

    if (showGameOver) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "white";
        ctx.font = "bold 32px Arial";
        ctx.textAlign = "center";
        if (score >= 100) {
            ctx.fillStyle = "#ffeb3b";
            ctx.fillText("KRAL ERBAY!", canvas.width / 2, canvas.height / 2 - 80);
        }
        ctx.fillStyle = "white";
        ctx.fillText("ERBAYLANDIN", canvas.width / 2, canvas.height / 2 - 40);
        ctx.font = "24px Arial";
        ctx.fillStyle = "#ffeb3b"; 
        ctx.fillText(`Skor: ${score}`, canvas.width / 2, canvas.height / 2 + 10);
        ctx.fillStyle = "white";
        ctx.font = "20px Arial";
        ctx.fillText(`Rekor: ${highScore}`, canvas.width / 2, canvas.height / 2 + 50);
        ctx.font = "16px Arial";
        ctx.fillText("Tıklayarak Yeniden Dene", canvas.width / 2, canvas.height / 2 + 100);
    }
}

function triggerGameOver() {
    if (!showGameOver) {
        aglamaSesi.play();
        if (score > highScore) {
            highScore = score;
            localStorage.setItem("erbayBirdHighScore", highScore);
        }
    }
    showGameOver = true;
}

let lastTime = 0;
function gameLoop(timestamp) {
    let deltaTime = timestamp - lastTime;
    if (deltaTime > 1000 / 60) { 
        update();
        draw();
        lastTime = timestamp;
    }
    requestAnimationFrame(gameLoop);
}

initVariables();
requestAnimationFrame(gameLoop);