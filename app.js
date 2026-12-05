const DATA_URL = "data/matches.json";
const STORAGE_KEY = "gullyLeagueVisitor";

const el = {
  body: document.getElementById("standingsBody"),
  matches: document.getElementById("matchesGrid"),
  count: document.getElementById("matchCount"),
  message: document.getElementById("tableMessage"),
  modal: document.getElementById("welcomeModal"),
  nicknameStep: document.getElementById("nicknameStep"),
  teamStep: document.getElementById("teamStep"),
  nickname: document.getElementById("nicknameInput"),
  nicknameError: document.getElementById("nicknameError"),
  teamError: document.getElementById("teamError"),
  teamSelect: document.getElementById("favouriteTeam"),
  stepLabel: document.getElementById("stepLabel"),
  progress: document.getElementById("progressFill"),
  welcome: document.getElementById("welcomeStrip"),
  visitorName: document.getElementById("visitorName")
};

let tournamentData = null;
let visitorNickname = "";

async function loadTournamentData() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`Could not load match data (HTTP ${response.status}).`);
    const data = await response.json();
    validateData(data);
    tournamentData = data;
    populateTeamOptions(data.teams);
    renderTournament(data);
    initialiseWelcome(data.teams);
  } catch (error) {
    console.error("Tournament data error:", error);
    el.body.innerHTML = `<tr><td colspan="8" class="loading-cell error-cell">Unable to load tournament data. Run this project using a local server and check data/matches.json.</td></tr>`;
    el.matches.innerHTML = "";
    el.message.textContent = error.message;
  }
}

function validateData(data) {
  if (!data || !Array.isArray(data.teams) || !Array.isArray(data.matches)) {
    throw new Error("The JSON must contain teams and matches arrays.");
  }
  const ids = new Set(data.teams.map(team => team.id));
  if (ids.size !== data.teams.length) throw new Error("Every team must have a unique id.");
  data.matches.forEach(match => {
    if (!ids.has(match.teamA) || !ids.has(match.teamB) || match.teamA === match.teamB) {
      throw new Error(`Match ${match.id} refers to invalid teams.`);
    }
    for (const score of [match.scoreA, match.scoreB]) {
      if (score !== null && score !== "" && (!Number.isFinite(Number(score)) || Number(score) < 0)) {
        throw new Error(`Match ${match.id} has an invalid score.`);
      }
    }
  });
}

function hasCompleteScore(match) {
  // null and empty string both mean missing data, never a score of zero.
  return match.scoreA !== null && match.scoreA !== "" &&
         match.scoreB !== null && match.scoreB !== "";
}

function calculateStandings(data) {
  const stats = new Map();
  data.teams.forEach(team => stats.set(team.id, {
    team, played: 0, won: 0, lost: 0, tied: 0, points: 0,
    runsScored: 0, runsConceded: 0
  }));

  data.matches.forEach(match => {
    if (!hasCompleteScore(match)) return;
    const scoreA = Number(match.scoreA);
    const scoreB = Number(match.scoreB);
    const a = stats.get(match.teamA);
    const b = stats.get(match.teamB);

    a.played++; b.played++;
    a.runsScored += scoreA; a.runsConceded += scoreB;
    b.runsScored += scoreB; b.runsConceded += scoreA;

    if (scoreA > scoreB) {
      a.won++; a.points += 2; b.lost++;
    } else if (scoreB > scoreA) {
      b.won++; b.points += 2; a.lost++;
    } else {
      a.tied++; b.tied++; a.points++; b.points++;
    }
  });

  const rows = Array.from(stats.values()).map(item => ({
    ...item, runDifference: item.runsScored - item.runsConceded
  }));

  // Sort by points, then run difference, then team name.
  rows.sort((a, b) =>
    b.points - a.points ||
    b.runDifference - a.runDifference ||
    a.team.name.localeCompare(b.team.name)
  );
  return rows;
}

function renderTournament(data) {
  const favouriteId = readPreferences()?.teamId || "";
  const rows = calculateStandings(data);

  el.body.innerHTML = rows.map((item, index) => {
    const played = item.played > 0;
    const favourite = item.team.id === favouriteId;
    const run = item.runDifference;
    const runText = run > 0 ? `+${run}` : String(run);
    const value = number => played ? number : '<span class="no-data">no data</span>';
    const runClass = run > 0 ? "run-positive" : run < 0 ? "run-negative" : "";

    return `<tr class="${favourite ? "favourite-row" : ""}">
      <td><span class="rank-number">${played ? index + 1 : "—"}</span></td>
      <td><div class="team-cell">
        <span class="team-avatar" style="--team-color:${item.team.color};--team-soft:${item.team.softColor}">${escapeHTML(item.team.emoji)}</span>
        <span><span class="team-name">${escapeHTML(item.team.name)}${favourite ? '<span class="favourite-tag">★ YOUR TEAM</span>' : ""}</span>
        <span class="team-subtitle">${escapeHTML(item.team.nickname || "")}</span></span>
      </div></td>
      <td>${value(item.played)}</td><td>${value(item.won)}</td>
      <td>${value(item.lost)}</td><td>${value(item.tied)}</td>
      <td class="points-cell">${value(item.points)}</td>
      <td class="${played ? runClass : ""}">${played ? runText : '<span class="no-data">no data</span>'}</td>
    </tr>`;
  }).join("");

  const missing = data.matches.length - data.matches.filter(hasCompleteScore).length;
  el.message.textContent = missing
    ? `${missing} match${missing === 1 ? "" : "es"} with missing score data ${missing === 1 ? "is" : "are"} excluded from the standings.`
    : "All match results are included in the standings.";
  renderMatches(data);
}

