var numSelected = null;
var tileSelected = null;
var notesMode = false;
var easyMode = true;
var mediumMode = false;
var hardMode = false;
var errors = 0;
var keyboardBound = false;
var timerInterval = null;
var elapsedSeconds = 0;

var puzzleBoard = [];
var solution = [];

window.onload = function () {
  startGame(40);
  // bind win overlay controls if present (accept either id 'win-close' or legacy 'close')
  const winClose =
    document.getElementById("win-close") || document.getElementById("close");
  if (winClose && !winClose.dataset.bound) {
    winClose.addEventListener("click", function () {
      // hide overlay then start a new game using current difficulty
      hideWinOverlay();
      const modeSelect = document.getElementById("mode");
      let holes = 40;
      if (modeSelect) {
        if (modeSelect.value === "easy") holes = 40;
        else if (modeSelect.value === "medium") holes = 50;
        else if (modeSelect.value === "hard") holes = 60;
      }
      startGame(holes);
    });
    winClose.dataset.bound = "true";
  }
};

function startGame(holes) {
  // ensure any win overlay is hidden when starting a new game
  try {
    hideWinOverlay();
  } catch (e) {}
  var result = newStartingBoard(holes);
  puzzleBoard = result[1];
  solution = result[2];

  numSelected = null;
  tileSelected = null;
  errors = 0;
  elapsedSeconds = 0;
  stopTimer();
  updateTimerDisplay();

  document.getElementById("digits").innerHTML = "";
  document.getElementById("board").innerHTML = "";

  renderDigits();
  renderBoard();
  updateNumbers();
  updateSameNumberHighlights();
  startTimer();
}

