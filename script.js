document.addEventListener("DOMContentLoaded", function () {
  // Элементы игры
  const gameBoard = document.getElementById("gameBoard");
  const currentTurn = document.getElementById("currentTurn");
  const restartBtn = document.getElementById("restartBtn");
  const botConfigBtn = document.getElementById("botConfig");
  const resultOverlay = document.getElementById("resultOverlay");
  const resultModal = document.getElementById("resultModal");
  const resultIcon = document.getElementById("resultIcon");
  const resultTitle = document.getElementById("resultTitle");
  const promoCode = document.getElementById("promoCode");
  const resultMessage = document.getElementById("resultMessage");
  const closeResultBtn = document.getElementById("closeResultBtn");
  const notification = document.getElementById("notification");
  const notificationIcon = document.getElementById("notificationIcon");
  const notificationText = document.getElementById("notificationText");

  // Элементы конфигурации Telegram
  const botTokenInput = document.getElementById("botToken");
  const chatIdInput = document.getElementById("chatId");
  const testBotBtn = document.getElementById("testBotBtn");

  // Переменные игры
  let board = ["", "", "", "", "", "", "", "", ""];
  let currentPlayer = "X";
  let gameActive = true;
  let botDifficulty = "medium";

  // Сообщения
  const winMessages = [
    "Поздравляем! Вы выиграли!",
    "Браво! Вы одержали победу!",
    "Ура! Вы победили компьютер!",
    "Великолепно! Вы выиграли эту партию!",
  ];

  const loseMessages = [
    "Компьютер оказался сильнее в этот раз.",
    "Не повезло! Попробуйте ещё раз.",
    "Компьютер выиграл, но вы сможете взять реванш!",
    "В следующий раз обязательно получится!",
  ];

  const drawMessages = [
    "Ничья! Игра была напряжённой.",
    "Равная борьба! Ничья.",
    "Никто не смог победить в этой партии.",
    "Оба игрока сыграли brilliantly! Ничья.",
  ];

  // Паттерны победы
  const winPatterns = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  // Загрузка сохраненных настроек Telegram
  function loadTelegramConfig() {
    const savedToken = localStorage.getItem("ticTacToeBotToken");
    const savedChatId = localStorage.getItem("ticTacToeChatId");

    if (savedToken) botTokenInput.value = savedToken;
    if (savedChatId) chatIdInput.value = savedChatId;
  }

  // Сохранение настроек Telegram
  function saveTelegramConfig() {
    const token = botTokenInput.value.trim();
    const chatId = chatIdInput.value.trim();

    if (token) localStorage.setItem("ticTacToeBotToken", token);
    if (chatId) localStorage.setItem("ticTacToeChatId", chatId);
  }

  // Отправка сообщения в Telegram
  async function sendTelegramMessage(message) {
    const token = botTokenInput.value.trim();
    const chatId = chatIdInput.value.trim();

    // Проверка наличия данных
    if (!token || !chatId) {
      showNotification("Ошибка: Заполните токен и Chat ID", "error");
      return false;
    }

    try {
      // Отправка запроса к API Telegram
      const response = await fetch(
        `https://api.telegram.org/bot${token}/sendMessage`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: "HTML",
          }),
        }
      );

      const data = await response.json();

      if (data.ok) {
        showNotification("Сообщение отправлено в Telegram!", "success");
        return true;
      } else {
        showNotification(`Ошибка: ${data.description}`, "error");
        return false;
      }
    } catch (error) {
      showNotification("Ошибка сети при отправке сообщения", "error");
      console.error("Ошибка отправки в Telegram:", error);
      return false;
    }
  }

  // Тестирование подключения к боту
  async function testTelegramConnection() {
    const token = botTokenInput.value.trim();
    const chatId = chatIdInput.value.trim();

    if (!token || !chatId) {
      showNotification("Заполните токен и Chat ID", "warning");
      return;
    }

    showNotification("Проверка подключения...", "warning");

    try {
      const response = await fetch(
        `https://api.telegram.org/bot${token}/getMe`
      );
      const data = await response.json();

      if (data.ok) {
        // Сохраняем настройки
        saveTelegramConfig();

        // Пробуем отправить тестовое сообщение
        const sent = await sendTelegramMessage(
          "✅ Подключение успешно! Бот готов получать уведомления о результатах игры в крестики-нолики."
        );

        if (sent) {
          showNotification("Бот подключен успешно!", "success");
        }
      } else {
        showNotification(`Ошибка: ${data.description}`, "error");
      }
    } catch (error) {
      showNotification("Ошибка подключения к Telegram API", "error");
      console.error("Ошибка тестирования подключения:", error);
    }
  }

  // Показать уведомление
  function showNotification(message, type = "success") {
    notificationText.textContent = message;

    // Устанавливаем иконку в зависимости от типа
    notificationIcon.className = "fas";
    if (type === "success") {
      notificationIcon.classList.add("fa-check-circle");
      notification.classList.remove("error", "warning");
    } else if (type === "error") {
      notificationIcon.classList.add("fa-exclamation-circle");
      notification.classList.add("error");
      notification.classList.remove("warning");
    } else if (type === "warning") {
      notificationIcon.classList.add("fa-exclamation-triangle");
      notification.classList.add("warning");
      notification.classList.remove("error");
    }

    notification.classList.add("active");

    // Скрываем уведомление через 4 секунды
    setTimeout(() => {
      notification.classList.remove("active");
    }, 4000);
  }

  // Инициализация игрового поля
  function initializeBoard() {
    gameBoard.innerHTML = "";

    for (let i = 0; i < 9; i++) {
      const cell = document.createElement("div");
      cell.classList.add("cell");
      cell.dataset.index = i;
      cell.addEventListener("click", () => handleCellClick(i));
      gameBoard.appendChild(cell);
    }

    updateGameStatus();
  }

  // Обработка клика по ячейке
  function handleCellClick(index) {
    if (!gameActive || board[index] !== "") return;

    // Ход игрока
    makeMove(index, "X");

    // Проверка на победу или ничью после хода игрока
    if (checkWin("X")) {
      endGame("win");
      return;
    }

    if (checkDraw()) {
      endGame("draw");
      return;
    }

    // Ход компьютера
    currentTurn.textContent = "Ход компьютера...";
    setTimeout(makeBotMove, 800);
  }

  // Сделать ход
  function makeMove(index, player) {
    board[index] = player;
    const cell = document.querySelector(`.cell[data-index="${index}"]`);
    cell.textContent = player;
    cell.classList.add(player.toLowerCase());
    cell.style.pointerEvents = "none";

    updateGameStatus();
  }

  // Ход компьютера
  function makeBotMove() {
    if (!gameActive) return;

    let moveIndex;

    if (botDifficulty === "easy") {
      moveIndex = getRandomMove();
    } else if (botDifficulty === "medium") {
      moveIndex = getMediumMove();
    } else {
      moveIndex = getBestMove();
    }

    makeMove(moveIndex, "O");

    if (checkWin("O")) {
      endGame("lose");
      return;
    }

    if (checkDraw()) {
      endGame("draw");
      return;
    }

    currentTurn.textContent = "Ваш ход";
  }

  // Получить случайный ход
  function getRandomMove() {
    const emptyCells = board
      .map((cell, index) => (cell === "" ? index : null))
      .filter((val) => val !== null);

    return emptyCells[Math.floor(Math.random() * emptyCells.length)];
  }

  // Получить ход для среднего уровня
  function getMediumMove() {
    // Попробовать выиграть
    for (let pattern of winPatterns) {
      const [a, b, c] = pattern;
      if (board[a] === "O" && board[b] === "O" && board[c] === "") return c;
      if (board[a] === "O" && board[c] === "O" && board[b] === "") return b;
      if (board[b] === "O" && board[c] === "O" && board[a] === "") return a;
    }

    // Блокировать игрока
    for (let pattern of winPatterns) {
      const [a, b, c] = pattern;
      if (board[a] === "X" && board[b] === "X" && board[c] === "") return c;
      if (board[a] === "X" && board[c] === "X" && board[b] === "") return b;
      if (board[b] === "X" && board[c] === "X" && board[a] === "") return a;
    }

    return getRandomMove();
  }

  // Минимакс алгоритм для сложного уровня
  function getBestMove() {
    // Проверить, можем ли выиграть сразу
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "O";
        if (checkWin("O")) {
          board[i] = "";
          return i;
        }
        board[i] = "";
      }
    }

    // Блокировать выигрыш игрока
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "X";
        if (checkWin("X")) {
          board[i] = "";
          return i;
        }
        board[i] = "";
      }
    }

    // Занять центр
    if (board[4] === "") return 4;

    // Занять углы
    const corners = [0, 2, 6, 8];
    const availableCorners = corners.filter((index) => board[index] === "");
    if (availableCorners.length > 0) {
      return availableCorners[
        Math.floor(Math.random() * availableCorners.length)
      ];
    }

    return getRandomMove();
  }

  // Проверка на победу
  function checkWin(player) {
    return winPatterns.some((pattern) => {
      return pattern.every((index) => board[index] === player);
    });
  }

  // Проверка на ничью
  function checkDraw() {
    return board.every((cell) => cell !== "");
  }

  // Обновление статуса игры
  function updateGameStatus() {
    if (gameActive) {
      currentTurn.textContent =
        currentPlayer === "X" ? "Ваш ход" : "Ход компьютера";
    } else {
      currentTurn.textContent = "Игра завершена";
    }
  }

  // Конец игры
  async function endGame(result) {
    gameActive = false;

    let message,
      title,
      icon,
      promo = "";

    if (result === "win") {
      message = winMessages[Math.floor(Math.random() * winMessages.length)];
      title = "Поздравляем! Вы выиграли!";
      icon = "🥳";

      // Генерация промокода
      promo = generatePromoCode();

      // Отправка в Telegram
      const telegramMessage = `🎉 <b>Победа в крестиках-ноликах!</b>\n\nВы выиграли у компьютера!\nВаш промокод на скидку: <code>${promo}</code>\n\nИспользуйте его при следующей покупке!`;
      await sendTelegramMessage(telegramMessage);
    } else if (result === "lose") {
      message = loseMessages[Math.floor(Math.random() * loseMessages.length)];
      title = "К сожалению, вы проиграли";
      icon = "😔";

      // Отправка в Telegram
      const telegramMessage = `😔 <b>Результат игры в крестики-нолики</b>\n\nК сожалению, компьютер оказался сильнее в этот раз.\nПопробуйте сыграть еще - в следующий раз обязательно получится!`;
      await sendTelegramMessage(telegramMessage);
    } else {
      message = drawMessages[Math.floor(Math.random() * drawMessages.length)];
      title = "Ничья!";
      icon = "🤝";

      // Отправка в Telegram
      const telegramMessage = `🤝 <b>Ничья в крестиках-ноликах!</b>\n\nВы сыграли вничью с компьютером.\nЭто была напряженная игра! Попробуйте сыграть еще раз.`;
      await sendTelegramMessage(telegramMessage);
    }

    // Настройка модального окна
    resultIcon.textContent = icon;
    resultTitle.textContent = title;
    resultMessage.textContent = message;

    if (result === "win") {
      promoCode.textContent = promo;
      promoCode.style.display = "block";
      resultModal.classList.add("win");
    } else {
      promoCode.style.display = "none";
      resultModal.classList.remove("win");

      if (result === "lose") {
        resultModal.classList.add("lose");
      } else {
        resultModal.classList.add("draw");
      }
    }

    // Показ модального окна
    setTimeout(() => {
      resultOverlay.classList.add("active");
    }, 800);
  }

  // Генерация промокода
  function generatePromoCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";

    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return code;
  }

  // Сброс игры
  function resetGame() {
    board = ["", "", "", "", "", "", "", "", ""];
    currentPlayer = "X";
    gameActive = true;

    document.querySelectorAll(".cell").forEach((cell) => {
      cell.textContent = "";
      cell.classList.remove("x", "o");
      cell.style.pointerEvents = "auto";
    });

    resultOverlay.classList.remove("active");
    resultModal.classList.remove("win", "lose", "draw");

    updateGameStatus();
  }

  // Изменение уровня сложности
  function changeBotDifficulty() {
    if (botDifficulty === "medium") {
      botDifficulty = "hard";
      botConfigBtn.innerHTML = '<i class="fas fa-robot"></i> Сложный уровень';
      showNotification("Уровень сложности изменен на 'Сложный'", "success");
    } else if (botDifficulty === "hard") {
      botDifficulty = "easy";
      botConfigBtn.innerHTML = '<i class="fas fa-robot"></i> Легкий уровень';
      showNotification("Уровень сложности изменен на 'Легкий'", "success");
    } else {
      botDifficulty = "medium";
      botConfigBtn.innerHTML = '<i class="fas fa-robot"></i> Средний уровень';
      showNotification("Уровень сложности изменен на 'Средний'", "success");
    }
  }

  // Обработчики событий
  restartBtn.addEventListener("click", resetGame);
  botConfigBtn.addEventListener("click", changeBotDifficulty);
  testBotBtn.addEventListener("click", testTelegramConnection);
  closeResultBtn.addEventListener("click", () => {
    resultOverlay.classList.remove("active");
    resetGame();
  });

  // Сохраняем настройки при изменении
  botTokenInput.addEventListener("change", saveTelegramConfig);
  chatIdInput.addEventListener("change", saveTelegramConfig);

  // Инициализация игры
  initializeBoard();
  loadTelegramConfig();

  // Инструкция при первом запуске
  setTimeout(() => {
    showNotification(
      "Добро пожаловать! Сначала настройте Telegram-бота, чтобы получать уведомления о результатах игры.",
      "warning"
    );
  }, 1000);
});