function renderMatches(data) {
  el.count.textContent = `${data.matches.length} MATCHES`;
  el.matches.innerHTML = data.matches.map(match => {
    const a = data.teams.find(team => team.id === match.teamA);
    const b = data.teams.find(team => team.id === match.teamB);
    const complete = hasCompleteScore(match);
    let result = "No data";
    if (complete) {
      const x = Number(match.scoreA), y = Number(match.scoreB);
      result = x === y ? "Tied" : `${x > y ? a.shortName : b.shortName} won`;
    }
    return `<article class="match-card">
      <div class="match-top"><span class="match-number">MATCH ${String(match.id).padStart(2, "0")}</span>
      <span class="match-status ${complete ? "" : "no-data-status"}">${result}</span></div>
      <div class="match-teams">
        <div class="match-side"><span class="match-team">${escapeHTML(a.name)}</span><span class="match-score">${complete ? Number(match.scoreA) : "—"}</span></div>
        <span class="match-vs">VS</span>
        <div class="match-side"><span class="match-team">${escapeHTML(b.name)}</span><span class="match-score">${complete ? Number(match.scoreB) : "—"}</span></div>
      </div>
      <div class="match-footer">${complete ? "Completed match" : "Waiting for score update"}</div>
    </article>`;
  }).join("");
}

function populateTeamOptions(teams) {
  el.teamSelect.innerHTML = '<option value="">Choose a team</option>' +
    teams.map(team => `<option value="${escapeHTML(team.id)}">${escapeHTML(team.name)}</option>`).join("");
}

function readPreferences() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); }
  catch { return null; }
}

function initialiseWelcome(teams) {
  const saved = readPreferences();
  const validTeam = saved && teams.some(team => team.id === saved.teamId);
  if (saved?.nickname && validTeam) {
    showWelcome(saved.nickname);
    el.modal.hidden = true;
  } else {
    el.modal.hidden = false;
    el.nickname.focus();
  }
}

function showWelcome(name) {
  el.visitorName.textContent = name;
  el.welcome.hidden = false;
}

function showTeamStep() {
  const name = el.nickname.value.trim();
  if (!name) {
    el.nicknameError.textContent = "Please enter a nickname to continue.";
    el.nickname.focus();
    return;
  }
  visitorNickname = name;
  el.nicknameError.textContent = "";
  el.nicknameStep.hidden = true;
  el.teamStep.hidden = false;
  el.stepLabel.textContent = "STEP 02 / 02";
  el.progress.style.width = "100%";
  el.teamSelect.focus();
}

function showNicknameStep() {
  el.teamStep.hidden = true;
  el.nicknameStep.hidden = false;
  el.stepLabel.textContent = "STEP 01 / 02";
  el.progress.style.width = "50%";
  el.nickname.focus();
}

function savePreferences() {
  const teamId = el.teamSelect.value;
  if (!teamId) {
    el.teamError.textContent = "Please choose your favourite team.";
    el.teamSelect.focus();
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ nickname: visitorNickname, teamId }));
  } catch (error) {
    console.warn("Could not save browser preferences:", error);
  }
  el.modal.hidden = true;
  showWelcome(visitorNickname);
  renderTournament(tournamentData);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

document.getElementById("nicknameNext").addEventListener("click", showTeamStep);
document.getElementById("backToNickname").addEventListener("click", showNicknameStep);
document.getElementById("savePreferences").addEventListener("click", savePreferences);
document.getElementById("editPreferences").addEventListener("click", () => {
  const saved = readPreferences();
  el.nickname.value = saved?.nickname || "";
  el.teamSelect.value = saved?.teamId || "";
  el.modal.hidden = false;
  showNicknameStep();
});
el.nickname.addEventListener("keydown", event => { if (event.key === "Enter") showTeamStep(); });
el.teamSelect.addEventListener("keydown", event => { if (event.key === "Enter") savePreferences(); });

loadTournamentData();