function startTimer() {
  updateTimerDisplay();
  timerInterval = setInterval(function () {
    elapsedSeconds += 1;
    updateTimerDisplay();
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerDisplay() {
  const timerElement = document.getElementById("timer");
  if (!timerElement) return;

  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const paddedMinutes = String(minutes).padStart(2, "0");
  const paddedSeconds = String(seconds).padStart(2, "0");
  timerElement.innerText = "Time: " + paddedMinutes + ":" + paddedSeconds;
}

function renderDigits() {
  for (let i = 1; i <= 9; i++) {
    let number = document.createElement("div");
    number.id = i;
    number.innerText = i;
    number.addEventListener("click", selectNumber);
    number.classList.add("number");
    document.getElementById("digits").appendChild(number);
  }

  const notesBtn = document.getElementById("notes-toggle");
  if (notesBtn && !notesBtn.dataset.bound) {
    notesBtn.addEventListener("click", function () {
      notesMode = !notesMode;
      notesBtn.classList.toggle("active", notesMode);
    });
    notesBtn.dataset.bound = "true";
  }

  const modeSelect = document.getElementById("mode");
  const hintSelect = document.getElementById("hints");
  const settingsSelect = document.getElementById("settings");

  if (modeSelect && !modeSelect.dataset.bound) {
    modeSelect.addEventListener("change", function () {
      easyMode = this.value === "easy";
      mediumMode = this.value === "medium";
      hardMode = this.value === "hard";

      let holes = 40;
      if (mediumMode) holes = 50;
      else if (hardMode) holes = 60;

      startGame(holes);
    });
    modeSelect.dataset.bound = "true";
  }

  if (hintSelect && !hintSelect.dataset.bound) {
    hintSelect.addEventListener("change", function () {
      switch (this.value) {
        case "solve":
          solve();
          break;
        case "hint":
          hint();
          break;
        case "check":
          check();
          break;
        case "solve-number":
          solveNumber();
          break;
      }
    });
    hintSelect.dataset.bound = "true";
  }

  if (settingsSelect && !settingsSelect.dataset.bound) {
    settingsSelect.addEventListener("change", function () {
      switch (this.value) {
        case "auto-candidates":
          autoCandidates();
          break;
        case "clear-candidates":
          clearCandidates();
          break;
        case "new-game":
          let holes = 40;
          if (mediumMode) holes = 50;
          else if (hardMode) holes = 60;
          startGame(holes);
          break;
        case "reset":
          reset();
          break;
      }
    });
    settingsSelect.dataset.bound = "true";
  }

  if (!keyboardBound) {
    window.addEventListener("keydown", handleKeyboardInput);
    keyboardBound = true;
  }

  const themeSelect = document.getElementById("theme");
  if (themeSelect && !themeSelect.dataset.bound) {
    const applyThemeValue = (val) => {
      const classes = Array.from(document.body.classList);
      classes.forEach((c) => {
        if (c.startsWith("theme-")) document.body.classList.remove(c);
      });
      if (!val) return;
      const themeClass = val.indexOf("theme-") === 0 ? val : "theme-" + val;
      document.body.classList.add(themeClass);
    };
    applyThemeValue(themeSelect.value);
    themeSelect.addEventListener("change", function () {
      applyThemeValue(this.value);
    });
    themeSelect.dataset.bound = "true";
  }
}

function renderBoard() {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      let tile = document.createElement("div");
      tile.id = r.toString() + "-" + c.toString();
      tile.classList.add("tile");
      tile.innerHTML =
        '<div class="value"></div><div class="candidates"></div>';

      if (puzzleBoard[r][c] !== 0) {
        tile.querySelector(".value").innerText = puzzleBoard[r][c];
        tile.classList.add("tile-start");
        tile.classList.add("val-" + puzzleBoard[r][c]);
      }

      if (r == 2 || r == 5) {
        tile.classList.add("horizontal-line");
      }
      if (c == 2 || c == 5) {
        tile.classList.add("vertical-line");
      }

      tile.addEventListener("click", selectTile);
      document.getElementById("board").appendChild(tile);
    }
  }
}

function setTileValueClass(tile, num) {
  if (!tile) return;
  // remove existing val-* classes
  Array.from(tile.classList).forEach((c) => {
    if (c.indexOf("val-") === 0) tile.classList.remove(c);
  });
  if (num) {
    tile.classList.add("val-" + num);
  }
}

function selectNumber() {
  if (numSelected != null) {
    numSelected.classList.remove("number-selected");
  }

  if (notesMode && tileSelected) {
    toggleCandidate(tileSelected, this.id);
    return;
  }

  numSelected = this;
  numSelected.classList.add("number-selected");
}

function selectTile() {
  clearTileHighlights();
  tileSelected = this;
  tileSelected.classList.add("tile-selected");
  highlightRelatedTiles(this);
  updateSameNumberHighlights();

  if (notesMode && numSelected) {
    toggleCandidate(this, numSelected.id);
    return;
  }

  if (numSelected) {
    placeTileValue(this, numSelected.id);
  }
}

function placeTileValue(tile, num) {
  if (!tile || tile.classList.contains("tile-start")) {
    return;
  }

  const valueDiv = tile.querySelector(".value");

  let coords = tile.id.split("-");
  let r = parseInt(coords[0]);
  let c = parseInt(coords[1]);
  const conflict = isConflict(r, c, num);
  const matchesSolution = solution[r][c] == num;

  if (!matchesSolution) {
    errors += 1;
    const errorsElement = document.getElementById("errors");
    if (errorsElement) {
      errorsElement.innerText = errors;
    }
  }

  if (matchesSolution) {
    valueDiv.innerText = num;
    tile.classList.remove("tile-wrong");
    setTileValueClass(tile, num);
  } else {
    valueDiv.innerText = num;
    setTileValueClass(tile, num);
    if (conflict) {
      tile.classList.add("tile-wrong");
    } else {
      tile.classList.remove("tile-wrong");
    }
  }

  const candidatesDiv = tile.querySelector(".candidates");
  candidatesDiv.innerHTML = "";
  updateCandidates();
  if (checkWin()) {
    gameWin();
  }
  updateNumbers();
  updateSameNumberHighlights();
}

function clearTileValue(tile) {
  if (!tile || tile.classList.contains("tile-start")) {
    return;
  }

  const valueDiv = tile.querySelector(".value");
  valueDiv.innerText = "";
  tile.classList.remove("tile-wrong");
  tile.querySelector(".candidates").innerHTML = "";
  setTileValueClass(tile, null);
  updateCandidates();
  updateSameNumberHighlights();
}

function handleKeyboardInput(event) {
  const key = event.key;

  if (key >= "1" && key <= "9") {
    if (notesMode && tileSelected) {
      toggleCandidate(tileSelected, key);
      event.preventDefault();
      return;
    }

    if (tileSelected) {
      placeTileValue(tileSelected, key);
      event.preventDefault();
      return;
    }
  }

  if (key === "Backspace" || key === "Delete") {
    if (tileSelected) {
      clearTileValue(tileSelected);
      event.preventDefault();
    }
  }
}

function clearTileHighlights() {
  const tiles = document.getElementsByClassName("tile");
  for (let i = 0; i < tiles.length; i++) {
    tiles[i].classList.remove("tile-selected");
    tiles[i].classList.remove("tile-related");
    tiles[i].classList.remove("tile-same-number");
  }
}

function updateSameNumberHighlights() {
  const tiles = document.getElementsByClassName("tile");

  for (let i = 0; i < tiles.length; i++) {
    tiles[i].classList.remove("tile-same-number");
  }

  if (!tileSelected) {
    return;
  }

  const selectedValue = tileSelected.querySelector(".value").innerText;
  if (!selectedValue) {
    return;
  }

  for (let i = 0; i < tiles.length; i++) {
    const tileValue = tiles[i].querySelector(".value").innerText;
    if (tileValue === selectedValue) {
      tiles[i].classList.add("tile-same-number");
    }
  }
}

function highlightRelatedTiles(tile) {
  const coords = tile.id.split("-");
  const row = parseInt(coords[0]);
  const col = parseInt(coords[1]);
  const boxRowStart = Math.floor(row / 3) * 3;
  const boxColStart = Math.floor(col / 3) * 3;

  const tiles = document.getElementsByClassName("tile");
  for (let i = 0; i < tiles.length; i++) {
    const tileCoords = tiles[i].id.split("-");
    const tileRow = parseInt(tileCoords[0]);
    const tileCol = parseInt(tileCoords[1]);

    if (
      tileRow === row ||
      tileCol === col ||
      (tileRow >= boxRowStart &&
        tileRow < boxRowStart + 3 &&
        tileCol >= boxColStart &&
        tileCol < boxColStart + 3)
    ) {
      tiles[i].classList.add("tile-related");
    }
  }
}

function isConflict(row, col, num) {
  for (let c = 0; c < 9; c++) {
    if (c !== col) {
      const value = document
        .getElementById(row + "-" + c)
        .querySelector(".value").innerText;
      if (value == num) return true;
    }
  }
  for (let r = 0; r < 9; r++) {
    if (r !== row) {
      const value = document
        .getElementById(r + "-" + col)
        .querySelector(".value").innerText;
      if (value == num) return true;
    }
  }
  const boxRowStart = Math.floor(row / 3) * 3;
  const boxColStart = Math.floor(col / 3) * 3;
  for (let r = boxRowStart; r < boxRowStart + 3; r++) {
    for (let c = boxColStart; c < boxColStart + 3; c++) {
      if (r !== row || c !== col) {
        const value = document
          .getElementById(r + "-" + c)
          .querySelector(".value").innerText;
        if (value == num) return true;
      }
    }
  }
  return false;
}

function toggleCandidate(tile, num) {
  if (tile.classList.contains("tile-start")) return;

  const valueDiv = tile.querySelector(".value");
  if (valueDiv.innerText !== "") return;

  const candidatesDiv = tile.querySelector(".candidates");
  const existing = candidatesDiv.querySelector('[data-num="' + num + '"]');
  if (existing) {
    existing.remove();
    return;
  }

  const span = document.createElement("div");
  span.classList.add("note");
  span.dataset.num = num;
  span.innerText = num;
  span.classList.add("note-" + num);
  candidatesDiv.appendChild(span);

  const notes = Array.from(candidatesDiv.children)
    .map((s) => s.dataset.num)
    .sort((a, b) => a - b);

  candidatesDiv.innerHTML = "";
  for (let n of notes) {
    const sp = document.createElement("div");
    sp.classList.add("note");
    sp.dataset.num = n;
    sp.innerText = n;
    sp.classList.add("note-" + n);
    candidatesDiv.appendChild(sp);
  }
}

function notesOn() {
  notesMode = true;
  const notesBtn = document.getElementById("notes-toggle");
  if (notesBtn) notesBtn.classList.add("active");
}

function notesOff() {
  notesMode = false;
  const notesBtn = document.getElementById("notes-toggle");
  if (notesBtn) notesBtn.classList.remove("active");
}

function reset() {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const tile = document.getElementById(r + "-" + c);
      if (tile && !tile.classList.contains("tile-start")) {
        tile.querySelector(".value").innerText = "";
        tile.querySelector(".candidates").innerHTML = "";
        tile.classList.remove("tile-wrong");
        setTileValueClass(tile, null);
      }
    }
  }
  errors = 0;
  document.getElementById("errors").innerText = errors;
  updateNumbers();
  updateSameNumberHighlights();
}

