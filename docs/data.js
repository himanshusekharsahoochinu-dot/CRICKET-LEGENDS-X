// CRICKET LEGENDS X — International Teams & Squad Data
// Player roles: BAT (Batsman), WK (Wicketkeeper), AR (All-Rounder), BOWL (Bowler)

const TEAMS = [
  {
    id: 'IND',
    name: 'India',
    short: 'IND',
    region: 'Asia',
    primaryColor: '#1d4ed8',
    secondaryColor: '#f97316',
    accent: '#60a5fa',
    players: [
      { name: 'Aarav Sharma', role: 'BAT', style: 'RHB • Opener', bat: 94, bowl: 28 },
      { name: 'Vihaan Kohli', role: 'BAT', style: 'RHB • Anchor', bat: 96, bowl: 22 },
      { name: 'Kabir Gill', role: 'BAT', style: 'RHB • Strokeplay', bat: 90, bowl: 30 },
      { name: 'Rohan Iyer', role: 'BAT', style: 'RHB • Spin Hitter', bat: 88, bowl: 25 },
      { name: 'Dev Pant', role: 'WK', style: 'LHB • Finisher', bat: 89, bowl: 15 },
      { name: 'Arjun Pandya', role: 'AR', style: 'RHB • Fast-Med', bat: 85, bowl: 84 },
      { name: 'Nikhil Jadeja', role: 'AR', style: 'LHB • LA Orthodox', bat: 82, bowl: 88 },
      { name: 'Siddharth Axar', role: 'AR', style: 'LHB • LA Spin', bat: 76, bowl: 86 },
      { name: 'Karan Bumrah', role: 'BOWL', style: 'RF • Yorker Specialist', bat: 34, bowl: 97 },
      { name: 'Pranav Shami', role: 'BOWL', style: 'RF • Seam', bat: 30, bowl: 91 },
      { name: 'Aditya Kuldeep', role: 'BOWL', style: 'LA Wrist Spin', bat: 28, bowl: 90 }
    ]
  },
  {
    id: 'AUS',
    name: 'Australia',
    short: 'AUS',
    region: 'Oceania',
    primaryColor: '#eab308',
    secondaryColor: '#15803d',
    accent: '#fde047',
    players: [
      { name: 'Liam Head', role: 'BAT', style: 'LHB • Aggressive', bat: 93, bowl: 36 },
      { name: 'Noah Marsh', role: 'AR', style: 'RHB • Power Hitter', bat: 89, bowl: 72 },
      { name: 'Ethan Smith', role: 'BAT', style: 'RHB • Technician', bat: 95, bowl: 26 },
      { name: 'Lucas Labuschagne', role: 'BAT', style: 'RHB • Anchor', bat: 88, bowl: 45 },
      { name: 'Jack Inglis', role: 'WK', style: 'RHB • Keeper-Bat', bat: 86, bowl: 14 },
      { name: 'Mason Maxwell', role: 'AR', style: 'RHB • Off-Spin', bat: 90, bowl: 78 },
      { name: 'Oliver Green', role: 'AR', style: 'RHB • Fast-Med', bat: 83, bowl: 81 },
      { name: 'Cooper Cummins', role: 'BOWL', style: 'RF • Captain', bat: 52, bowl: 93 },
      { name: 'Lachlan Starc', role: 'BOWL', style: 'LF • Swing', bat: 48, bowl: 94 },
      { name: 'Henry Hazlewood', role: 'BOWL', style: 'RF • Line & Length', bat: 26, bowl: 92 },
      { name: 'Sam Zampa', role: 'BOWL', style: 'Leg Spin', bat: 25, bowl: 89 }
    ]
  },
  {
    id: 'ENG',
    name: 'England',
    short: 'ENG',
    region: 'Europe',
    primaryColor: '#1e3a8a',
    secondaryColor: '#dc2626',
    accent: '#f87171',
    players: [
      { name: 'Oliver Buttler', role: 'WK', style: 'RHB • Explosive', bat: 93, bowl: 16 },
      { name: 'Harry Salt', role: 'BAT', style: 'RHB • Opener', bat: 88, bowl: 18 },
      { name: 'George Root', role: 'BAT', style: 'RHB • Classic', bat: 95, bowl: 54 },
      { name: 'Charlie Brook', role: 'BAT', style: 'RHB • 360°', bat: 90, bowl: 24 },
      { name: 'Ben Stokeson', role: 'AR', style: 'LHB • Clutch Fast-Med', bat: 88, bowl: 84 },
      { name: 'Theo Livingstone', role: 'AR', style: 'RHB • Big Hitter', bat: 86, bowl: 76 },
      { name: 'Alfie Curran', role: 'AR', style: 'LHB • Left-Arm Med', bat: 78, bowl: 85 },
      { name: 'Oscar Rashid', role: 'BOWL', style: 'Leg Spin', bat: 38, bowl: 90 },
      { name: 'Arthur Archer', role: 'BOWL', style: 'RF • Express', bat: 36, bowl: 93 },
      { name: 'Freddie Wood', role: 'BOWL', style: 'RF • 150kph', bat: 28, bowl: 91 },
      { name: 'Reece Topley', role: 'BOWL', style: 'LF • Bounce', bat: 24, bowl: 86 }
    ]
  },
  {
    id: 'PAK',
    name: 'Pakistan',
    short: 'PAK',
    region: 'Asia',
    primaryColor: '#065f46',
    secondaryColor: '#a3e635',
    accent: '#34d399',
    players: [
      { name: 'Zain Babar', role: 'BAT', style: 'RHB • Classic', bat: 94, bowl: 20 },
      { name: 'Bilal Rizwan', role: 'WK', style: 'RHB • Anchor-WK', bat: 90, bowl: 12 },
      { name: 'Hamza Fakhar', role: 'BAT', style: 'LHB • Power', bat: 88, bowl: 20 },
      { name: 'Usman Saud', role: 'BAT', style: 'LHB • Touch', bat: 85, bowl: 25 },
      { name: 'Saad Iftikhar', role: 'AR', style: 'RHB • Off-Spin', bat: 82, bowl: 70 },
      { name: 'Tariq Shadab', role: 'AR', style: 'RHB • Leg Spin', bat: 79, bowl: 87 },
      { name: 'Imran Nawaz', role: 'AR', style: 'LHB • LA Orthodox', bat: 75, bowl: 82 },
      { name: 'Faisal Afridi', role: 'BOWL', style: 'LF • New Ball Swing', bat: 42, bowl: 95 },
      { name: 'Hassan Naseem', role: 'BOWL', style: 'RF • Seam', bat: 32, bowl: 92 },
      { name: 'Salman Rauf', role: 'BOWL', style: 'RF • Death Pace', bat: 24, bowl: 90 },
      { name: 'Omar Abrar', role: 'BOWL', style: 'Mystery Spin', bat: 22, bowl: 87 }
    ]
  },
  {
    id: 'SA',
    name: 'South Africa',
    short: 'SA',
    region: 'Africa',
    primaryColor: '#166534',
    secondaryColor: '#facc15',
    accent: '#4ade80',
    players: [
      { name: 'Lukas De Kock', role: 'WK', style: 'LHB • Opener', bat: 91, bowl: 14 },
      { name: 'Dylan Markram', role: 'BAT', style: 'RHB • Elegant', bat: 90, bowl: 56 },
      { name: 'Ruan Van Dussen', role: 'BAT', style: 'RHB • Anchor', bat: 87, bowl: 20 },
      { name: 'Kobus Klaasen', role: 'BAT', style: 'RHB • Spin Crusher', bat: 93, bowl: 18 },
      { name: 'Tiaan Miller', role: 'BAT', style: 'LHB • Finisher', bat: 89, bowl: 16 },
      { name: 'Janco Jansen', role: 'AR', style: 'LHB • Tall Left-Arm', bat: 78, bowl: 88 },
      { name: 'Bret Maharaj', role: 'BOWL', style: 'LA Orthodox', bat: 45, bowl: 89 },
      { name: 'Willem Rabada', role: 'BOWL', style: 'RF • Express Pace', bat: 38, bowl: 95 },
      { name: 'Andile Nortje', role: 'BOWL', style: 'RF • Thunderbolt', bat: 26, bowl: 92 },
      { name: 'Pieter Ngidi', role: 'BOWL', style: 'RF • Seam', bat: 25, bowl: 88 },
      { name: 'Rohan Shamsi', role: 'BOWL', style: 'LA Wrist Spin', bat: 22, bowl: 88 }
    ]
  },
  {
    id: 'NZ',
    name: 'New Zealand',
    short: 'NZ',
    region: 'Oceania',
    primaryColor: '#1e293b',
    secondaryColor: '#cbd5e1',
    accent: '#e2e8f0',
    players: [
      { name: 'Finn Conway', role: 'WK', style: 'LHB • Opener', bat: 90, bowl: 14 },
      { name: 'Kade Williamson', role: 'BAT', style: 'RHB • Master', bat: 94, bowl: 32 },
      { name: 'Cole Mitchell', role: 'BAT', style: 'RHB • All-Format', bat: 89, bowl: 48 },
      { name: 'Blake Phillips', role: 'AR', style: 'RHB • Dynamic', bat: 87, bowl: 72 },
      { name: 'Milo Ravindra', role: 'AR', style: 'LHB • LA Spin', bat: 88, bowl: 79 },
      { name: 'Jude Santner', role: 'AR', style: 'LHB • Clever Spin', bat: 76, bowl: 89 },
      { name: 'Evan Neesham', role: 'AR', style: 'LHB • Fast-Med', bat: 81, bowl: 79 },
      { name: 'Toby Southee', role: 'BOWL', style: 'RF • Swing', bat: 42, bowl: 89 },
      { name: 'Max Boult', role: 'BOWL', style: 'LF • Inswinger', bat: 35, bowl: 93 },
      { name: 'Caleb Ferguson', role: 'BOWL', style: 'RF • Rapid', bat: 24, bowl: 90 },
      { name: 'Eli Henry', role: 'BOWL', style: 'RF • Seam', bat: 28, bowl: 89 }
    ]
  }
];

const DELIVERIES = [
  { id: 'yorker', label: 'Yorker', speed: 146, length: 0.92, bounce: 0.08, swing: 0.08 },
  { id: 'good', label: 'Good Length', speed: 138, length: 0.72, bounce: 0.32, swing: 0.14 },
  { id: 'bouncer', label: 'Bouncer', speed: 144, length: 0.45, bounce: 0.72, swing: 0.04 },
  { id: 'swing', label: 'Outswinger', speed: 135, length: 0.76, bounce: 0.28, swing: 0.34 },
  { id: 'spin', label: 'Leg Spin', speed: 88, length: 0.78, bounce: 0.38, swing: -0.28 }
];

function getTeamRating(team) {
  const batAvg = Math.round(team.players.reduce((s, p) => s + p.bat, 0) / team.players.length);
  const bowlAvg = Math.round(team.players.filter(p => p.role === 'BOWL' || p.role === 'AR').reduce((s, p) => s + p.bowl, 0) / team.players.filter(p => p.role === 'BOWL' || p.role === 'AR').length);
  return { bat: batAvg, bowl: bowlAvg, ovr: Math.round((batAvg + bowlAvg) / 2) };
}
