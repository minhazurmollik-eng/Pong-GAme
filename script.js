// Simple Pong - HTML5 Canvas
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const scoreboardPlayer = document.getElementById('playerScore');
  const scoreboardCPU = document.getElementById('cpuScore');

  const width = canvas.width;
  const height = canvas.height;

  // Game objects
  const paddleWidth = 12;
  const paddleHeight = 110;
  const paddleMargin = 14;
  const player = {
    x: paddleMargin,
    y: (height - paddleHeight) / 2,
    width: paddleWidth,
    height: paddleHeight,
    vy: 0,
    speed: 7
  };
  const cpu = {
    x: width - paddleMargin - paddleWidth,
    y: (height - paddleHeight) / 2,
    width: paddleWidth,
    height: paddleHeight,
    speed: 5 // max AI speed
  };

  const ball = {
    x: width / 2,
    y: height / 2,
    r: 8,
    vx: 0,
    vy: 0,
    speed: 6,
    maxSpeed: 14
  };

  let playerScore = 0;
  let cpuScore = 0;
  let running = true;
  let serving = true;
  let serveTimeout = null;

  // Input
  const keys = { ArrowUp: false, ArrowDown: false };
  let lastMouseY = null;
  let mouseActive = false;

  function resetBall(direction = 0) {
    ball.x = width / 2;
    ball.y = height / 2;
    ball.speed = 6;
    // direction: 0 = random, -1 = to player (left), 1 = to cpu (right)
    let angle = (Math.random() * Math.PI / 4) - (Math.PI / 8); // -22.5 to 22.5 deg
    let sign = direction === 0 ? (Math.random() < 0.5 ? -1 : 1) : direction;
    ball.vx = sign * ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
    serving = true;
    if (serveTimeout) clearTimeout(serveTimeout);
    serveTimeout = setTimeout(() => { serving = false; }, 700); // short pause before serve
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function update() {
    if (!running) return;

    // Player movement from keys
    if (keys.ArrowUp) player.y -= player.speed;
    if (keys.ArrowDown) player.y += player.speed;

    // Mouse movement (if mouse used recently)
    if (mouseActive && lastMouseY != null) {
      // center paddle on mouse
      const targetY = lastMouseY - player.height / 2;
      // Smooth movement so arrow keys and mouse feel okay together
      player.y += (targetY - player.y) * 0.25;
    }

    // Clamp paddles to canvas
    player.y = clamp(player.y, 0, height - player.height);
    cpu.y = clamp(cpu.y, 0, height - cpu.height);

    // CPU AI: follow ball with limited speed and some easing
    const cpuCenter = cpu.y + cpu.height / 2;
    const error = (ball.y - cpuCenter);
    // Make CPU slightly imperfect: only track when ball moving toward CPU or near center
    let reaction = 0.12;
    if (ball.vx > 0 || Math.abs(error) < 40) reaction = 0.14;
    // target movement
    cpu.y += clamp(error * reaction, -cpu.speed, cpu.speed);

    // Ball update, unless serving pause
    if (!serving) {
      ball.x += ball.vx;
      ball.y += ball.vy;
    }

    // Top/bottom wall collision
    if (ball.y - ball.r <= 0) {
      ball.y = ball.r;
      ball.vy = -ball.vy;
    } else if (ball.y + ball.r >= height) {
      ball.y = height - ball.r;
      ball.vy = -ball.vy;
    }

    // Paddle collisions - left (player)
    if (ball.x - ball.r <= player.x + player.width) {
      if (ball.y + ball.r >= player.y && ball.y - ball.r <= player.y + player.height) {
        // collision
        ball.x = player.x + player.width + ball.r;
        reflectFromPaddle(player);
      } else if (ball.x - ball.r < 0) {
        // missed -> CPU scores
        cpuScore++;
        updateScore();
        resetBall(1);
      }
    }

    // Paddle collisions - right (CPU)
    if (ball.x + ball.r >= cpu.x) {
      if (ball.y + ball.r >= cpu.y && ball.y - ball.r <= cpu.y + cpu.height) {
        // collision
        ball.x = cpu.x - ball.r;
        reflectFromPaddle(cpu);
      } else if (ball.x + ball.r > width) {
        // missed -> player scores
        playerScore++;
        updateScore();
        resetBall(-1);
      }
    }
  }

  function reflectFromPaddle(paddle) {
    // Calculate hit position relative to paddle center (-1 .. 1)
    const paddleCenter = paddle.y + paddle.height / 2;
    const relativeIntersectY = (ball.y - paddleCenter);
    const normalized = relativeIntersectY / (paddle.height / 2);
    // Max bounce angle (radians)
    const maxBounce = (5 * Math.PI) / 12; // ~75 degrees
    const bounceAngle = normalized * maxBounce;

    // Determine new speed & direction
    const dir = ball.vx < 0 ? 1 : -1; // if ball was moving left, bounce to right and vice versa
    // increase speed slightly
    ball.speed = Math.min(ball.speed * 1.06, ball.maxSpeed);
    ball.vx = dir * ball.speed * Math.cos(bounceAngle);
    ball.vy = ball.speed * Math.sin(bounceAngle);
  }

  function updateScore() {
    scoreboardPlayer.textContent = String(playerScore);
    scoreboardCPU.textContent = String(cpuScore);
  }

  // Drawing helpers
  function draw() {
    // clear
    ctx.clearRect(0, 0, width, height);

    // Background subtle grid / center line
    ctx.fillStyle = '#071022';
    ctx.fillRect(0, 0, width, height);

    // Center dotted line
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Paddles
    drawRoundedRect(player.x, player.y, player.width, player.height, 4, '#bfefff');
    drawRoundedRect(cpu.x, cpu.y, cpu.width, cpu.height, 4, '#ffffff22');

    // Ball
    ctx.beginPath();
    ctx.fillStyle = '#00d1ff';
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    // Scores are in DOM; we can draw small status text on canvas too
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Simple Pong', 8, height - 10);

    // Pause overlay
    if (!running) {
      ctx.fillStyle = 'rgba(2,6,12,0.6)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#fff';
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused', width / 2, height / 2);
    }
  }

  function drawRoundedRect(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  // Loop
  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      running = !running;
      // resume immediately if unpaused
      if (running) {
        requestAnimationFrame(loop);
      }
      e.preventDefault();
      return;
    }
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      keys[e.code] = true;
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      keys[e.code] = false;
      e.preventDefault();
    }
  });

  // Mouse control on canvas
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    lastMouseY = e.clientY - rect.top;
    mouseActive = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouseActive = false;
    lastMouseY = null;
  });

  // Touch controls (simple)
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    lastMouseY = touch.clientY - rect.top;
    mouseActive = true;
  }, { passive: false });
  canvas.addEventListener('touchend', () => {
    mouseActive = false;
    lastMouseY = null;
  });

  // Start game
  resetBall(0);
  updateScore();
  requestAnimationFrame(loop);

  // Expose some controls in console for quick tuning (optional)
  window.__pong = {
    player, cpu, ball, resetBall, setRunning: (r) => { running = r; }
  };

})();
