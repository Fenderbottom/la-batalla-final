(() => {
  const $ = selector => document.querySelector(selector);
  const dialog = $("#authDialog");
  const authMessage = $("#authMessage");
  const demoKey = "lbf_demo_user";
  const useNetlifyIdentity = false;
  let currentUser = null;
  let authShouldStartGame = false;

  const sampleScores = [
    { alias: "LIBERTADOR", level: "Maburro", score: 12840 },
    { alias: "AREPA_POWER", level: "Maburro", score: 10950 },
    { alias: "CATIRE_77", level: "Miondado", score: 8750 },
    { alias: "GUAYACAN", level: "Miondado", score: 7230 },
    { alias: "ORINOCO", level: "Gusano", score: 5900 }
  ];

  function setMessage(message, error = false) {
    authMessage.textContent = message;
    authMessage.classList.toggle("error", error);
  }

  function aliasFromUser(user) {
    return user?.user_metadata?.display_name || user?.user_metadata?.full_name ||
      user?.alias || user?.email?.split("@")[0] || "Jugador";
  }

  async function ensurePublicAlias(user) {
    if (user?.user_metadata?.display_name) return user;
    const suggested = user?.email?.split("@")[0]?.replace(/[^A-Za-z0-9_ -]/g, "").slice(0, 20) || "Jugador";
    const entered = window.prompt("Elige el alias publico que aparecera en la clasificacion:", suggested);
    const alias = String(entered || suggested).trim();
    if (!/^[A-Za-z0-9_ -]{3,20}$/.test(alias)) {
      throw new Error("El alias debe tener entre 3 y 20 caracteres.");
    }
    if (typeof user.update === "function") {
      return user.update({ data: { ...user.user_metadata, display_name: alias, full_name: alias } });
    }
    return user;
  }

  function setUser(user) {
    currentUser = user || null;
    $("#openAuth").classList.toggle("hidden", !!user);
    $("#logoutButton").classList.toggle("hidden", !user);
    $("#sessionStatus").textContent = user
      ? `Sesion iniciada como ${aliasFromUser(user)}. Tu puntaje se guardara al terminar.`
      : "Elige un nombre para jugar y guardar tus puntos.";
  }

  function selectTab(tab) {
    document.querySelectorAll("[data-auth-tab]").forEach(button =>
      button.classList.toggle("active", button.dataset.authTab === tab));
    $("#loginForm").classList.toggle("hidden", tab !== "login");
    $("#signupForm").classList.toggle("hidden", tab !== "signup");
    setMessage("");
  }

  function normalizeAuthCopy() {
    $("#authDialog .authBrand p").textContent = "Entra a la batalla";
    const loginForm = $("#loginForm");
    const signupForm = $("#signupForm");
    loginForm.querySelectorAll('input[name="email"], input[name="password"]').forEach(input => {
      input.required = false;
      input.closest("label")?.remove();
    });
    if (!loginForm.querySelector('input[name="alias"]')) {
      const label = document.createElement("label");
      label.textContent = "Nombre de jugador";
      const input = document.createElement("input");
      input.name = "alias";
      input.type = "text";
      input.minLength = 3;
      input.maxLength = 20;
      input.pattern = "[A-Za-z0-9_ -]+";
      input.required = true;
      label.append(input);
      loginForm.insertBefore(label, loginForm.querySelector("button"));
    }
    signupForm.querySelectorAll('input[name="email"], input[name="password"]').forEach(input => {
      input.required = false;
      input.closest("label")?.remove();
    });
    const tabs = document.querySelectorAll("[data-auth-tab]");
    if (tabs[0]) tabs[0].textContent = "Ingresar";
    if (tabs[1]) tabs[1].textContent = "Registrarme";
    const loginLabels = $("#loginForm").querySelectorAll("label");
    if (loginLabels[0]) loginLabels[0].firstChild.textContent = "Nombre de jugador";
    const signupLabels = $("#signupForm").querySelectorAll("label");
    if (signupLabels[0]) signupLabels[0].firstChild.textContent = "Nombre de jugador";
    const consent = $("#signupForm .consent span");
    if (consent?.firstChild) consent.firstChild.textContent = "Acepto las reglas de participacion y la ";
    $("#loginForm button").textContent = "Ingresar";
    $("#signupForm button").textContent = "Crear cuenta";
    $("#authDialog .privacyCopy").textContent = "Solo pedimos un alias para identificar tu puntaje. No hay contrasena ni correo electronico.";
    const ruleItems = document.querySelectorAll(".rules li");
    if (ruleItems[0]) {
      ruleItems[0].querySelector("strong").textContent = "Elige tu alias";
      ruleItems[0].querySelector("span").textContent = "Escribe un nombre y entra directamente a la partida.";
    }
    if (ruleItems[1]) {
      ruleItems[1].querySelector("strong").textContent = "Completa la partida";
      ruleItems[1].querySelector("span").textContent = "Golpea, esquiva y usa la energia de disparo para avanzar.";
    }
    if (ruleItems[2]) {
      ruleItems[2].querySelector("strong").textContent = "Sube al ranking";
      ruleItems[2].querySelector("span").textContent = "Termina los niveles y conserva tu mejor puntaje.";
    }
    const rankingCopy = document.querySelector(".rankingSection .sectionHeading > p:last-child");
    if (rankingCopy) rankingCopy.textContent = "La clasificacion muestra solo el alias elegido por cada jugador.";
  }

  function openAuth(tab = "login") {
    selectTab(tab);
    dialog.showModal();
  }

  async function loadLeaderboard() {
    let scores = sampleScores;
    let demo = true;
    try {
      const localScores = JSON.parse(localStorage.getItem("lbf_demo_scores") || "[]");
      if (Array.isArray(localScores) && localScores.length) {
        scores = [...scores, ...localScores].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
      }
    } catch (_) {}
    try {
      const response = await fetch("/api/leaderboard", { headers: { Accept: "application/json" } });
      if (response.ok) {
        const payload = await response.json();
        if (Array.isArray(payload.scores) && payload.scores.length) {
          scores = [...payload.scores, ...scores].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
        }
        demo = false;
      }
    } catch (_) {}
    $("#scoreRows").innerHTML = scores.slice(0, 20).map((entry, index) => `
      <div class="scoreRow">
        <strong>${String(index + 1).padStart(2, "0")}</strong>
        <span>${escapeHtml(entry.alias || "Jugador")}</span>
        <span>${escapeHtml(entry.level || "-")}</span>
        <strong>${Number(entry.score || 0).toLocaleString("es-VE")}</strong>
      </div>`).join("");
    $("#rankingNote").textContent = demo
      ? "Vista de demostracion. Al conectar Netlify Database apareceran los puntajes reales."
      : "Clasificacion actualizada con los mejores puntajes validados.";
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[char]);
  }

  async function signIn(alias) {
    const cleanAlias = String(alias || "Jugador").trim();
    if (!/^[A-Za-z0-9_ -]{3,20}$/.test(cleanAlias)) throw new Error("Usa un nombre de 3 a 20 caracteres.");
    const demo = { alias: cleanAlias, user_metadata: { display_name: cleanAlias } };
    localStorage.setItem(demoKey, JSON.stringify(demo));
    return demo;
  }

  async function signUp(alias) {
    const cleanAlias = String(alias || "Jugador").trim();
    if (!/^[A-Za-z0-9_ -]{3,20}$/.test(cleanAlias)) throw new Error("Usa un nombre de 3 a 20 caracteres.");
    const demo = { alias: cleanAlias, user_metadata: { display_name: cleanAlias } };
    localStorage.setItem(demoKey, JSON.stringify(demo));
    return demo;
  }

  function trackRegistration(user, alias) {
    try {
      fetch("/api/track-event", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "player_registered",
          playerId: user?.id || user?.sub || null,
          alias: alias || user?.user_metadata?.display_name || "Jugador",
          device: /Mobi|Android/i.test(navigator.userAgent) ? "mobile" : "desktop"
        })
      });
    } catch (_) {}
  }

  normalizeAuthCopy();
  $("#openAuth").addEventListener("click", () => openAuth("login"));
  $("#closeAuth").addEventListener("click", () => dialog.close());
  document.querySelectorAll("[data-auth-tab]").forEach(button =>
    button.addEventListener("click", () => selectTab(button.dataset.authTab)));

  $("#playButton").addEventListener("click", () => {
    if (!currentUser) return openAuth("login");
    location.href = "game.html";
  });

  $("#loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    authShouldStartGame = true;
    setMessage("Iniciando sesion...");
    try {
      const user = await signIn(data.get("alias"));
      setUser(user);
      dialog.close();
      location.href = "game.html";
    } catch (error) {
      authShouldStartGame = false;
      setMessage(error?.message || "No fue posible iniciar sesion.", true);
    }
  });

  $("#signupForm").addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    authShouldStartGame = true;
    setMessage("Creando cuenta...");
    try {
      const user = await signUp(data.get("alias"));
      if (useNetlifyIdentity && !user?.confirmed_at && !user?.token) {
        authShouldStartGame = false;
        setMessage("Cuenta creada. Revisa tu correo para confirmar el acceso antes de jugar.");
        return;
      }
      trackRegistration(user, data.get("alias"));
      setUser(user);
      setMessage(useNetlifyIdentity ? "Cuenta creada. Entrando a la batalla..." : "Cuenta creada en modo demostracion.");
      setTimeout(() => { dialog.close(); location.href = "game.html"; }, 500);
    } catch (error) {
      authShouldStartGame = false;
      setMessage(error?.message || "No fue posible crear la cuenta.", true);
    }
  });

  $("#logoutButton").addEventListener("click", async () => {
    if (useNetlifyIdentity) await window.netlifyIdentity.logout();
    localStorage.removeItem(demoKey);
    setUser(null);
  });

  if (useNetlifyIdentity) {
    window.netlifyIdentity.on("init", setUser);
    window.netlifyIdentity.on("login", async user => {
      try {
        const updatedUser = await ensurePublicAlias(user);
        setUser(updatedUser);
        window.netlifyIdentity.close();
        if (authShouldStartGame) location.href = "game.html";
      } catch (error) {
        authShouldStartGame = false;
        window.netlifyIdentity.close();
        setMessage(error?.message || "No fue posible guardar el alias.", true);
        dialog.showModal();
      }
    });
    window.netlifyIdentity.on("logout", () => setUser(null));
    window.netlifyIdentity.init();
  } else {
    try { setUser(JSON.parse(localStorage.getItem(demoKey))); } catch (_) { setUser(null); }
  }
  loadLeaderboard();
})();