function solve() {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const tile = document.getElementById(r + "-" + c);
      tile.querySelector(".value").innerText = solution[r][c];
      setTileValueClass(tile, solution[r][c]);
      tile.querySelector(".candidates").innerHTML = "";
      tile.classList.remove("tile-wrong");
    }
  }
  updateNumbers();
  updateSameNumberHighlights();
  gameWin();
}

function autoCandidates() {
  const tiles = document.getElementsByClassName("tile");
  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    const valueDiv = tile.querySelector(".value");
    if (valueDiv.innerText === "") {
      const coords = tile.id.split("-");
      const row = parseInt(coords[0]);
      const col = parseInt(coords[1]);
      const candidatesDiv = tile.querySelector(".candidates");
      candidatesDiv.innerHTML = "";
      for (let num = 1; num <= 9; num++) {
        if (!isConflict(row, col, num.toString())) {
          const span = document.createElement("div");
          span.classList.add("note");
          span.dataset.num = num;
          span.innerText = num;
          span.classList.add("note-" + num);
          candidatesDiv.appendChild(span);
        }
      }
    }
  }
}

function updateCandidates() {
  const tiles = document.getElementsByClassName("tile");
  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    const valueDiv = tile.querySelector(".value");
    const candidatesDiv = tile.querySelector(".candidates");
    if (valueDiv.innerText !== "") {
      candidatesDiv.innerHTML = "";
      continue;
    }
    const existingNotes = Array.from(candidatesDiv.querySelectorAll(".note"));
    if (existingNotes.length === 0) {
      continue;
    }
    const coords = tile.id.split("-");
    const row = parseInt(coords[0]);
    const col = parseInt(coords[1]);
    for (let j = 0; j < existingNotes.length; j++) {
      const note = existingNotes[j];
      const num = note.dataset.num;
      if (isConflict(row, col, num)) {
        note.remove();
      }
    }
  }
}

