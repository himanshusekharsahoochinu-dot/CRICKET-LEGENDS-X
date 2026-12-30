"""
CRICKET LEGENDS X — 3D-Perspective Python Desktop Edition (Pygame)
Run:
    pip install -r requirements.txt
    python main.py
"""
import math
import random
import sys
import pygame
from teams import TEAMS

WIDTH, HEIGHT = 1280, 720
FPS = 60

# Palette
BG_DARK = (5, 13, 24)
NAVY = (12, 28, 48)
GOLD = (245, 197, 66)
GOLD_BRIGHT = (255, 224, 122)
EMERALD = (16, 185, 129)
CRIMSON = (239, 68, 68)
WHITE = (248, 250, 252)
MUTED = (148, 163, 184)
CYAN = (56, 189, 248)

DELIVERIES = [
    {"name": "Yorker", "speed": 146, "bounce": 0.08, "swing": 0.08},
    {"name": "Good Length", "speed": 138, "bounce": 0.30, "swing": 0.14},
    {"name": "Bouncer", "speed": 144, "bounce": 0.72, "swing": 0.05},
    {"name": "Outswinger", "speed": 134, "bounce": 0.28, "swing": 0.32},
    {"name": "Leg Spin", "speed": 88, "bounce": 0.38, "swing": -0.26},
]


def project(x: float, y: float, z: float):
    """3D world (x, y, z) -> 2D screen coordinate + scale."""
    depth = 1.0 + z * 1.45
    scale = 1.0 / depth
    sx = WIDTH * 0.5 + x * 340 * scale
    sy = 595 - z * 245 * (0.92 + 0.08 * scale) - y * 240 * scale
    return sx, sy, scale


def fmt_overs(balls: int) -> str:
    return f"{balls // 6}.{balls % 6}"


class Innings:
    def __init__(self, bat_team, bowl_team):
        self.bat_team = bat_team
        self.bowl_team = bowl_team
        self.runs = 0
        self.wickets = 0
        self.balls = 0
        self.extras = 0
        self.free_hit = False
        self.striker = 0
        self.non_striker = 1
        self.next_bat = 2
        self.bowler_pos = 0
        self.bowlers = [p for p in bowl_team["players"] if p[1] in ("BOWL", "AR")][-5:]
        if not self.bowlers:
            self.bowlers = bowl_team["players"][6:]
        self.this_over = []
        self.bat_stats = [
            {"name": p[0], "runs": 0, "balls": 0, "4s": 0, "6s": 0, "out": False, "how": "not out"}
            for p in bat_team["players"]
        ]
        self.bowl_stats = [
            {"name": p[0], "balls": 0, "runs": 0, "wickets": 0}
            for p in bowl_team["players"]
        ]

    @property
    def current_bowler(self):
        return self.bowlers[self.bowler_pos % len(self.bowlers)]

    def bowler_idx(self) -> int:
        bname = self.current_bowler[0]
        for i, p in enumerate(self.bowl_team["players"]):
            if p[0] == bname:
                return i
        return 0


