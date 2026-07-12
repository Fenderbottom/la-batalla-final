(() => {
  const intro = document.getElementById("enemyIntro");
  const introImage = document.getElementById("enemyIntroImage");
  const introCard = document.getElementById("enemyIntroCard");
  const introCharacter = document.getElementById("enemyIntroCharacter");
  const introName = document.getElementById("enemyIntroName");
  const introDescription = document.getElementById("enemyIntroDescription");
  const introAttack = document.getElementById("enemyIntroAttack");
  const introWeakness = document.getElementById("enemyIntroWeakness");
  const introDestiny = document.getElementById("enemyIntroDestiny");
  const countdownValue = document.getElementById("countdownValue");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const pauseButton = document.getElementById("pauseButton");
  const startButton = document.getElementById("startButton");
  const exitButton = document.getElementById("exitButton");
  const jefaButton = document.getElementById("jefaButton");
  const jefaStatus = document.getElementById("jefaStatus");
  const energyFill = document.getElementById("energyFill");
  const energyValue = document.getElementById("energyValue");
  const toast = document.getElementById("scoreToast");
  const victoryMenu = document.getElementById("victoryMenu");
  const celebrationFrame = document.getElementById("celebrationFrame");
  const demoKey = "lbf_demo_user";
  const useNetlifyIdentity = false;
  let energy = 100;
  let paused = false;
  let introTimer = null;
  let introFinish = null;
  let sessionToken = null;
  let scoreSubmitted = false;
  let startLocked = false;
  let practiceMode = false;
  let menuSuppressed = false;
  let exiting = false;
  const analyticsSessionId = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
  const analyticsDevice = /Mobi|Android/i.test(navigator.userAgent)
    ? (/Tablet|iPad/i.test(navigator.userAgent) ? "tablet" : "mobile")
    : "desktop";
  let analyticsLastEvent = 0;

  async function trackEvent(event, extra = {}, keepalive = false) {
    const now = Date.now();
    if (event === "game_heartbeat" && now - analyticsLastEvent < 15000) return;
    analyticsLastEvent = now;
    let user = null;
    try { user = JSON.parse(localStorage.getItem(demoKey) || "null"); } catch (_) {}
    const payload = {
      event,
      sessionId: analyticsSessionId,
      playerId: user?.id || user?.sub || null,
      alias: userAlias(user),
      device: analyticsDevice,
      stage: typeof currentLevel === "function" ? currentLevel() : "Gusano",
      round: typeof wormRound === "number" ? wormRound : 1,
      score: typeof score === "number" ? score : 0,
      ...extra
    };
    try {
      await fetch("/api/track-event", {
        method: "POST",
        keepalive,
        headers: await authenticatedHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload)
      });
    } catch (_) {}
  }
  let initialAssetsReady = lbfAssetState.loaded + lbfAssetState.failed >= lbfAssetState.total;

  exitButton.textContent = "← Salir";
  exitButton.setAttribute("aria-label", "Volver a la pagina principal y los puntajes");
  document.querySelectorAll("[data-exit-to-index]").forEach(link => {
    link.textContent = link.textContent.includes("ranking") ? "Volver al ranking" : "Salir al ranking";
  });
  const startLogo = new Image();
  startLogo.src = "assets/ui/logo.png";
  const jefaButtonImage = new Image();
  jefaButtonImage.src = "assets/ui/button-jefa.png";
  const introData = {
    gusano: {
      name: "Gusano",
      description: "La lengua tóxica del régimen. Interrumpe, grita y embiste para bloquear el avance.",
      attack: "Baba / grito / embestida",
      weakness: "Interrupciones",
      destiny: "Derrotado por su propia lengua.",
      image: "assets/worm/idle_01.png"
    },
    miondado: {
      name: "Miondado",
      description: "El jefe pesado del camino. Avanza con su mazo y hace temblar el suelo.",
      attack: "Mazo / carga / pisotón",
      weakness: "Pánico a USA",
      destiny: "Queda fuera del camino.",
      image: "assets/miondado/idle.png"
    },
    maburro: {
      name: "Maburro",
      description: "El preso especial del régimen. Usa cadenas, refuerzos y patadas para resistirse.",
      attack: "Cadena / refuerzos / patada",
      weakness: "Se enreda con su cadena",
      destiny: "Capturado y evacuado.",
      image: "assets/maburro/idle1.png"
    },
    doctor: {
      name: "Doctor Loco",
      description: "El operador de laboratorio del régimen. Convierte mentiras, miedo y propaganda en experimentos fallidos.",
      attack: "Rayo de manipulación",
      weakness: "Su propia farsa",
      destiny: "Se esfuma. Solo quedan los lentes.",
      image: "assets/doctor-loco/idle/1.webp"
    },
    sapa: {
      name: "La Sapa Mayor",
      description: "La voz venenosa del palacio. Croa amenazas, defiende al pantano y salta donde haya poder.",
      attack: "Lengüetazo tóxico",
      weakness: "El miedo a perder el trono",
      destiny: "Rana flaca y diminuta.",
      image: "assets/sapa-mayor/idle/1.webp"
    }
  };

  function userAlias(user) {
    return user?.user_metadata?.display_name || user?.alias || user?.email?.split("@")[0] || "Jugador";
  }

  function setPlayer(user) {
    if (!user) return;
    document.getElementById("playerLabel").textContent = userAlias(user);
  }

  async function authenticatedHeaders(extra = {}) {
    if (!useNetlifyIdentity) return extra;
    const user = window.netlifyIdentity.currentUser();
    if (!user || typeof user.jwt !== "function") return extra;
    const token = await user.jwt();
    return { ...extra, Authorization: `Bearer ${token}` };
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 3500);
  }

  function syncInitialLoading() {
    if (initialAssetsReady) return;
    const finished = lbfAssetState.loaded + lbfAssetState.failed;
    const percent = lbfAssetState.total ? Math.round(finished * 100 / lbfAssetState.total) : 100;
    startButton.textContent = `Cargando ${percent}%`;
    startButton.disabled = true;
    if (finished >= lbfAssetState.total) {
      initialAssetsReady = true;
      startButton.disabled = false;
      startButton.textContent = "Start";
    }
  }

  syncInitialLoading();
  Promise.all(lbfInitialAssetPromises).then(() => {
    initialAssetsReady = true;
    startButton.disabled = false;
    startButton.textContent = "Start";
  });
  const loadingProgressTimer = setInterval(() => {
    syncInitialLoading();
    if (initialAssetsReady) clearInterval(loadingProgressTimer);
  }, 100);

  function setEnergy(value) {
    energy = Math.max(0, Math.min(100, Math.round(value)));
    energyFill.style.width = `${energy}%`;
    energyValue.textContent = energy;
    document.querySelector('[data-key="k"]')?.classList.toggle("disabled", energy < 25);
  }

  function clearKeys() {
    ["a", "d", "w", "j", "k", "b"].forEach(key => keys[key] = false);
  }

  const celebrationSequence = [1, 2, 3, 4, 3, 2, 5, 2];
  let celebrationIndex = 0;
  setInterval(() => {
    if (!victoryMenu || victoryMenu.classList.contains("hidden")) return;
    celebrationIndex = (celebrationIndex + 1) % celebrationSequence.length;
    celebrationFrame.src = `assets/xwarrior/celebration/${celebrationSequence[celebrationIndex]}.webp`;
  }, 190);

  function setVictoryMenuVisible(visible) {
    victoryMenu?.classList.toggle("hidden", !visible);
    pauseButton.style.display = visible ? "none" : "";
    if (visible) startButton.classList.add("hidden");
  }

  function beginPracticeStage(stage) {
    scoreSubmitted = true;
    sessionToken = null;
    setEnergy(100);
    startLocked = true;
    if (stage === "gusano") {
      showEnemyIntro("gusano", () => {
        gameMode = "play";
        hideRestartButton();
      });
    } else if (stage === "miondado") {
      startMiondadoLevel();
    } else if (stage === "maburro") {
      startMaburroLevel();
    } else if (stage === "doctor") {
      startDoctorLevel();
    } else {
      startSapaLevel();
    }
  }

  function launchPractice(stage) {
    menuSuppressed = true;
    practiceMode = true;
    window.lbfPracticeStage = stage;
    setVictoryMenuVisible(false);
    clearKeys();
    resetGame();
    beginPracticeStage(stage);
  }

  victoryMenu?.querySelector?.("[data-campaign]")?.addEventListener("pointerdown", event => {
    event.preventDefault();
    menuSuppressed = true;
    practiceMode = false;
    window.lbfPracticeStage = "";
    setVictoryMenuVisible(false);
    startLocked = false;
    startGame();
  }, { passive: false });

  victoryMenu?.querySelectorAll?.("[data-practice]")?.forEach(button => {
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      launchPractice(button.dataset.practice);
    }, { passive: false });
  });

  async function exitToLanding(event) {
    event?.preventDefault();
    event?.stopPropagation();
    if (exiting) return;
    exiting = true;
    clearKeys();
    paused = true;
    try {
      audio.music?.pause();
      audio.xBreath?.pause();
      audio.wormMonster?.pause();
    } catch (_) {}
    try {
      if (document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch (_) {}
    try { await submitScoreOnce(); } catch (_) {}
    location.replace("index.html#ranking");
  }

  exitButton.addEventListener("pointerdown", exitToLanding, { passive: false });
  document.querySelectorAll("[data-exit-to-index]").forEach(link => {
    link.addEventListener("click", exitToLanding);
  });

  function enemyAsset(stage) {
    if (stage === "miondado") return "assets/ui/enemy-miondado.png";
    if (stage === "maburro") return "assets/ui/enemy-maburro.png";
    return "assets/ui/enemy-gusano.png";
  }

  function showEnemyIntro(stage, onFinish) {
    clearKeys();
    const stageAssets = loadDeferredGroup(stage);
    const extraData = introData[stage];
    if (extraData) {
      introImage.classList.add("hidden");
      introCard.classList.remove("hidden");
      introCard.dataset.stage = stage;
      introName.textContent = extraData.name;
      introDescription.textContent = extraData.description;
      introAttack.textContent = extraData.attack;
      introWeakness.textContent = extraData.weakness;
      introDestiny.textContent = extraData.destiny;
      introCharacter.src = extraData.image;
      introCharacter.alt = extraData.name;
    } else {
      introCard.classList.add("hidden");
      introImage.classList.remove("hidden");
      introImage.src = enemyAsset(stage);
      introImage.alt = `Presentación del enemigo ${stage}`;
    }
    intro.classList.remove("hidden");
    let seconds = 10;
    countdownValue.textContent = seconds;
    introFinish = () => {
      clearInterval(introTimer);
      introTimer = null;
      const callback = onFinish;
      introFinish = null;
      const completeIntro = () => {
        intro.classList.add("hidden");
        callback?.();
      };
      if (stage === "gusano") {
        completeIntro();
      } else {
        countdownValue.textContent = "…";
        stageAssets.then(completeIntro);
      }
    };
    introTimer = setInterval(() => {
      seconds -= 1;
      countdownValue.textContent = seconds;
      if (seconds <= 0) introFinish();
    }, 1000);
  }

  document.getElementById("skipIntro").addEventListener("click", () => introFinish?.());

  function togglePause(force) {
    if (introFinish || gameMode === "start" || gameMode === "between" || defeat || victory) return;
    paused = typeof force === "boolean" ? force : !paused;
    pauseOverlay.classList.toggle("hidden", !paused);
    clearKeys();
    if (paused) {
      audio.music?.pause();
    } else if (audio.unlocked) {
      audio.music?.play().catch(() => {});
    }
  }

  pauseButton.addEventListener("click", () => togglePause());
  document.getElementById("resumeButton").addEventListener("click", () => togglePause(false));
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" || event.key.toLowerCase() === "p") togglePause();
  });

  const baseStartGame = startGame;
  startGame = function() {
    if (gameMode !== "start" || introFinish || startLocked) return;
    if (!initialAssetsReady) {
      syncInitialLoading();
      return;
    }
    startLocked = true;
    startButton.classList.add("hidden");
    unlockAudio();
    showEnemyIntro("gusano", () => {
      setEnergy(100);
      scoreSubmitted = false;
      baseStartGame();
      beginServerSession();
      trackEvent("game_start");
      trackEvent("round_start", { stage: "Gusano", round: 1 });
    });
  };

  startButton.addEventListener("pointerdown", event => {
    event.preventDefault();
    event.stopPropagation();
    startGame();
  }, { passive: false });

  const baseStartMiondado = startMiondadoLevel;
  startMiondadoLevel = function() {
    if (transitionTarget === "maburro") return startMaburroLevel();
    if (transitionTarget === "doctor") return startDoctorLevel();
    if (transitionTarget === "sapa") return startSapaLevel();
    showEnemyIntro("miondado", () => {
      baseStartMiondado();
      trackEvent("round_start", { stage: "Miondado", round: wormRound });
    });
  };

  const baseStartMaburro = startMaburroLevel;
  startMaburroLevel = function() {
    showEnemyIntro("maburro", () => {
      baseStartMaburro();
      trackEvent("round_start", { stage: "Maburro", round: wormRound });
    });
  };

  const baseStartDoctor = startDoctorLevel;
  startDoctorLevel = function() {
    showEnemyIntro("doctor", () => {
      baseStartDoctor();
      trackEvent("round_start", { stage: "Doctor Loco", round: wormRound });
    });
  };

  const baseStartSapa = startSapaLevel;
  startSapaLevel = function() {
    showEnemyIntro("sapa", () => {
      baseStartSapa();
      trackEvent("round_start", { stage: "Sapa Mayor", round: wormRound });
    });
  };

  const baseUpdatePlayer = updatePlayer;
  updatePlayer = function() {
    if (paused || introFinish) return;
    const wantedShot = !!keys.k;
    const previousProjectiles = projectiles.length;
    const previousScore = score;
    if (wantedShot && energy < 25) keys.k = false;
    baseUpdatePlayer();
    if (wantedShot && energy < 25) keys.k = true;
    if (projectiles.length > previousProjectiles) setEnergy(energy - 25);
    if (score > previousScore && player.state === "punch") setEnergy(energy + 22);
  };

  const baseUpdateWorm = updateWorm;
  updateWorm = function() { if (!paused && !introFinish) baseUpdateWorm(); };
  const baseUpdateShots = updateShots;
  updateShots = function() { if (!paused && !introFinish) baseUpdateShots(); };
  const baseUpdateActas = updateActaProjectiles;
  updateActaProjectiles = function() { if (!paused && !introFinish) baseUpdateActas(); };
  const baseUpdateJefa = updateLaJefa;
  updateLaJefa = function() { if (!paused && !introFinish) baseUpdateJefa(); };
  const baseUpdateParticles = updateParticles;
  updateParticles = function() { if (!paused && !introFinish) baseUpdateParticles(); };

  const baseResetGame = resetGame;
  resetGame = function() {
    const practiceRestart = practiceMode && gameMode !== "start" ? window.lbfPracticeStage : "";
    scoreSubmitted = false;
    sessionToken = null;
    setEnergy(100);
    startLocked = false;
    baseResetGame();
    if (practiceRestart) {
      setTimeout(() => beginPracticeStage(practiceRestart), 0);
    } else if (gameMode !== "start") {
      beginServerSession();
    }
  };

  drawBonusInGameButton = function() {
    bonusButtonRect = { x: -1000, y: -1000, w: 0, h: 0 };
  };

  bonusIsAvailable = function() {
    return score >= 2000 && !bonusUsed && !laJefaActive && !victory && !defeat &&
      gameMode === "play" && !levelTransition && !mabDefeatScene && !extraFinalStage;
  };
  updateBonusButton = function() { laJefaReady = bonusIsAvailable(); };

  function syncJefaButton() {
    const playing = gameMode === "play" && !defeat && !victory && !levelTransition && !introFinish && !mabDefeatScene && !extraFinalStage;
    const ready = playing && bonusIsAvailable();
    const visible = ready;
    jefaButton.classList.toggle("show", visible);
    if (!visible) return;
    jefaButton.classList.add("ready");
    jefaStatus.textContent = "Lista — tocar o presionar B";
  }

  jefaButton.addEventListener("pointerdown", event => {
    event.preventDefault();
    event.stopPropagation();
    updateBonusButton();
    if (!bonusIsAvailable()) {
      showToast(`Faltan ${Math.max(0, 2000 - score)} puntos para activar La Jefa.`);
      return;
    }
    activateLaJefa();
    syncJefaButton();
    showToast("¡La Jefa entra al rescate!");
  }, { passive: false });

  const baseDrawProgress = drawProgressHUD;
  drawProgressHUD = function() {
    baseDrawProgress();
    syncJefaButton();
  };

  drawStartScreen = function() {
    ctx.clearRect(0, 0, W, H);
    if (img.bg.complete) ctx.drawImage(img.bg, 0, 0, W, H);
    ctx.fillStyle = "rgba(0,0,0,.64)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.035)";
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    if (img.titleHero?.complete) ctx.drawImage(img.titleHero, 105, 245, 340, 480);
    if (startLogo.complete) {
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.32)";
      ctx.fillRect(430, 115, 900, 365);
      ctx.drawImage(startLogo, 470, 120, 820, 370);
      ctx.font = "bold 30px monospace";
      ctx.fillStyle = "#75dbff";
      ctx.textAlign = "center";
      ctx.fillText("LA BATALLA POR VENEZUELA", W / 2, 450);
      ctx.restore();
    }
    if (window.lbfCampaignJustCompleted) {
      window.lbfCampaignJustCompleted = false;
      menuSuppressed = false;
    }
    const menuUnlocked = localStorage.getItem("lbf_campaign_complete") === "1" && !menuSuppressed;
    setVictoryMenuVisible(menuUnlocked);
    if (!menuUnlocked && !startLocked && !introFinish) startButton.classList.remove("hidden");
  };

  const baseDrawLevelTransition = drawLevelTransition;
  transitionButtons.continue = { x: 550, y: 468, w: 500, h: 72 };
  transitionButtons.replay = { x: 550, y: 565, w: 500, h: 86 };
  drawLevelTransition = function() {
    if (transitionTarget !== "maburro") {
      baseDrawLevelTransition();
      drawReplayLabel();
      return;
    }
    const image = img.lbfMionDefeated || (img.lbfMionDefeated = load("assets/ui/miondado-defeated.png"));
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    if (image.complete) ctx.drawImage(image, 0, 0, W, H);
    ctx.fillStyle = "#000";
    ctx.fillRect(W / 2 - 270, 292, 540, 112);
    ctx.textAlign = "center";
    ctx.font = "bold 28px monospace";
    ctx.fillStyle = "#b9e3ff";
    ctx.fillText(`SCORE ${String(score).padStart(6, "0")}`, W / 2, 346);
    drawReplayLabel();
  };

  function drawReplayLabel() {
    const replay = transitionButtons.replay;
    ctx.save();
    ctx.fillStyle = "#142232";
    ctx.fillRect(replay.x, replay.y, replay.w, replay.h);
    ctx.strokeStyle = "#8fa8c2";
    ctx.lineWidth = 4;
    ctx.strokeRect(replay.x, replay.y, replay.w, replay.h);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 38px Arial, Helvetica, sans-serif";
    ctx.lineWidth = 0;
    ctx.fillStyle = "#fff";
    ctx.fillText("REJUGAR", replay.x + replay.w / 2, replay.y + replay.h / 2 + 1);
    ctx.restore();
  }

  async function beginServerSession() {
    try {
      const response = await fetch("/api/start-session", {
        method: "POST",
        headers: await authenticatedHeaders()
      });
      if (response.ok) sessionToken = (await response.json()).sessionToken;
      else showToast("No se pudo iniciar la sesión de puntaje.");
    } catch (_) {}
  }

  function currentLevel() {
    if (typeof isSapaStage === "function" && isSapaStage()) return "Sapa Mayor";
    if (typeof isDoctorStage === "function" && isDoctorStage()) return "Doctor Loco";
    if (typeof isMaburroStage === "function" && isMaburroStage()) return "Maburro";
    if (typeof isMiondadoStage === "function" && isMiondadoStage()) return "Miondado";
    return "Gusano";
  }

  async function submitScoreOnce() {
    if (practiceMode || scoreSubmitted || (!defeat && !victory)) return;
    scoreSubmitted = true;
    await trackEvent("game_over", {
      completed: !!victory,
      durationSeconds: Math.round(frame / 60)
    }, true);
    try {
      const response = await fetch("/api/submit-score", {
        method: "POST",
        headers: await authenticatedHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          score: Math.max(0, Math.round(score)),
          level: currentLevel(),
          sessionToken,
          completed: !!victory,
          durationSeconds: Math.round(frame / 60)
        })
      });
      if (!response.ok) throw new Error("No conectado");
      showToast("Puntaje enviado para validación.");
    } catch (_) {
      const user = JSON.parse(localStorage.getItem(demoKey) || "null");
      if (user) {
        const localScores = JSON.parse(localStorage.getItem("lbf_demo_scores") || "[]");
        localScores.push({ alias: userAlias(user), score, level: currentLevel(), createdAt: Date.now() });
        localStorage.setItem("lbf_demo_scores", JSON.stringify(localScores));
        showToast("Puntaje guardado en modo demostración.");
      }
    }
  }

  setInterval(submitScoreOnce, 1000);
  setInterval(() => {
    if (!practiceMode && gameMode === "play" && !defeat && !victory) trackEvent("game_heartbeat");
  }, 20000);
  window.addEventListener("pagehide", () => {
    if (!practiceMode && gameMode === "play" && !defeat && !victory) {
      trackEvent("game_abandoned", { durationSeconds: Math.round(frame / 60) }, true);
    }
  });
  setEnergy(100);

  if (useNetlifyIdentity) {
    window.netlifyIdentity.on("init", user => {
      if (!user && location.hostname !== "localhost" && location.protocol !== "file:") location.href = "index.html";
      if (user) {
        localStorage.setItem(demoKey, JSON.stringify(user));
        setPlayer(user);
      }
    });
    window.netlifyIdentity.on("logout", () => location.href = "index.html");
    window.netlifyIdentity.init();
  } else {
    try { setPlayer(JSON.parse(localStorage.getItem(demoKey))); } catch (_) {}
  }

  const lbfShowToast = showToast;
  showToast = function(message) {
    if (String(message).includes("No se pudo iniciar")) return;
    lbfShowToast(message);
  };

  if (["localhost", "127.0.0.1"].includes(location.hostname) && typeof URLSearchParams === "function") {
    const previewStage = new URLSearchParams(location.search || "").get("preview");
    if (previewStage === "doctor") setTimeout(() => startDoctorLevel(), 150);
    if (previewStage === "sapa") setTimeout(() => startSapaLevel(), 150);
    if (previewStage === "menu") {
      localStorage.setItem("lbf_campaign_complete", "1");
      menuSuppressed = false;
    }
  }
})();