function clearCandidates() {
  const tiles = document.getElementsByClassName("tile");
  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    const valueDiv = tile.querySelector(".value");
    const candidatesDiv = tile.querySelector(".candidates");
    if (valueDiv.innerText === "") {
      candidatesDiv.innerHTML = "";
    }
  }
}

function hint() {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const tile = document.getElementById(r + "-" + c);
      const valueDiv = tile.querySelector(".value");
      if (valueDiv.innerText === "") {
        valueDiv.innerText = solution[r][c];
        setTileValueClass(tile, solution[r][c]);
        tile.classList.remove("tile-wrong");
        const candidatesDiv = tile.querySelector(".candidates");
        candidatesDiv.innerHTML = "";
        updateNumbers();
        updateSameNumberHighlights();
        return;
      }
    }
  }
}

function check() {
  const tiles = document.getElementsByClassName("tile");
  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    const valueDiv = tile.querySelector(".value");

    if (valueDiv.innerText !== "") {
      const coords = tile.id.split("-");
      const row = parseInt(coords[0]);
      const col = parseInt(coords[1]);
      if (valueDiv.innerText != solution[row][col]) {
        tile.classList.add("tile-wrong");
      } else {
        tile.classList.remove("tile-wrong");
      }
    }
  }
}

function solveNumber() {
  if (!tileSelected || !tileSelected.parentNode) {
    return;
  }
  if (tileSelected.classList.contains("tile-start")) {
    return;
  }

  const coords = tileSelected.id.split("-");
  const row = parseInt(coords[0]);
  const col = parseInt(coords[1]);

  const valueDiv = tileSelected.querySelector(".value");
  if (!valueDiv) {
    return;
  }

  const solutionValue = solution[row][col];

  if (solutionValue) {
    valueDiv.innerText = solutionValue;
    setTileValueClass(tileSelected, solutionValue);
    tileSelected.classList.remove("tile-wrong");
    const candidatesDiv = tileSelected.querySelector(".candidates");
    if (candidatesDiv) candidatesDiv.innerHTML = "";
    updateCandidates();
      updateNumbers();
      updateSameNumberHighlights();
  }
}

function checkWin() {
  const tiles = document.getElementsByClassName("tile");
  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    const valueDiv = tile.querySelector(".value");
    if (valueDiv.innerText === "") {
      return false;
    }
    const coords = tile.id.split("-");
    const row = parseInt(coords[0]);
    const col = parseInt(coords[1]);
    if (valueDiv.innerText != solution[row][col]) {
      return false;
    }
  }
  return true;
}

function gameWin() {
  stopTimer();
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const timerText =
    String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  const msgEl = document.getElementById("win-message");
  const message =
    "Congratulations! You solved the puzzle! \n It took you " +
    minutes +
    " minutes and " +
    seconds +
    " seconds. \n You made " +
    errors +
    " errors :)";
  if (msgEl) msgEl.innerText = message;
  showWinOverlay();
}

function showWinOverlay() {
  const overlay = document.getElementById("win-overlay");
  if (!overlay) return;
  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");
}

function hideWinOverlay() {
  const overlay = document.getElementById("win-overlay");
  if (!overlay) return;
  overlay.classList.add("hidden");
  overlay.setAttribute("aria-hidden", "true");
}

function updateNumbers() {
  const counts = Array(10).fill(0);
  const tiles = document.getElementsByClassName("tile");

  for (let i = 0; i < tiles.length; i++) {
    const value = tiles[i].querySelector(".value").innerText;
    if (value >= "1" && value <= "9") {
      counts[parseInt(value)] += 1;
    }
  }

  for (let num = 1; num <= 9; num++) {
    const numberElement = document.getElementById(String(num));
    if (!numberElement) continue;

    if (counts[num] >= 9) {
      numberElement.classList.add("number-gone");
    } else {
      numberElement.classList.remove("number-gone");
    }
  }

}