class CricketLegendsX:
    def __init__(self):
        pygame.init()
        pygame.display.set_caption("CRICKET LEGENDS X — 3D Python Edition")
        self.screen = pygame.display.set_mode((WIDTH, HEIGHT))
        self.clock = pygame.time.Clock()

        self.f_hero = pygame.font.SysFont("segoeui,arial", 54, bold=True)
        self.f_title = pygame.font.SysFont("segoeui,arial", 30, bold=True)
        self.f_med = pygame.font.SysFont("segoeui,arial", 20, bold=True)
        self.f_sm = pygame.font.SysFont("segoeui,arial", 16)
        self.f_xs = pygame.font.SysFont("segoeui,arial", 13, bold=True)

        self.state = "HOME"  # HOME, SETUP, PLAYING, BREAK, RESULT
        self.mode = "quick"  # quick, tournament, practice
        self.user_idx = 0
        self.cpu_idx = 1
        self.overs = 2

        self.innings = [None, None]
        self.inn_num = 1
        self.target = None
        self.user_bats_first = True

        # Gameplay vars
        self.phase = "idle"
        self.bowl_timer = 0.8
        self.bowler_z = 1.15
        self.ball = None
        self.trail = []
        self.particles = []
        self.shot_dir = "straight"
        self.loft = False
        self.sel_del = 0
        self.commentary = "Welcome to CRICKET LEGENDS X! Choose your mode to begin."
        self.banner_text = ""
        self.banner_color = GOLD
        self.banner_timer = 0.0
        self.swing_timer = 0.0
        self.bails_timer = 0.0
        self.crowd_hype = 0.15

        self.crowd = []
        for i in range(380):
            ang = math.pi + (i / 380.0) * math.pi
            row = i % 4
            rx = 560 + row * 28
            ry = 175 + row * 16
            colors = [GOLD, WHITE, CYAN, EMERALD, (249, 115, 22), CRIMSON]
            self.crowd.append((
                WIDTH * 0.5 + math.cos(ang) * rx,
                285 + math.sin(ang) * ry * 0.52,
                colors[i % len(colors)],
                random.uniform(0, math.pi * 2),
            ))

    @property
    def cur(self) -> Innings:
        return self.innings[self.inn_num - 1]

    def user_is_batting(self) -> bool:
        return self.cur.bat_team["id"] == TEAMS[self.user_idx]["id"]

    def start_match(self, mode="quick"):
        self.mode = mode
        u_team = TEAMS[self.user_idx]
        c_team = TEAMS[self.cpu_idx]
        self.innings = [Innings(u_team, c_team), None]
        self.inn_num = 1
        self.target = None
        self.phase = "idle"
        self.bowl_timer = 0.9
        self.trail = []
        self.commentary = f"{u_team['name']} vs {c_team['name']} — {u_team['name']} batting! Press SPACE to play shot."
        self.state = "PLAYING"

    def set_banner(self, text: str, color):
        self.banner_text = text
        self.banner_color = color
        self.banner_timer = 1.4
        self.crowd_hype = 1.0
        for _ in range(30):
            self.particles.append([
                WIDTH * 0.5 + random.uniform(-90, 90),
                HEIGHT * 0.42,
                random.uniform(-220, 220),
                random.uniform(-260, -80),
                random.uniform(0.7, 1.3),
                color,
            ])

    def start_delivery(self):
        d = DELIVERIES[self.sel_del if not self.user_is_batting() else random.randint(0, len(DELIVERIES) - 1)]
        self.ball = {
            "del": d,
            "z": 1.0,
            "x": random.uniform(-0.09, 0.09),
            "y": 0.72,
            "vy": -0.62,
            "bounced": False,
            "swing": d["swing"] * random.choice([-1, 1]),
            "speed": d["speed"] / 140.0,
            "hit": False,
            "wide": random.random() < 0.05 and self.mode != "practice",
            "noball": random.random() < 0.035 and self.mode != "practice",
        }
        if self.ball["wide"]:
            self.ball["x"] = random.choice([-0.42, 0.42])
        self.bowler_z = 1.18
        self.trail = []
        self.phase = "runup"

    def play_shot(self):
        if self.phase != "delivery" or not self.ball or self.ball["hit"]:
            return
        self.swing_timer = 0.28
        self.ball["hit"] = True
        b = self.ball
        err = abs(b["z"] - 0.09)
        bat_name = self.cur.bat_team["players"][self.cur.striker][0]
        bowl_name = self.cur.current_bowler[0]

        if b["wide"]:
            self.resolve_ball(0, None, "WD", "Wide ball called!")
            return

        if err < 0.06:
            if self.loft and random.random() < 0.78:
                self.resolve_ball(6, None, "NB" if b["noball"] else None, f"MASSIVE SIX! {bat_name} sends it into the stands!")
            else:
                self.resolve_ball(4, None, "NB" if b["noball"] else None, f"Glorious FOUR! Timed sweetly by {bat_name}!")
        elif err < 0.14:
            if self.loft and random.random() < 0.26 and not self.cur.free_hit and not b["noball"]:
                self.resolve_ball(0, "Caught", None, f"OUT! Caught in the deep! {bat_name} departs!")
            else:
                r = 2 if random.random() < 0.45 else 1
                self.resolve_ball(r, None, "NB" if b["noball"] else None, f"{bat_name} drives into the gap for {r}.")
        elif err < 0.23:
            if not self.cur.free_hit and not b["noball"] and random.random() < 0.2:
                self.resolve_ball(0, "Run-Out", None, "RUN OUT! Direct hit at the stumps!")
            else:
                r = 1 if random.random() < 0.4 else 0
                self.resolve_ball(r, None, None, "Thick edge rolls safely for " + ("a single." if r else "no run."))
        else:
            if not self.cur.free_hit and not b["noball"] and random.random() < 0.55:
                self.bails_timer = 1.3
                self.resolve_ball(0, "Bowled", None, f"TIMBER! {bowl_name} shatters the stumps!")
            else:
                self.resolve_ball(0, None, None, "Beaten! Fast delivery zips past the bat.")

    def sim_cpu_shot(self):
        bat_name = self.cur.bat_team["players"][self.cur.striker][0]
        bowl_name = self.cur.current_bowler[0]
        b = self.ball
        if b["wide"]:
            self.resolve_ball(0, None, "WD", f"Wide ball by {bowl_name}!")
            return
        roll = random.random()
        if roll < 0.19 and not self.cur.free_hit and not b["noball"]:
            wtype = random.choice(["Bowled", "Caught", "LBW"])
            if wtype == "Bowled":
                self.bails_timer = 1.3
            self.resolve_ball(0, wtype, None, f"{wtype.upper()}! {bowl_name} gets {bat_name}!")
        elif roll < 0.30:
            self.resolve_ball(6, None, None, f"SIX! {bat_name} launches it over mid-wicket!")
        elif roll < 0.46:
            self.resolve_ball(4, None, None, f"FOUR! {bat_name} pierces the infield!")
        elif roll < 0.74:
            r = 1 if random.random() < 0.7 else 2
            self.resolve_ball(r, None, None, f"{bat_name} collects {r}.")
        else:
            self.resolve_ball(0, None, None, f"Dot ball! Great line by {bowl_name}.")

    def resolve_ball(self, runs: int, wicket, extra, msg: str):
        inn = self.cur
        bs = inn.bat_stats[inn.striker]
        bw = inn.bowl_stats[inn.bowler_idx()]

        if extra == "WD":
            inn.runs += 1
            inn.extras += 1
            bw["runs"] += 1
            inn.this_over.append("WD")
            self.set_banner("WIDE!", (168, 85, 247))
        elif extra == "NB":
            inn.runs += 1 + runs
            inn.extras += 1
            inn.free_hit = True
            bs["runs"] += runs
            bs["balls"] += 1
            bw["runs"] += 1 + runs
            inn.this_over.append("NB")
            self.set_banner("NO BALL!", (168, 85, 247))
        else:
            inn.free_hit = False
            inn.balls += 1
            bs["balls"] += 1
            bw["balls"] += 1
            if wicket:
                inn.wickets += 1
                bs["out"] = True
                bs["how"] = f"{wicket} b {bw['name']}"
                bw["wickets"] += 1
                inn.this_over.append("W")
                self.set_banner(wicket.upper() + "!", CRIMSON)
                if inn.next_bat < 11 and inn.wickets < 10:
                    inn.striker = inn.next_bat
                    inn.next_bat += 1
            else:
                inn.runs += runs
                bs["runs"] += runs
                bw["runs"] += runs
                if runs == 4:
                    bs["4s"] += 1
                    self.set_banner("FOUR!", CYAN)
                elif runs == 6:
                    bs["6s"] += 1
                    self.set_banner("SIX!", GOLD)
                inn.this_over.append(str(runs))
                if runs % 2 == 1:
                    inn.striker, inn.non_striker = inn.non_striker, inn.striker

            if inn.balls % 6 == 0 and inn.wickets < 10 and (self.mode == "practice" or inn.balls < self.overs * 6):
                inn.striker, inn.non_striker = inn.non_striker, inn.striker
                inn.bowler_pos += 1
                inn.this_over = []

        self.commentary = msg
        self.phase = "pause"
        self.bowl_timer = 1.25

    def check_innings_end(self):
        if self.mode == "practice":
            self.phase = "idle"
            self.bowl_timer = 0.7
            return
        inn = self.cur
        done = inn.wickets >= 10 or inn.balls >= self.overs * 6 or (self.target is not None and inn.runs >= self.target)
        if done:
            if self.inn_num == 1:
                self.target = inn.runs + 1
                self.state = "BREAK"
            else:
                self.state = "RESULT"
        else:
            self.phase = "idle"
            self.bowl_timer = 0.75

    def draw_stadium(self, t: float):
        self.screen.fill(BG_DARK)
        # Floodlight towers
        for lx in (130, 340, 940, 1150):
            pygame.draw.rect(self.screen, (30, 41, 59), (lx - 6, 48, 12, 165))
            pygame.draw.rect(self.screen, (255, 249, 214), (lx - 26, 38, 52, 20))
            glow = pygame.Surface((220, 220), pygame.SRCALPHA)
            pygame.draw.circle(glow, (245, 220, 130, 55), (110, 110), 100)
            self.screen.blit(glow, (lx - 110, 48 - 110))

        # Stadium stand
        pygame.draw.ellipse(self.screen, (9, 22, 39), (WIDTH * 0.5 - 680, 140, 1360, 290))
        for cx, cy, col, ph in self.crowd:
            dy = math.sin(t * 14 + ph) * 4 * self.crowd_hype if self.crowd_hype > 0.25 else 0
            pygame.draw.rect(self.screen, col, (cx, cy + dy, 3, 3))

        # Outfield
        pygame.draw.ellipse(self.screen, (18, 115, 58), (WIDTH * 0.5 - 760, 250, 1520, 530))
        pygame.draw.ellipse(self.screen, GOLD, (WIDTH * 0.5 - 600, 295, 1200, 420), 3)
        pygame.draw.ellipse(self.screen, (200, 220, 205), (WIDTH * 0.5 - 320, 355, 640, 236), 1)

        # Pitch
        pts = [
            project(-0.24, 0, 1.05)[:2],
            project(0.24, 0, 1.05)[:2],
            project(0.24, 0, -0.05)[:2],
            project(-0.24, 0, -0.05)[:2],
        ]
        pygame.draw.polygon(self.screen, (208, 172, 110), pts)
        for cz in (0.08, 0.92):
            pygame.draw.line(self.screen, WHITE, project(-0.28, 0, cz)[:2], project(0.28, 0, cz)[:2], 2)

    def draw_stumps(self, z: float, flying=False):
        for sx in (-0.06, 0.0, 0.06):
            bx, by, bs = project(sx, 0, z)
            tx, ty, _ = project(sx, 0.28, z)
            off_x = sx * 420 * self.bails_timer if flying else 0
            off_y = -32 * self.bails_timer if flying else 0
            pygame.draw.line(self.screen, (253, 230, 138), (bx, by), (tx + off_x, ty + off_y), max(2, int(5 * bs)))
        if not flying:
            lx, ly, ls = project(-0.07, 0.29, z)
            rx, ry, _ = project(0.07, 0.29, z)
            pygame.draw.line(self.screen, GOLD, (lx, ly), (rx, ry), max(2, int(4 * ls)))

    def draw_player(self, x: float, z: float, color, accent, role="bat"):
        px, py, s = project(x, 0, z)
        pygame.draw.ellipse(self.screen, (8, 52, 26), (px - 18 * s, py - 5 * s, 36 * s, 10 * s))
        pygame.draw.line(self.screen, WHITE, (px - 6 * s, py - 34 * s), (px - 8 * s, py), max(2, int(7 * s)))
        pygame.draw.line(self.screen, WHITE, (px + 6 * s, py - 34 * s), (px + 8 * s, py), max(2, int(7 * s)))
        pygame.draw.rect(self.screen, color, (px - 14 * s, py - 72 * s, 28 * s, 40 * s), border_radius=5)
        pygame.draw.rect(self.screen, accent, (px - 14 * s, py - 52 * s, 28 * s, 5 * s))
        pygame.draw.circle(self.screen, (241, 194, 125), (int(px), int(py - 84 * s)), max(3, int(11 * s)))
        if role == "bat":
            bx = px + 14 * s
            by = py - 42 * s
            sw = 26 * s if self.swing_timer > 0 else 8 * s
            pygame.draw.line(self.screen, (212, 163, 115), (bx, by), (bx + sw, by + 34 * s), max(2, int(6 * s)))

    def draw_hud(self):
        inn = self.cur
        pygame.draw.rect(self.screen, (8, 20, 36), (16, 12, WIDTH - 32, 68), border_radius=12)
        pygame.draw.rect(self.screen, GOLD, (16, 12, WIDTH - 32, 68), 1, border_radius=12)

        score_txt = f"{inn.bat_team['id']}  {inn.runs}/{inn.wickets}  ({fmt_overs(inn.balls)}/{'∞' if self.mode == 'practice' else self.overs})"
        self.screen.blit(self.f_title.render(score_txt, True, GOLD_BRIGHT), (34, 20))

        s1 = inn.bat_stats[inn.striker]
        self.screen.blit(self.f_sm.render(f"Bat: {s1['name']}* {s1['runs']}({s1['balls']})", True, WHITE), (470, 22))
        bw = inn.bowl_stats[inn.bowler_idx()]
        self.screen.blit(self.f_sm.render(f"Bowl: {bw['name']} {bw['wickets']}-{bw['runs']} ({fmt_overs(bw['balls'])})", True, MUTED), (470, 46))

        if self.target is not None:
            need = max(0, self.target - inn.runs)
            self.screen.blit(self.f_xs.render(f"TARGET {self.target} • NEED {need}", True, CYAN), (830, 24))
        self.screen.blit(self.f_xs.render("OVER: " + "  ".join(inn.this_over[-6:]), True, GOLD_BRIGHT), (830, 48))

        # Commentary bar
        pygame.draw.rect(self.screen, (6, 15, 28), (16, HEIGHT - 50, WIDTH - 32, 36), border_radius=8)
        pygame.draw.rect(self.screen, GOLD, (16, HEIGHT - 50, 5, 36))
        self.screen.blit(self.f_sm.render(self.commentary, True, WHITE), (32, HEIGHT - 42))

        # Controls hint
        loft_txt = "ON" if self.loft else "OFF"
        hint = f"[SPACE] {'Play Shot' if self.user_is_batting() else 'Bowl'}   [W] Loft: {loft_txt}   [A/S/D] Aim: {self.shot_dir.upper()}   [1-5] Delivery   [ESC] Home"
        self.screen.blit(self.f_xs.render(hint, True, MUTED), (24, HEIGHT - 72))

    def draw_home(self, t: float):
        self.draw_stadium(t)
        overlay = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
        overlay.fill((5, 13, 24, 175))
        self.screen.blit(overlay, (0, 0))

        title = self.f_hero.render("CRICKET LEGENDS X", True, GOLD_BRIGHT)
        self.screen.blit(title, title.get_rect(center=(WIDTH // 2, 165)))
        sub = self.f_med.render("3D Python Desktop Edition  •  6 World Teams  •  Full Match Rules", True, WHITE)
        self.screen.blit(sub, sub.get_rect(center=(WIDTH // 2, 220)))

        lines = [
            f"Your Team:  {TEAMS[self.user_idx]['name']}   [Q / E to change]",
            f"Opponent:   {TEAMS[self.cpu_idx]['name']}   [A / D to change]",
            f"Overs:      {self.overs} Overs   [W / S to change]",
            "",
            "[1]  Quick Match",
            "[2]  Champions Tournament",
            "[3]  Practice Nets (Unlimited)",
            "[ESC]  Quit",
        ]
        y = 290
        for i, line in enumerate(lines):
            col = GOLD_BRIGHT if i >= 4 and i <= 6 else (CYAN if i < 3 else MUTED)
            surf = self.f_med.render(line, True, col)
            self.screen.blit(surf, surf.get_rect(center=(WIDTH // 2, y)))
            y += 42

    def draw_break(self):
        self.screen.fill(BG_DARK)
        i1 = self.innings[0]
        t1 = self.f_hero.render("INNINGS BREAK", True, GOLD_BRIGHT)
        self.screen.blit(t1, t1.get_rect(center=(WIDTH // 2, 240)))
        t2 = self.f_title.render(f"{i1.bat_team['name']} scored {i1.runs}/{i1.wickets} ({fmt_overs(i1.balls)} ov)", True, WHITE)
        self.screen.blit(t2, t2.get_rect(center=(WIDTH // 2, 320)))
        t3 = self.f_med.render(f"{i1.bowl_team['name']} need {self.target} runs to win!", True, EMERALD)
        self.screen.blit(t3, t3.get_rect(center=(WIDTH // 2, 380)))
        t4 = self.f_med.render("Press SPACE to start 2nd Innings", True, GOLD)
        self.screen.blit(t4, t4.get_rect(center=(WIDTH // 2, 460)))

    def draw_result(self):
        self.screen.fill(BG_DARK)
        i1, i2 = self.innings
        if i2.runs > i1.runs:
            head = f"{i2.bat_team['name']} WIN by {10 - i2.wickets} wickets!"
        elif i1.runs > i2.runs:
            head = f"{i1.bat_team['name']} WIN by {i1.runs - i2.runs} runs!"
        else:
            head = "MATCH TIED!"
        t1 = self.f_hero.render(head, True, GOLD_BRIGHT)
        self.screen.blit(t1, t1.get_rect(center=(WIDTH // 2, 170)))
        sub = self.f_title.render(f"{i1.bat_team['id']} {i1.runs}/{i1.wickets}  vs  {i2.bat_team['id']} {i2.runs}/{i2.wickets}", True, WHITE)
        self.screen.blit(sub, sub.get_rect(center=(WIDTH // 2, 245)))

        y = 330
        for inn in (i1, i2):
            top_bat = max(inn.bat_stats, key=lambda b: b["runs"])
            top_bw = max(inn.bowl_stats, key=lambda b: b["wickets"])
            line = f"{inn.bat_team['name']}: Top Scorer {top_bat['name']} ({top_bat['runs']} off {top_bat['balls']})  |  Best Bowler {top_bw['name']} ({top_bw['wickets']}-{top_bw['runs']})"
            s = self.f_sm.render(line, True, MUTED)
            self.screen.blit(s, s.get_rect(center=(WIDTH // 2, y)))
            y += 42

        hint = self.f_med.render("Press SPACE for Rematch   •   Press ESC for Home", True, EMERALD)
        self.screen.blit(hint, hint.get_rect(center=(WIDTH // 2, 520)))

    def run(self):
        while True:
            dt = min(0.05, self.clock.tick(FPS) / 1000.0)
            t = pygame.time.get_ticks() / 1000.0

            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    pygame.quit()
                    sys.exit(0)
                if event.type == pygame.KEYDOWN:
                    if self.state == "HOME":
                        if event.key == pygame.K_ESCAPE:
                            pygame.quit()
                            sys.exit(0)
                        elif event.key == pygame.K_q:
                            self.user_idx = (self.user_idx - 1) % len(TEAMS)
                            if self.user_idx == self.cpu_idx:
                                self.cpu_idx = (self.cpu_idx + 1) % len(TEAMS)
                        elif event.key == pygame.K_e:
                            self.user_idx = (self.user_idx + 1) % len(TEAMS)
                            if self.user_idx == self.cpu_idx:
                                self.cpu_idx = (self.cpu_idx + 1) % len(TEAMS)
                        elif event.key == pygame.K_a:
                            self.cpu_idx = (self.cpu_idx - 1) % len(TEAMS)
                        elif event.key == pygame.K_d:
                            self.cpu_idx = (self.cpu_idx + 1) % len(TEAMS)
                        elif event.key == pygame.K_w:
                            self.overs = min(20, self.overs + (1 if self.overs < 5 else 5))
                        elif event.key == pygame.K_s:
                            self.overs = max(2, self.overs - (1 if self.overs <= 5 else 5))
                        elif event.key == pygame.K_1:
                            self.start_match("quick")
                        elif event.key == pygame.K_2:
                            self.start_match("tournament")
                        elif event.key == pygame.K_3:
                            self.start_match("practice")
                    elif self.state == "PLAYING":
                        if event.key == pygame.K_ESCAPE:
                            self.state = "HOME"
                        elif event.key == pygame.K_SPACE:
                            if self.user_is_batting():
                                self.play_shot()
                            elif self.phase == "idle":
                                self.start_delivery()
                        elif event.key == pygame.K_w:
                            self.loft = not self.loft
                        elif event.key == pygame.K_a:
                            self.shot_dir = "off"
                        elif event.key == pygame.K_s:
                            self.shot_dir = "straight"
                        elif event.key == pygame.K_d:
                            self.shot_dir = "leg"
                        elif event.key in (pygame.K_1, pygame.K_2, pygame.K_3, pygame.K_4, pygame.K_5):
                            self.sel_del = event.key - pygame.K_1
                    elif self.state == "BREAK":
                        if event.key == pygame.K_SPACE:
                            i1 = self.innings[0]
                            self.innings[1] = Innings(i1.bowl_team, i1.bat_team)
                            self.inn_num = 2
                            self.phase = "idle"
                            self.bowl_timer = 0.8
                            self.state = "PLAYING"
                    elif self.state == "RESULT":
                        if event.key == pygame.K_SPACE:
                            self.start_match(self.mode)
                        elif event.key == pygame.K_ESCAPE:
                            self.state = "HOME"

            # Updates
            self.crowd_hype = max(0.15, self.crowd_hype - dt * 0.35)
            self.swing_timer = max(0.0, self.swing_timer - dt)
            self.bails_timer = max(0.0, self.bails_timer - dt)
            self.banner_timer = max(0.0, self.banner_timer - dt)

            if self.state == "PLAYING":
                if self.phase == "idle":
                    if self.user_is_batting():
                        self.bowl_timer -= dt
                        if self.bowl_timer <= 0:
                            self.start_delivery()
                elif self.phase == "runup":
                    self.bowler_z -= dt * 0.52
                    if self.bowler_z <= 0.96:
                        self.phase = "delivery"
                elif self.phase == "delivery" and self.ball:
                    b = self.ball
                    b["z"] -= dt * 0.65 * b["speed"]
                    b["x"] += b["swing"] * dt * 0.24
                    if not b["bounced"]:
                        b["vy"] -= dt * 2.2
                        b["y"] += b["vy"] * dt
                        if b["y"] <= 0.02:
                            b["y"] = 0.02
                            b["bounced"] = True
                            b["vy"] = b["del"]["bounce"] * 0.85
                    else:
                        b["vy"] -= dt * 1.45
                        b["y"] = max(0.02, b["y"] + b["vy"] * dt)
                    self.trail.append(project(b["x"], b["y"], b["z"])[:2])
                    if len(self.trail) > 12:
                        self.trail.pop(0)

                    if not self.user_is_batting() and b["z"] <= 0.08 and not b["hit"]:
                        b["hit"] = True
                        self.sim_cpu_shot()
                    elif self.user_is_batting() and b["z"] < -0.08 and not b["hit"]:
                        b["hit"] = True
                        if b["wide"]:
                            self.resolve_ball(0, None, "WD", "Wide ball left alone!")
                        elif not self.cur.free_hit and abs(b["x"]) < 0.14 and b["y"] < 0.34:
                            self.bails_timer = 1.3
                            self.resolve_ball(0, "Bowled", None, "BOWLED! Through the gates!")
                        else:
                            self.resolve_ball(0, None, None, "Dot ball! Left alone.")
                elif self.phase == "pause":
                    self.bowl_timer -= dt
                    if self.bowl_timer <= 0:
                        self.check_innings_end()

                # Draw playing scene
                self.draw_stadium(t)
                inn = self.cur
                fc, fa = inn.bowl_team["color"], inn.bowl_team["accent"]
                bc, ba = inn.bat_team["color"], inn.bat_team["accent"]
                self.draw_stumps(0.95, False)
                for fx, fz in [(-0.85, 0.72), (0.85, 0.72), (-0.55, 0.42), (0.55, 0.42)]:
                    self.draw_player(fx, fz, fc, fa, "field")
                self.draw_player(0.14, self.bowler_z, fc, fa, "bowl")
                self.draw_player(-0.22, 0.92, bc, ba, "bat")
                self.draw_player(-0.18, 0.06, bc, ba, "bat")
                self.draw_stumps(0.0, self.bails_timer > 0)
                self.draw_player(0.04, -0.18, fc, fa, "wk")

                if self.phase == "delivery" and self.ball:
                    if len(self.trail) > 1:
                        pygame.draw.lines(self.screen, WHITE, False, self.trail, 2)
                    bx, by, bs = project(self.ball["x"], self.ball["y"], self.ball["z"])
                    sx, sy, ss = project(self.ball["x"], 0, self.ball["z"])
                    pygame.draw.ellipse(self.screen, (8, 45, 22), (sx - 6 * ss, sy - 3 * ss, 12 * ss, 6 * ss))
                    pygame.draw.circle(self.screen, (225, 29, 72), (int(bx), int(by)), max(4, int(9 * bs)))

                # Timing bar
                if self.phase in ("runup", "delivery"):
                    pygame.draw.rect(self.screen, (5, 13, 24), (WIDTH // 2 - 140, HEIGHT - 104, 280, 18), border_radius=8)
                    pygame.draw.rect(self.screen, EMERALD, (WIDTH // 2 - 28, HEIGHT - 102, 56, 14))
                    pos = max(0.0, min(1.0, 1.0 - (self.ball["z"] if self.ball else 1.0)))
                    mx = WIDTH // 2 - 140 + int(pos * 280)
                    pygame.draw.rect(self.screen, WHITE, (mx - 3, HEIGHT - 108, 6, 26))

                # Particles
                alive = []
                for p in self.particles:
                    p[4] -= dt
                    if p[4] > 0:
                        p[3] += 420 * dt
                        p[0] += p[2] * dt
                        p[1] += p[3] * dt
                        pygame.draw.circle(self.screen, p[5], (int(p[0]), int(p[1])), 4)
                        alive.append(p)
                self.particles = alive

                self.draw_hud()
                if self.banner_timer > 0:
                    bt = self.f_hero.render(self.banner_text, True, self.banner_color)
                    self.screen.blit(bt, bt.get_rect(center=(WIDTH // 2, 165)))

            elif self.state == "HOME":
                self.draw_home(t)
            elif self.state == "BREAK":
                self.draw_break()
            elif self.state == "RESULT":
                self.draw_result()

            pygame.display.flip()


if __name__ == "__main__":
    CricketLegendsX().run()
