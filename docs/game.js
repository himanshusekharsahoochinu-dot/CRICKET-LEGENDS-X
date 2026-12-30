// CRICKET LEGENDS X — Full Playable Browser Engine
(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  // Audio SFX (Web Audio API)
  let muted = false;
  let audioCtx = null;
  function getAudio() {
    if (muted) return null;
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  function playTone(freq, dur, type = 'sine', vol = 0.12) {
    const a = getAudio();
    if (!a) return;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, a.currentTime);
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g);
    g.connect(a.destination);
    o.start();
    o.stop(a.currentTime + dur);
  }
  function sfxBatCrack(power = 1) {
    playTone(210 + power * 90, 0.09, 'triangle', 0.22);
    playTone(620 + power * 240, 0.06, 'sine', 0.1);
  }
  function sfxWicket() {
    playTone(180, 0.18, 'sawtooth', 0.2);
    setTimeout(() => playTone(120, 0.22, 'square', 0.14), 80);
  }
  function sfxCheer() {
    playTone(440, 0.25, 'triangle', 0.09);
    setTimeout(() => playTone(554, 0.25, 'triangle', 0.09), 90);
    setTimeout(() => playTone(659, 0.35, 'triangle', 0.11), 180);
  }

  // Global App State
  let mode = 'quick'; // 'quick' | 'tournament' | 'practice'
  let tournamentRound = 0; // 0 = Semi-Final, 1 = Grand Final
  let userTeamId = 'IND';
  let cpuTeamId = 'AUS';
  let totalOvers = 2;
  let difficulty = 'pro';

  // Match State
  let match = null;
  let selectedDir = 'straight'; // 'off' | 'straight' | 'leg'
  let loftShot = false;
  let selectedDelivery = DELIVERIES[0];

  // Animation & Visual State
  let rafId = null;
  let lastTime = 0;
  let bannerTimer = 0;
  let crowdExcitement = 0.2;
  let particles = [];
  let bailsFlying = 0;
  let ballTrail = [];
  let shotArc = null;
  let bowlTimer = 0;
  let phase = 'idle'; // 'idle' | 'runup' | 'delivery' | 'hit' | 'result_pause'
  let currentBall = null;
  let timingNeedle = 0;
  let timingDir = 1;
  let userBatSwinging = 0;
  let bowlerRunZ = 1.0;

  // Deterministic crowd seats
  const crowdDots = [];
  for (let i = 0; i < 420; i++) {
    const angle = Math.PI + (i / 420) * Math.PI;
    const row = i % 4;
    const rx = 560 + row * 28;
    const ry = 175 + row * 16;
    const colors = ['#f5c542', '#e2e8f0', '#38bdf8', '#f97316', '#10b981', '#ef4444'];
    crowdDots.push({
      x: W / 2 + Math.cos(angle) * rx,
      y: 285 + Math.sin(angle) * ry * 0.52,
      c: colors[i % colors.length],
      phase: Math.random() * Math.PI * 2
    });
  }

  // Helpers
  const $ = (id) => document.getElementById(id);
  const byId = (id) => TEAMS.find(t => t.id === id) || TEAMS[0];

  function showScreen(name) {
    ['screenHome', 'screenSetup', 'screenControls', 'screenMatch', 'screenResult'].forEach(s => {
      $(s).classList.toggle('hidden', s !== name);
    });
    if (name !== 'screenMatch' && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setBanner(text, type = 'four') {
    const el = $('eventBanner');
    el.textContent = text;
    el.className = `event-banner show ${type}`;
    bannerTimer = 1.5;
    if (type === 'six' || type === 'four') {
      crowdExcitement = 1;
      spawnParticles(type === 'six' ? '#fde047' : '#60a5fa', 42);
      sfxCheer();
    } else if (type === 'wicket') {
      crowdExcitement = 1;
      bailsFlying = 1.4;
      spawnParticles('#ef4444', 36);
      sfxWicket();
    }
  }

  function spawnParticles(color, count) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: W / 2 + (Math.random() - 0.5) * 140,
        y: H * 0.42 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 420,
        vy: -120 - Math.random() * 260,
        life: 0.9 + Math.random() * 0.6,
        color,
        r: 3 + Math.random() * 4
      });
    }
  }

  function setCommentary(text) {
    $('commentaryText').textContent = text;
  }

  // Setup UI
  function populateSelects() {
    const uSel = $('selUserTeam');
    const cSel = $('selCpuTeam');
    uSel.innerHTML = TEAMS.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
    cSel.innerHTML = TEAMS.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
    uSel.value = userTeamId;
    cSel.value = cpuTeamId;
    renderTeamsGrid();
    renderSquad(byId(userTeamId));
  }

  function renderTeamsGrid() {
    const grid = $('teamsGrid');
    grid.innerHTML = TEAMS.map(t => {
      const r = getTeamRating(t);
      const cls = t.id === userTeamId ? 'selected-user' : (t.id === cpuTeamId ? 'selected-cpu' : '');
      const tag = t.id === userTeamId ? 'YOUR TEAM' : (t.id === cpuTeamId ? 'OPPONENT' : t.region);
      return `
        <div class="team-card ${cls}" data-team="${t.id}">
          <div class="team-top">
            <div class="team-badge" style="background:linear-gradient(135deg,${t.primaryColor},${t.secondaryColor});">${t.short}</div>
            <div class="team-meta">
              <h3>${t.name}</h3>
              <span>${tag}</span>
            </div>
          </div>
          <div class="rating-row">
            <div class="rating-chip"><strong>${r.ovr}</strong>OVR</div>
            <div class="rating-chip"><strong>${r.bat}</strong>BAT</div>
            <div class="rating-chip"><strong>${r.bowl}</strong>BOWL</div>
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('.team-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.team;
        userTeamId = id;
        if (cpuTeamId === userTeamId) {
          cpuTeamId = TEAMS.find(t => t.id !== userTeamId).id;
        }
        $('selUserTeam').value = userTeamId;
        $('selCpuTeam').value = cpuTeamId;
        renderTeamsGrid();
        renderSquad(byId(userTeamId));
      });
    });
  }

  function renderSquad(team) {
    $('squadHeader').textContent = `${team.name} — Squad Profiles (11 Players)`;
    $('squadGrid').innerHTML = team.players.map(p => `
      <div class="player-card">
        <div class="player-card-head">
          <strong style="font-size:14px;">${p.name}</strong>
          <span class="player-role">${p.role}</span>
        </div>
        <div style="font-size:11px;color:var(--text-muted);">${p.style}</div>
        <div class="player-stats-mini">
          <span>BAT: <strong style="color:#fff;">${p.bat}</strong></span>
          <span>BOWL: <strong style="color:#fff;">${p.bowl}</strong></span>
        </div>
      </div>
    `).join('');
  }

  function openSetup(chosenMode) {
    mode = chosenMode;
    tournamentRound = 0;
    const labels = {
      quick: 'Mode: Quick Match',
      tournament: 'Mode: Champions Tournament (Semi-Final → Grand Final)',
      practice: 'Mode: Practice Nets (Unlimited Balls)'
    };
    $('setupModeLabel').textContent = labels[mode];
    $('setupTitle').textContent = mode === 'tournament' ? 'Champions Tournament Setup' : (mode === 'practice' ? 'Practice Nets Setup' : 'Quick Match Setup');
    $('btnStartToss').textContent = mode === 'practice' ? '🎯 Enter Nets' : '🪙 Toss & Start Match';
    populateSelects();
    showScreen('screenSetup');
  }

  // Match State Factory
  function createInnings(batTeam, bowlTeam) {
    const bowlers = bowlTeam.players
      .map((p, idx) => ({ ...p, idx }))
      .filter(p => p.role === 'BOWL' || p.role === 'AR')
      .slice(-5);
    return {
      batTeam,
      bowlTeam,
      runs: 0,
      wickets: 0,
      balls: 0,
      extras: 0,
      wides: 0,
      noBalls: 0,
      byes: 0,
      freeHit: false,
      strikerIdx: 0,
      nonStrikerIdx: 1,
      nextBatIdx: 2,
      bowlerList: bowlers.length ? bowlers : bowlTeam.players.slice(6),
      curBowlerPos: 0,
      thisOver: [],
      batStats: batTeam.players.map(p => ({ name: p.name, role: p.role, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, howOut: 'not out' })),
      bowlStats: bowlTeam.players.map(p => ({ name: p.name, role: p.role, balls: 0, runs: 0, wickets: 0 }))
    };
  }

  function initMatch(userBatsFirst) {
    const uTeam = byId(userTeamId);
    const cTeam = byId(cpuTeamId);
    const firstBat = userBatsFirst ? uTeam : cTeam;
    const firstBowl = userBatsFirst ? cTeam : uTeam;
    match = {
      mode,
      overs: mode === 'practice' ? 99 : totalOvers,
      difficulty,
      userTeam: uTeam,
      cpuTeam: cTeam,
      inningsNum: 1,
      target: null,
      innings: [createInnings(firstBat, firstBowl), null]
    };
    phase = 'idle';
    bowlTimer = 0.8;
    ballTrail = [];
    shotArc = null;
    updateControlVisibility();
    updateScoreboard();
    setCommentary(mode === 'practice'
      ? `Practice Nets at Stadium X — ${uTeam.name} batting! Press SPACE to swing.`
      : `${firstBat.name} win the start and bat first against ${firstBowl.name}.`);
    showScreen('screenMatch');
    lastTime = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function curInn() { return match.innings[match.inningsNum - 1]; }
  function isUserBatting() { return curInn().batTeam.id === match.userTeam.id; }
  function curBowlerObj() {
    const inn = curInn();
    return inn.bowlerList[inn.curBowlerPos % inn.bowlerList.length];
  }
  function curBowlerStatIdx() {
    const inn = curInn();
    const bName = curBowlerObj().name;
    return inn.bowlTeam.players.findIndex(p => p.name === bName);
  }

  function updateControlVisibility() {
    const batting = isUserBatting();
    $('battingControls').classList.toggle('hidden', !batting);
    $('bowlingControls').classList.toggle('hidden', batting);
  }

  function formatOvers(balls) {
    return `${Math.floor(balls / 6)}.${balls % 6}`;
  }

  function updateScoreboard() {
    const inn = curInn();
    $('sbTeam').textContent = inn.batTeam.short;
    $('sbScore').textContent = `${inn.runs}/${inn.wickets}`;
    $('sbOvers').textContent = match.mode === 'practice'
      ? `(${formatOvers(inn.balls)} ov)`
      : `(${formatOvers(inn.balls)}/${match.overs})`;

    const crr = inn.balls > 0 ? ((inn.runs / inn.balls) * 6).toFixed(2) : '0.00';
    if (match.target !== null) {
      const need = Math.max(0, match.target - inn.runs);
      const remBalls = Math.max(1, match.overs * 6 - inn.balls);
      const rrr = ((need / remBalls) * 6).toFixed(2);
      $('sbTarget').textContent = `Target ${match.target} • Need ${need} off ${remBalls} • RRR ${rrr}`;
    } else {
      $('sbTarget').textContent = match.mode === 'practice'
        ? `Practice Nets • Extras ${inn.extras} • CRR ${crr}`
        : `1st Innings • Extras ${inn.extras} • CRR ${crr}`;
    }

    const s1 = inn.batStats[inn.strikerIdx];
    const s2 = inn.batStats[inn.nonStrikerIdx];
    $('sbBat1').textContent = `${s1.name}*`;
    $('sbBat1Score').textContent = `${s1.runs} (${s1.balls})`;
    $('sbBat2').textContent = s2 ? s2.name : '-';
    $('sbBat2Score').textContent = s2 ? `${s2.runs} (${s2.balls})` : '';

    const bIdx = curBowlerStatIdx();
    const bs = inn.bowlStats[bIdx];
    $('sbBowler').textContent = bs.name;
    $('sbBowlerFig').textContent = `${bs.wickets}-${bs.runs} (${formatOvers(bs.balls)})`;
    $('sbFreeHit').classList.toggle('hidden', !inn.freeHit);

    $('overPills').innerHTML = inn.thisOver.map(tag => {
      let cls = '';
      if (tag === '4') cls = 'four';
      else if (tag === '6') cls = 'six';
      else if (tag === 'W') cls = 'wicket';
      else if (tag === 'WD' || tag === 'NB') cls = 'extra';
      return `<span class="ball-pill ${cls}">${tag}</span>`;
    }).join('');
  }

  // Toss Flow
  let tossWinnerIsUser = false;
  function openToss() {
    userTeamId = $('selUserTeam').value;
    cpuTeamId = $('selCpuTeam').value;
    if (userTeamId === cpuTeamId) {
      cpuTeamId = TEAMS.find(t => t.id !== userTeamId).id;
      $('selCpuTeam').value = cpuTeamId;
    }
    totalOvers = parseInt($('selOvers').value, 10);
    difficulty = $('selDiff').value;

    if (mode === 'practice') {
      initMatch(true);
      return;
    }
    $('tossText').textContent = `${byId(userTeamId).name} vs ${byId(cpuTeamId).name} — Call Heads or Tails!`;
    $('tossCallBtns').classList.remove('hidden');
    $('tossChoiceBtns').classList.add('hidden');
    $('tossContinueWrap').classList.add('hidden');
    $('tossModal').classList.remove('hidden');
  }

  function resolveToss(call) {
    const flip = Math.random() < 0.5 ? 'heads' : 'tails';
    tossWinnerIsUser = flip === call;
    $('tossCallBtns').classList.add('hidden');
    if (tossWinnerIsUser) {
      $('tossText').textContent = `It's ${flip.toUpperCase()}! ${byId(userTeamId).name} won the toss. Choose to bat or bowl first:`;
      $('tossChoiceBtns').classList.remove('hidden');
    } else {
      const cpuBats = Math.random() < 0.55;
      $('tossText').textContent = `It's ${flip.toUpperCase()}! ${byId(cpuTeamId).name} won the toss and elected to ${cpuBats ? 'BAT' : 'BOWL'} first.`;
      $('tossContinueWrap').classList.remove('hidden');
      $('btnTossContinue').onclick = () => {
        $('tossModal').classList.add('hidden');
        initMatch(!cpuBats);
      };
    }
  }

  // Delivery & Physics
  function startDelivery(del = null) {
    if (phase !== 'idle' || !match) return;
    const chosen = del || DELIVERIES[Math.floor(Math.random() * DELIVERIES.length)];
    currentBall = {
      del: chosen,
      z: 1.0, // 1.0 = bowler end, 0.0 = batsman end
      x: (Math.random() - 0.5) * 0.16,
      y: 0.72,
      bounced: false,
      vy: -0.65,
      swing: chosen.swing * (Math.random() < 0.5 ? 1 : -1),
      speedFactor: (chosen.speed / 140) * (difficulty === 'legend' ? 1.15 : difficulty === 'amateur' ? 0.85 : 1.0),
      hit: false,
      isWide: Math.random() < 0.05 && match.mode !== 'practice',
      isNoBall: Math.random() < 0.035 && match.mode !== 'practice'
    };
    if (currentBall.isWide) currentBall.x = (Math.random() < 0.5 ? -1 : 1) * 0.42;
    phase = 'runup';
    bowlerRunZ = 1.18;
    ballTrail = [];
    shotArc = null;
    $('phaseBadge').textContent = isUserBatting() ? `${chosen.label.toUpperCase()} • ${chosen.speed} KPH` : 'DELIVERING...';
  }

  function playUserShot() {
    if (!match || !isUserBatting()) return;
    if (phase !== 'delivery' || !currentBall || currentBall.hit) return;
    userBatSwinging = 0.32;
    currentBall.hit = true;

    const timingErr = Math.abs(currentBall.z - 0.09); // ideal hit around z = 0.09
    const batter = curInn().batTeam.players[curInn().strikerIdx];
    const bowler = curBowlerObj();
    const skillBonus = (batter.bat - bowler.bowl) * 0.002;
    const effErr = Math.max(0, timingErr - skillBonus);

    if (currentBall.isWide) {
      resolveBallOutcome({ runs: 0, extraType: 'WD', msg: 'Wide ball! Called wide down the channel.' });
      return;
    }

    let dirAngle = selectedDir === 'off' ? -0.65 : (selectedDir === 'leg' ? 0.65 : (Math.random() - 0.5) * 0.28);
    let outcome;

    if (effErr < 0.055) {
      // Sweet spot
      sfxBatCrack(1.0);
      if (loftShot) {
        if (Math.random() < 0.78) {
          outcome = { runs: 6, msg: `MASSIVE SIX! ${batter.name} crushes it over the ${selectedDir} boundary!`, dirAngle, loft: true };
        } else {
          outcome = { runs: 4, msg: `One bounce FOUR! Screaming through the ${selectedDir} region!`, dirAngle, loft: false };
        }
      } else {
        outcome = Math.random() < 0.62
          ? { runs: 4, msg: `Glorious FOUR! Timed to perfection by ${batter.name}!`, dirAngle, loft: false }
          : { runs: 2, msg: `Crisp stroke into the gap for a quick couple.`, dirAngle, loft: false };
      }
    } else if (effErr < 0.13) {
      // Good timing
      sfxBatCrack(0.7);
      if (loftShot && Math.random() < 0.28 && !curInn().freeHit) {
        outcome = { runs: 0, wicket: 'Caught', msg: `OUT! Caught on the boundary! Mistimed loft by ${batter.name}!`, dirAngle, loft: true };
      } else {
        const r = loftShot ? (Math.random() < 0.45 ? 4 : 2) : (Math.random() < 0.35 ? 2 : 1);
        outcome = { runs: r, msg: `${batter.name} works it into the outfield for ${r}.`, dirAngle, loft: loftShot };
      }
    } else if (effErr < 0.22) {
      // Edge / mistime
      sfxBatCrack(0.35);
      if (!curInn().freeHit && Math.random() < 0.24) {
        outcome = { runs: 0, wicket: 'Run-Out', msg: `RUN OUT! Hesitation between the wickets and direct hit!`, dirAngle, loft: false };
      } else {
        outcome = { runs: Math.random() < 0.45 ? 1 : 0, msg: `Mistimed! Thick edge rolls safely for ${Math.random() < 0.45 ? 'a single' : 'no run'}.`, dirAngle, loft: false };
      }
    } else {
      // Missed
      if (!curInn().freeHit && Math.random() < 0.55) {
        outcome = { runs: 0, wicket: 'Bowled', msg: `TIMBER! ${bowler.name} shatters the stumps!`, dirAngle: 0, loft: false };
      } else {
        outcome = { runs: 0, msg: `Beaten! Good delivery zips past the outside edge.`, dirAngle: 0, loft: false };
      }
    }

    if (currentBall.isNoBall) {
      outcome.extraType = 'NB';
      outcome.wicket = null;
      outcome.msg = `NO BALL! Free Hit coming up! ` + outcome.msg;
    }

    triggerShotVisual(outcome);
    resolveBallOutcome(outcome);
  }

  function simulateCpuShot() {
    const inn = curInn();
    const batter = inn.batTeam.players[inn.strikerIdx];
    const bowler = curBowlerObj();
    const diffMod = difficulty === 'legend' ? 0.14 : (difficulty === 'amateur' ? -0.14 : 0);
    const accScore = Math.max(0, 1 - Math.abs(timingNeedle - 0.5) * 2.2) + diffMod;
    const roll = Math.random();
    const dirAngle = (Math.random() - 0.5) * 1.3;

    if (currentBall.isWide) {
      resolveBallOutcome({ runs: 0, extraType: 'WD', msg: `Wide ball from ${bowler.name}!` });
      return;
    }

    let outcome;
    const wicketChance = (0.14 + accScore * 0.18 + (bowler.bowl - batter.bat) * 0.002) * (inn.freeHit ? 0 : 1);
    if (roll < wicketChance) {
      const types = ['Bowled', 'Caught', 'LBW'];
      const wType = types[Math.floor(Math.random() * types.length)];
      outcome = { runs: 0, wicket: wType, msg: `${wType.toUpperCase()}! ${bowler.name} strikes! ${batter.name} departs!`, dirAngle, loft: wType === 'Caught' };
    } else if (roll < wicketChance + 0.12) {
      outcome = { runs: 6, msg: `SIX! ${batter.name} launches it over the ropes!`, dirAngle, loft: true };
    } else if (roll < wicketChance + 0.28) {
      outcome = { runs: 4, msg: `FOUR! ${batter.name} finds the gap beautifully.`, dirAngle, loft: false };
    } else if (roll < wicketChance + 0.58) {
      const r = Math.random() < 0.7 ? 1 : 2;
      outcome = { runs: r, msg: `${batter.name} pushes for ${r}.`, dirAngle, loft: false };
    } else {
      outcome = { runs: 0, msg: `Dot ball! Tight bowling by ${bowler.name}.`, dirAngle, loft: false };
    }

    if (currentBall.isNoBall) {
      outcome.extraType = 'NB';
      outcome.wicket = null;
      outcome.msg = `NO BALL! Free Hit awarded! ` + outcome.msg;
    }

    triggerShotVisual(outcome);
    resolveBallOutcome(outcome);
  }

  function triggerShotVisual(outcome) {
    if (outcome.runs > 0 || outcome.wicket === 'Caught') {
      shotArc = {
        t: 0,
        angle: outcome.dirAngle || 0,
        loft: !!outcome.loft,
        dist: outcome.runs === 6 ? 1.0 : (outcome.runs === 4 ? 0.92 : (outcome.wicket === 'Caught' ? 0.65 : 0.42))
      };
    }
  }

  function resolveBallOutcome(outcome) {
    const inn = curInn();
    const bat = inn.batStats[inn.strikerIdx];
    const bIdx = curBowlerStatIdx();
    const bStat = inn.bowlStats[bIdx];

    if (outcome.extraType === 'WD') {
      inn.runs += 1;
      inn.extras += 1;
      inn.wides += 1;
      bStat.runs += 1;
      inn.thisOver.push('WD');
      setBanner('WIDE!', 'extra');
    } else if (outcome.extraType === 'NB') {
      inn.runs += 1 + (outcome.runs || 0);
      inn.extras += 1;
      inn.noBalls += 1;
      inn.freeHit = true;
      bat.runs += outcome.runs || 0;
      bat.balls += 1;
      bStat.runs += 1 + (outcome.runs || 0);
      inn.thisOver.push('NB');
      setBanner('NO BALL!', 'extra');
    } else {
      // Legal delivery
      inn.freeHit = false;
      inn.balls += 1;
      bStat.balls += 1;
      bat.balls += 1;

      if (outcome.wicket) {
        inn.wickets += 1;
        bat.out = true;
        bat.howOut = `${outcome.wicket} b ${bStat.name}`;
        bStat.wickets += 1;
        inn.thisOver.push('W');
        setBanner(outcome.wicket.toUpperCase() + '!', 'wicket');
        if (inn.nextBatIdx < inn.batTeam.players.length && inn.wickets < 10) {
          inn.strikerIdx = inn.nextBatIdx++;
        }
      } else {
        const r = outcome.runs || 0;
        inn.runs += r;
        bat.runs += r;
        bStat.runs += r;
        if (r === 4) { bat.fours += 1; setBanner('FOUR!', 'four'); }
        if (r === 6) { bat.sixes += 1; setBanner('SIX!', 'six'); }
        inn.thisOver.push(String(r));
        if (r % 2 === 1) {
          [inn.strikerIdx, inn.nonStrikerIdx] = [inn.nonStrikerIdx, inn.strikerIdx];
        }
      }

      // Over completion
      if (inn.balls % 6 === 0 && inn.wickets < 10 && inn.balls < match.overs * 6) {
        [inn.strikerIdx, inn.nonStrikerIdx] = [inn.nonStrikerIdx, inn.strikerIdx];
        inn.curBowlerPos += 1;
        inn.thisOver = [];
      }
    }

    setCommentary(outcome.msg);
    updateScoreboard();
    phase = 'result_pause';
    bowlTimer = 1.45;
  }

  function checkMatchProgress() {
    if (match.mode === 'practice') {
      phase = 'idle';
      bowlTimer = 0.7;
      return;
    }
    const inn = curInn();
    const targetReached = match.target !== null && inn.runs >= match.target;
    const allOut = inn.wickets >= 10;
    const oversDone = inn.balls >= match.overs * 6;

    if (targetReached || allOut || oversDone) {
      if (match.inningsNum === 1) {
        match.target = inn.runs + 1;
        $('inningsBreakText').textContent = `${inn.batTeam.name} posted ${inn.runs}/${inn.wickets} (${formatOvers(inn.balls)} ov). ${inn.bowlTeam.name} need ${match.target} runs to win!`;
        $('inningsModal').classList.remove('hidden');
        phase = 'paused';
      } else {
        showMatchResults();
      }
    } else {
      phase = 'idle';
      bowlTimer = isUserBatting() ? 0.85 : 0.4;
    }
  }

  function startSecondInnings() {
    $('inningsModal').classList.add('hidden');
    const first = match.innings[0];
    match.innings[1] = createInnings(first.bowlTeam, first.batTeam);
    match.inningsNum = 2;
    phase = 'idle';
    bowlTimer = 0.9;
    ballTrail = [];
    shotArc = null;
    updateControlVisibility();
    updateScoreboard();
    setCommentary(`2nd Innings underway! ${curInn().batTeam.name} need ${match.target} to win.`);
  }

  function showMatchResults() {
    const i1 = match.innings[0];
    const i2 = match.innings[1];
    let headline = 'Match Tied!';
    let sub = `${i1.batTeam.name} ${i1.runs}/${i1.wickets} vs ${i2.batTeam.name} ${i2.runs}/${i2.wickets}`;
    let userWon = false;

    if (i2.runs > i1.runs) {
      const wLeft = 10 - i2.wickets;
      headline = `${i2.batTeam.name} win by ${wLeft} wicket${wLeft === 1 ? '' : 's'}!`;
      userWon = i2.batTeam.id === match.userTeam.id;
    } else if (i1.runs > i2.runs) {
      const rDiff = i1.runs - i2.runs;
      headline = `${i1.batTeam.name} win by ${rDiff} run${rDiff === 1 ? '' : 's'}!`;
      userWon = i1.batTeam.id === match.userTeam.id;
    }

    // Player of the Match
    const allBat = [...i1.batStats, ...i2.batStats];
    const allBowl = [...i1.bowlStats, ...i2.bowlStats];
    let best = { name: allBat[0].name, score: 0, text: '' };
    allBat.forEach(b => {
      if (b.runs > best.score) best = { name: b.name, score: b.runs, text: `${b.runs} (${b.balls})` };
    });
    allBowl.forEach(bw => {
      const pts = bw.wickets * 24;
      if (pts > best.score) best = { name: bw.name, score: pts, text: `${bw.wickets}-${bw.runs}` };
    });

    $('resHeadline').textContent = headline;
    $('resSubline').textContent = sub;
    $('resPotm').textContent = `⭐ Player of the Match: ${best.name} (${best.text})`;

    const nextBtn = $('btnNextRound');
    if (match.mode === 'tournament' && tournamentRound === 0 && userWon) {
      nextBtn.classList.remove('hidden');
      nextBtn.textContent = '🏆 Play Grand Final';
    } else {
      nextBtn.classList.add('hidden');
    }

    $('scorecardsContainer').innerHTML = [i1, i2].map((inn, idx) => `
      <div class="card">
        <h3 style="color:var(--gold-bright);margin-bottom:10px;">${idx === 0 ? '1st' : '2nd'} Innings — ${inn.batTeam.name} ${inn.runs}/${inn.wickets} (${formatOvers(inn.balls)})</h3>
        <div class="table-wrap" style="margin-bottom:14px;">
          <table class="score-table">
            <thead><tr><th>Batter</th><th>Dismissal</th><th class="num">R</th><th class="num">B</th><th class="num">4s</th><th class="num">6s</th></tr></thead>
            <tbody>
              ${inn.batStats.filter(b => b.balls > 0 || b.out).map(b => `
                <tr><td><strong>${b.name}</strong></td><td style="color:var(--text-muted);font-size:11px;">${b.howOut}</td><td class="num"><strong>${b.runs}</strong></td><td class="num">${b.balls}</td><td class="num">${b.fours}</td><td class="num">${b.sixes}</td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="table-wrap">
          <table class="score-table">
            <thead><tr><th>Bowler</th><th class="num">O</th><th class="num">R</th><th class="num">W</th></tr></thead>
            <tbody>
              ${inn.bowlStats.filter(bw => bw.balls > 0).map(bw => `
                <tr><td><strong>${bw.name}</strong></td><td class="num">${formatOvers(bw.balls)}</td><td class="num">${bw.runs}</td><td class="num"><strong>${bw.wickets}</strong></td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `).join('');

    showScreen('screenResult');
  }

  // 3D Projection Helper (z: 0 = batsman near camera, 1.3 = bowler far end)
  function project(x, y, z) {
    const depth = 1.0 + z * 1.45;
    const scale = 1.0 / depth;
    const sx = W / 2 + x * 340 * scale;
    const sy = 595 - z * 245 * (0.92 + 0.08 * scale) - y * 240 * scale;
    return { x: sx, y: sy, s: scale };
  }

  // Rendering
  function drawStadium(t) {
    // Night Sky
    const sky = ctx.createLinearGradient(0, 0, 0, 310);
    sky.addColorStop(0, '#040a14');
    sky.addColorStop(0.7, '#0d223d');
    sky.addColorStop(1, '#12314a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 310);

    // Floodlight towers
    [130, 340, 940, 1150].forEach(lx => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(lx - 6, 48, 12, 165);
      const glow = ctx.createRadialGradient(lx, 54, 4, lx, 54, 150);
      glow.addColorStop(0, 'rgba(255, 250, 220, 0.92)');
      glow.addColorStop(0.2, 'rgba(245, 220, 130, 0.35)');
      glow.addColorStop(1, 'rgba(245, 220, 130, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, 54, 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(lx - 26, 38, 52, 22);
    });

    // Stadium stand bowl
    ctx.fillStyle = '#091627';
    ctx.beginPath();
    ctx.ellipse(W / 2, 285, 680, 145, 0, Math.PI, 0);
    ctx.fill();

    // Crowd dots
    crowdDots.forEach(d => {
      const bounce = crowdExcitement > 0.25 ? Math.sin(t * 14 + d.phase) * 4 * crowdExcitement : 0;
      ctx.fillStyle = d.c;
      ctx.fillRect(d.x, d.y + bounce, 3, 3);
    });

    // Outfield lush green
    const grass = ctx.createRadialGradient(W / 2, 490, 80, W / 2, 520, 740);
    grass.addColorStop(0, '#1f914f');
    grass.addColorStop(0.6, '#136b38');
    grass.addColorStop(1, '#09381d');
    ctx.fillStyle = grass;
    ctx.beginPath();
    ctx.ellipse(W / 2, 515, 760, 265, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boundary rope
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(W / 2, 505, 600, 210, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 30-yard circle
    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(W / 2, 470, 320, 118, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 22-yard pitch
    const bl = project(-0.24, 0, -0.05);
    const br = project(0.24, 0, -0.05);
    const fl = project(-0.24, 0, 1.05);
    const fr = project(0.24, 0, 1.05);
    const pitchGrad = ctx.createLinearGradient(0, fl.y, 0, bl.y);
    pitchGrad.addColorStop(0, '#b58d50');
    pitchGrad.addColorStop(0.5, '#d6b274');
    pitchGrad.addColorStop(1, '#be9556');
    ctx.fillStyle = pitchGrad;
    ctx.beginPath();
    ctx.moveTo(fl.x, fl.y);
    ctx.lineTo(fr.x, fr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.fill();

    // Crease lines
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    [0.08, 0.92].forEach(cz => {
      const a = project(-0.28, 0, cz);
      const b = project(0.28, 0, cz);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });
  }

  function drawStumps(z, flying = false) {
    [-0.06, 0, 0.06].forEach(sx => {
      const base = project(sx, 0, z);
      const top = project(sx, 0.28, z);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = Math.max(2, 5 * base.s);
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(top.x + (flying ? (sx * 450 * bailsFlying) : 0), top.y - (flying ? bailsFlying * 35 : 0));
      ctx.stroke();
    });
    if (!flying) {
      const l = project(-0.07, 0.29, z);
      const r = project(0.07, 0.29, z);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(2, 4 * l.s);
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
    }
  }

  function drawPlayer(x, z, color, accent, role = 'bat') {
    const p = project(x, 0, z);
    const s = p.s;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 18 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(3, 8 * s);
    ctx.beginPath();
    ctx.moveTo(p.x - 6 * s, p.y - 34 * s);
    ctx.lineTo(p.x - 8 * s, p.y);
    ctx.moveTo(p.x + 6 * s, p.y - 34 * s);
    ctx.lineTo(p.x + 8 * s, p.y);
    ctx.stroke();
    // Torso jersey
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(p.x - 14 * s, p.y - 72 * s, 28 * s, 40 * s, 6 * s);
    ctx.fill();
    // Accent stripe
    ctx.fillStyle = accent;
    ctx.fillRect(p.x - 14 * s, p.y - 52 * s, 28 * s, 5 * s);
    // Head / helmet
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 84 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    if (role === 'bat' || role === 'wk') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 87 * s, 11.5 * s, Math.PI, 0);
      ctx.fill();
    }
    // Bat
    if (role === 'bat') {
      const swingAng = userBatSwinging > 0 ? -1.4 : 0.4;
      ctx.save();
      ctx.translate(p.x + 12 * s, p.y - 44 * s);
      ctx.rotate(swingAng);
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(0, 0, 7 * s, 44 * s);
      ctx.fillStyle = '#111827';
      ctx.fillRect(1 * s, -10 * s, 5 * s, 12 * s);
      ctx.restore();
    }
  }

  function drawTimingMeter() {
    if (!match || (phase !== 'delivery' && phase !== 'runup')) return;
    const bx = W / 2 - 140;
    const by = H - 56;
    const bw = 280;
    const bh = 18;
    ctx.fillStyle = 'rgba(5,13,24,0.85)';
    ctx.strokeStyle = 'rgba(245,197,66,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 9);
    ctx.fill();
    ctx.stroke();

    // Sweet spot zone
    ctx.fillStyle = '#10b981';
    ctx.fillRect(bx + bw * 0.4, by + 2, bw * 0.2, bh - 4);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(bx + bw * 0.46, by + 2, bw * 0.08, bh - 4);

    // Marker
    let pos = isUserBatting() ? Math.max(0, Math.min(1, 1 - (currentBall ? currentBall.z : 1))) : timingNeedle;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx + bw * pos - 3, by - 4, 6, bh + 8);
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const t = now / 1000;

    // Timers
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) $('eventBanner').classList.remove('show');
    }
    crowdExcitement = Math.max(0.15, crowdExcitement - dt * 0.35);
    if (bailsFlying > 0) bailsFlying = Math.max(0, bailsFlying - dt);
    if (userBatSwinging > 0) userBatSwinging = Math.max(0, userBatSwinging - dt);

    // Timing needle for bowling
    if (!isUserBatting() && (phase === 'idle' || phase === 'runup')) {
      timingNeedle += timingDir * dt * 1.45;
      if (timingNeedle > 1) { timingNeedle = 1; timingDir = -1; }
      if (timingNeedle < 0) { timingNeedle = 0; timingDir = 1; }
    }

    // State Machine
    if (match) {
      if (phase === 'idle') {
        if (isUserBatting()) {
          bowlTimer -= dt;
          if (bowlTimer <= 0) startDelivery();
        }
      } else if (phase === 'runup') {
        bowlerRunZ -= dt * 0.55;
        if (bowlerRunZ <= 0.96) {
          phase = 'delivery';
          $('phaseBadge').textContent = isUserBatting() ? 'SWING NOW! (SPACE)' : 'BALL IN PLAY';
        }
      } else if (phase === 'delivery' && currentBall) {
        currentBall.z -= dt * 0.68 * currentBall.speedFactor;
        currentBall.x += currentBall.swing * dt * 0.25;
        if (!currentBall.bounced) {
          currentBall.vy -= dt * 2.2;
          currentBall.y += currentBall.vy * dt;
          if (currentBall.y <= 0.02) {
            currentBall.y = 0.02;
            currentBall.bounced = true;
            currentBall.vy = currentBall.del.bounce * 0.85;
          }
        } else {
          currentBall.vy -= dt * 1.45;
          currentBall.y = Math.max(0.02, currentBall.y + currentBall.vy * dt);
        }

        ballTrail.push(project(currentBall.x, currentBall.y, currentBall.z));
        if (ballTrail.length > 14) ballTrail.shift();

        if (!isUserBatting() && currentBall.z <= 0.08 && !currentBall.hit) {
          currentBall.hit = true;
          simulateCpuShot();
        } else if (isUserBatting() && currentBall.z < -0.08 && !currentBall.hit) {
          currentBall.hit = true;
          if (currentBall.isWide) {
            resolveBallOutcome({ runs: 0, extraType: 'WD', msg: 'Wide ball left alone!' });
          } else if (!curInn().freeHit && Math.abs(currentBall.x) < 0.14 && currentBall.y < 0.34) {
            resolveBallOutcome({ runs: 0, wicket: 'Bowled', msg: 'BOWLED! Clean through the gates!' });
          } else {
            resolveBallOutcome({ runs: 0, msg: 'Dot ball! Left alone to the wicketkeeper.' });
          }
        }
      } else if (phase === 'result_pause') {
        bowlTimer -= dt;
        if (shotArc) shotArc.t += dt * 1.2;
        if (bowlTimer <= 0) {
          checkMatchProgress();
        }
      }
    }

    // Draw Frame
    drawStadium(t);
    const inn = curInn();
    const fieldC = inn.bowlTeam.primaryColor;
    const fieldA = inn.bowlTeam.accent;
    const batC = inn.batTeam.primaryColor;
    const batA = inn.batTeam.accent;

    // Far stumps & fielders
    drawStumps(0.95, false);
    [[-0.85, 0.72], [0.85, 0.72], [-0.55, 0.42], [0.55, 0.42], [-0.15, 1.35], [0.22, 1.35]].forEach(([fx, fz]) => {
      drawPlayer(fx, fz, fieldC, fieldA, 'field');
    });

    // Bowler
    drawPlayer(0.14, bowlerRunZ, fieldC, fieldA, 'bowl');
    // Non-striker
    drawPlayer(-0.22, 0.92, batC, batA, 'bat');
    // Striker batsman
    drawPlayer(-0.18, 0.06, batC, batA, 'bat');
    // Near stumps
    drawStumps(0.0, bailsFlying > 0);
    // Wicketkeeper behind near stumps
    drawPlayer(0.04, -0.18, fieldC, fieldA, 'wk');

    // Ball trail & ball
    if (phase === 'delivery' && currentBall) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ballTrail.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      ctx.stroke();

      const bp = project(currentBall.x, currentBall.y, currentBall.z);
      const sp = project(currentBall.x, 0, currentBall.z);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 6 * sp.s, 2.5 * sp.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, Math.max(4, 9 * bp.s), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bp.x - 2 * bp.s, bp.y - 2 * bp.s, Math.max(1.5, 2.5 * bp.s), 0, Math.PI * 2);
      ctx.fill();
    }

    // Hit Shot Arc
    if (shotArc && shotArc.t < 1.2) {
      const k = Math.min(1, shotArc.t);
      const sx = W / 2 + Math.sin(shotArc.angle) * shotArc.dist * 580 * k;
      const sy = 560 - k * 240 - (shotArc.loft ? Math.sin(k * Math.PI) * 190 : Math.sin(k * Math.PI) * 40);
      ctx.strokeStyle = shotArc.loft ? 'rgba(253,224,71,0.85)' : 'rgba(96,165,250,0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(W / 2, 560);
      ctx.quadraticCurveTo(W / 2 + Math.sin(shotArc.angle) * shotArc.dist * 300, shotArc.loft ? 160 : 410, sx, sy);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => {
      p.life -= dt;
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    drawTimingMeter();
    rafId = requestAnimationFrame(loop);
  }

  // Event Bindings
  $('btnHomeBrand').onclick = $('navHome').onclick = $('btnBackHomeFromSetup').onclick = $('btnBackHomeFromControls').onclick = $('btnResultHome').onclick = () => showScreen('screenHome');
  $('navTeams').onclick = $('homeQuickMatch').onclick = $('cardQuickMatch').onclick = $('navQuickPlay').onclick = () => openSetup('quick');
  $('homeTournament').onclick = $('cardTournament').onclick = () => openSetup('tournament');
  $('homePractice').onclick = $('cardPractice').onclick = () => openSetup('practice');
  $('navControls').onclick = () => showScreen('screenControls');

  $('btnMute').onclick = () => {
    muted = !muted;
    $('btnMute').textContent = muted ? '🔇 Sound OFF' : '🔊 Sound ON';
  };

  $('selUserTeam').onchange = (e) => {
    userTeamId = e.target.value;
    if (cpuTeamId === userTeamId) {
      cpuTeamId = TEAMS.find(t => t.id !== userTeamId).id;
      $('selCpuTeam').value = cpuTeamId;
    }
    renderTeamsGrid();
    renderSquad(byId(userTeamId));
  };
  $('selCpuTeam').onchange = (e) => {
    cpuTeamId = e.target.value;
    if (userTeamId === cpuTeamId) {
      userTeamId = TEAMS.find(t => t.id !== cpuTeamId).id;
      $('selUserTeam').value = userTeamId;
    }
    renderTeamsGrid();
  };

  $('btnStartToss').onclick = openToss;
  $('btnCallHeads').onclick = () => resolveToss('heads');
  $('btnCallTails').onclick = () => resolveToss('tails');
  $('btnChooseBat').onclick = () => { $('tossModal').classList.add('hidden'); initMatch(true); };
  $('btnChooseBowl').onclick = () => { $('tossModal').classList.add('hidden'); initMatch(false); };
  $('btnStartSecondInnings').onclick = startSecondInnings;

  $('btnExitMatch').onclick = () => showScreen('screenHome');
  $('btnRematch').onclick = () => openToss();
  $('btnNextRound').onclick = () => {
    tournamentRound = 1;
    const finalists = TEAMS.filter(t => t.id !== userTeamId && t.id !== cpuTeamId);
    cpuTeamId = finalists[0].id;
    openToss();
  };

  // Shot direction & loft buttons
  ['btnDirOff', 'btnDirStraight', 'btnDirLeg'].forEach(id => {
    $(id).onclick = () => {
      selectedDir = $(id).dataset.dir;
      ['btnDirOff', 'btnDirStraight', 'btnDirLeg'].forEach(k => $(k).classList.toggle('active', k === id));
    };
  });
  $('btnLoft').onclick = () => {
    loftShot = !loftShot;
    $('btnLoft').classList.toggle('active', loftShot);
  };
  $('btnAction').onclick = playUserShot;
  canvas.onclick = () => {
    if (!match) return;
    if (isUserBatting()) playUserShot();
    else if (phase === 'idle') startDelivery(selectedDelivery);
  };

  document.querySelectorAll('#bowlingControls [data-del]').forEach(btn => {
    btn.onclick = () => {
      selectedDelivery = DELIVERIES.find(d => d.id === btn.dataset.del) || DELIVERIES[0];
      document.querySelectorAll('#bowlingControls [data-del]').forEach(b => b.classList.toggle('active', b === btn));
    };
  });
  $('btnBowlAction').onclick = () => {
    if (phase === 'idle' && !isUserBatting()) startDelivery(selectedDelivery);
  };

  window.addEventListener('keydown', (e) => {
    if ($('screenMatch').classList.contains('hidden')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (isUserBatting()) playUserShot();
      else if (phase === 'idle') startDelivery(selectedDelivery);
    } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'Q') {
      $('btnDirOff').click();
    } else if (e.key === 's' || e.key === 'S') {
      $('btnDirStraight').click();
    } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight' || e.key === 'e' || e.key === 'E') {
      $('btnDirLeg').click();
    } else if (e.key === 'w' || e.key === 'W') {
      $('btnLoft').click();
    } else if (['1', '2', '3', '4', '5'].includes(e.key) && !isUserBatting()) {
      const idx = parseInt(e.key, 10) - 1;
      const btns = document.querySelectorAll('#bowlingControls [data-del]');
      if (btns[idx]) btns[idx].click();
    }
  });

  // Boot
  populateSelects();
  showScreen('screenHome');
})();
