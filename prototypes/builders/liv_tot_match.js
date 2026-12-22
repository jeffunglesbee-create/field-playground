const MATCH = {
    home: { short: 'LIV', name: 'Liverpool', names: ['Alisson','Kerkez','Araújo','Jacquet','Szoboszlai','Mac Allister','Nyoni','Gakpo','Wirtz','Barcola','Isak'] },
    away: { short: 'TOT', name: 'Tottenham', names: ['Kinský','Robertson','van de Ven','van Hecke','Porro','Tonali','Fernandes','Tel','Maddison','Kudus','Solanke'] },
    stats: [
      ['Venue', 'Anfield (GW16)'],
      ['Full Time', '2–1 (HT 1–0)'],
      ['Possession', 'LIV 48% · TOT 52%'],
      ['Shots (SoT)', '21 (7) · 18 (7)'],
      ['Bookings', '7 yellow cards'],
      ['Context', 'Disputed pen. call late']
    ],
    maxMin: 96,
    events: [
      { id: 'lt1', min: 1, label: "1'", score: '0–0', kind: 'chance', side: 'away', title: 'Solanke skims wide', note: "1' — Solanke beats Alisson through the legs, but the shot skims off the outside of the post.",
        from: [-36, 4], to: [-50, -5.2], h: 0.7, chain: [[-22, 6], [-36, 4]], actor: 'Solanke', defName: 'Alisson', focusZ: 0 },
      { id: 'lt2', min: 30, label: "30'", score: '0–0', kind: 'chance', side: 'away', title: 'Tel rising effort saved', note: "30' — Following Robertson's corner, Tel aims a rising shot toward top-right; Alisson holds.",
        from: [-32, -8], to: [-48.6, 2.2], h: 2.2, chain: [[-49, -32], [-32, -8]], actor: 'Tel', defName: 'Alisson', focusZ: -6, setPiece: true },
      { id: 'lt3', min: 37, label: "37'", score: '1–0', kind: 'goal', side: 'home', title: 'Gakpo 1–0 (Wirtz)', note: "37' — GOAL (1–0): Mac Allister & Wirtz press Fernandes near halfway; Wirtz feeds Gakpo, who slaloms past van de Ven & slots through Kinský.",
        from: [37, -6], to: [50, 0.2], h: 0.9, chain: [[6, 5], [14, -4], [24, -14], [37, -6]], actor: 'Gakpo', partner: 'Wirtz', defName: 'van de Ven', focusZ: -6 },
      { id: 'lt4', min: 50, label: "50'", score: '1–0', kind: 'chance', side: 'away', title: 'Kudus shot parried', note: "50' — Kudus cuts in down the right and whips toward the bottom corner; Alisson parries wide.",
        from: [-33, -15], to: [-48.8, -3.5], h: 1.0, chain: [[-22, -18], [-33, -15]], actor: 'Kudus', defName: 'Alisson', focusZ: -12 },
      { id: 'lt5', min: 53, label: "53'", score: '1–0', kind: 'chance', side: 'away', title: 'Tel forces full-length save', note: "53' — Tel curls toward the top-left corner; Alisson tips around the post for a corner.",
        from: [-30, 10], to: [-48.8, 3.8], h: 2.6, chain: [[-18, 12], [-30, 10]], actor: 'Tel', defName: 'Alisson', focusZ: 8 },
      { id: 'lt6', min: 55, label: "55'", score: '1–1', kind: 'goal', side: 'away', title: 'Maddison 1–1 (Kudus)', note: "55' — GOAL (1–1): After Liverpool clear the 54' corner (unreported regain '?'), Maddison drives inside-right, plays 1–2 with Kudus, beats Jacquet & dinks Alisson (VAR confirmed 56').",
        from: [-44.8, -6.4], to: [-50, 1.4], h: 2.55,
        chain: [[-2, -3], [-6.5, -5.5], [-28, -11.5], [-39.5, -15.5], [-40.5, -8.0], [-44.8, -6.4]],
        leadIn: { corner: [-49, 32, -42, 2], clear: [-42, 2, -2, -3], gap: [-2, -3] },
        actor: 'Maddison', partner: 'Kudus', defName: 'Jacquet', focusZ: -8 },
      { id: 'lt7', min: 58, label: "58'", score: '1–1', kind: 'chance', side: 'home', title: 'Isak snap shot denied', note: "58' — Wirtz heads through for Isak; Kinský makes a sharp reaction save inside the box.",
        from: [38, 3], to: [48.5, -1.0], h: 1.0, chain: [[31, -2], [38, 3]], actor: 'Isak', partner: 'Wirtz', defName: 'Kinský', focusZ: 2 },
      { id: 'lt8', min: 83, label: "83'", score: '2–1', kind: 'goal', side: 'home', title: 'Gakpo 2–1 (Barcola)', note: "83' — GOAL (2–1): Barcola combines with Frimpong on the right and whips a pinpoint cross to the back post for Gakpo to head past Kinský.",
        from: [44, -3.5], to: [50, -2.5], h: 1.6, chain: [[22, 16], [41, 20], [44, -3.5]], actor: 'Gakpo', partner: 'Barcola', defName: 'Kinský', focusZ: 2 },
      { id: 'lt9', min: 86, label: "86'", score: '2–1', kind: 'chance', side: 'away', title: 'Gakpo clears off line', note: "86' — From Porro's corner, Marmoush fires through a crowd; Gakpo blocks it on the goal line.",
        from: [-36, 2], to: [-49.2, 0.5], h: 0.9, chain: [[-49, 32], [-36, 2]], actor: 'Marmoush', defName: 'Gakpo', focusZ: 0, setPiece: true },
      { id: 'lt10', min: 87, label: "87'", score: '2–1', kind: 'chance', side: 'away', title: 'Solanke skies over', note: "87' — Tonali races down the right and pulls back for Solanke on the penalty spot; fired over the bar.",
        from: [-39, 0], to: [-50, 1.0], h: 5.5, chain: [[-26, -18], [-44, -14], [-39, 0]], actor: 'Solanke', defName: 'Alisson', focusZ: -4 }
    ]
  };