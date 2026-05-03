import { useState, useEffect, useCallback } from 'react'

// ─── Utilities ────────────────────────────────────────────────────────────────
const genId = () => Math.random().toString(36).substr(2, 9)
const n = (v) => parseFloat(v) || 0
const fmt = (v, d = 0) => (v === 0 || isNaN(v) ? '—' : Number(v).toLocaleString('ro-RO', { maximumFractionDigits: d }))
const fmtEur = (v) => (v === 0 || isNaN(v) || !v ? '—' : `${fmt(v)} €`)
const fmtX = (v) => (v === 0 || isNaN(v) ? '—' : `${Number(v).toLocaleString('ro-RO', { maximumFractionDigits: 1 })}x`)
const fmtPct = (v) => (v === 0 || isNaN(v) ? '—' : `${Number(v).toLocaleString('ro-RO', { maximumFractionDigits: 1 })}%`)
const fmtDays = (v) => (v === 0 || isNaN(v) ? '—' : `${Number(v).toLocaleString('ro-RO', { maximumFractionDigits: 1 })} zile`)
const today = () => new Date().toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric' })

// ─── Scenarios ────────────────────────────────────────────────────────────────
const SCENARIOS = {
  conservator: {
    label: 'Conservator',
    icon: '🛡️',
    color: 'yellow',
    noShowReduction: 0.25,       // 25% reducere no-show
    messageRecovery: 0.40,       // 40% mesaje recuperate
    patientReactivation: 0.12,   // 12% pacienti reactivati
    treatmentFollowup: 0.10,     // 10% planuri extra cu follow-up
  },
  mediu: {
    label: 'Mediu',
    icon: '⚖️',
    color: 'blue',
    noShowReduction: 0.375,      // 37.5% reducere no-show
    messageRecovery: 0.75,       // 75% mesaje recuperate
    patientReactivation: 0.175,  // 17.5% pacienti reactivati
    treatmentFollowup: 0.20,     // 20% planuri extra cu follow-up
  },
  optimist: {
    label: 'Optimist',
    icon: '🚀',
    color: 'green',
    noShowReduction: 0.45,       // 45% reducere no-show
    messageRecovery: 0.90,       // 90% mesaje recuperate
    patientReactivation: 0.21,   // 21% pacienti reactivati
    treatmentFollowup: 0.30,     // 30% planuri extra
  },
}

// ─── Default data ─────────────────────────────────────────────────────────────
const defaultClinic = (name = 'Clinică Nouă') => ({
  id: genId(),
  name,
  notes: '',
  updatedAt: new Date().toISOString(),
  f01: { A: '', B: '', C: '' },
  f02: { A: '', B: '', C: '', D: '' },
  f03: { A: '', B: '', C: '', D: '' },
  f04: { A: '', B: '', C: '', D: '' },
  f06: { I: '', R1: '', R2: '', R3: '', R4: '' },
})

// ─── Compute all derived values ───────────────────────────────────────────────
const compute = (clinic, scenario = 'mediu') => {
  const sc = SCENARIOS[scenario]
  const { f01, f02, f03, f04, f06 } = clinic

  // Formula 01 — No-Show
  const f01_pierdere = n(f01.B) * n(f01.C) * 4
  const f01_potential = n(f01.B) * sc.noShowReduction * n(f01.C) * 4
  const f01_rataNoShow = n(f01.A) ? (n(f01.B) / n(f01.A)) * 100 : 0

  // Formula 02 — Pacienți Inactivi
  const f02_adormita = n(f02.B) * n(f02.C) * n(f02.D)
  const f02_recuperabil = n(f02.B) * sc.patientReactivation * n(f02.C)

  // Formula 03 — Mesaje fără Răspuns
  const conv = n(f03.C) / 100
  const f03_leadsPierdute = n(f03.B) * 22
  const f03_pacientiPierduti = f03_leadsPierdute * conv
  const f03_venPierdut = f03_pacientiPierduti * n(f03.D)
  const f03_recuperabil = n(f03.B) * 22 * sc.messageRecovery * conv * n(f03.D)

  // Formula 04 — Planuri de Tratament
  const f04_C = n(f04.A) - n(f04.B)
  const f04_venPierdut = f04_C * n(f04.C)
  const f04_recuperabil = n(f04.A) * sc.treatmentFollowup * n(f04.C)
  const f04_rataAcceptare = n(f04.A) ? (n(f04.B) / n(f04.A)) * 100 : 0
  const f04_pacientiExtra = n(f04.A) * sc.treatmentFollowup

  // Formula 05 — Pierdere Totală Lunară
  const f05_noShow = f01_pierdere
  const f05_mesaje = f03_venPierdut
  const f05_planuri = f04_venPierdut
  const f05_adormita = f02_adormita
  const f05_total = f05_noShow + f05_mesaje + f05_planuri

  // Formula 06 — ROI Sistem
  const f06_totalRecuperat = n(f06.R1) + n(f06.R2) + n(f06.R3) + n(f06.R4)
  const f06_ROI = n(f06.I) ? f06_totalRecuperat / n(f06.I) : 0
  const f06_breakEven = f06_totalRecuperat ? n(f06.I) / (f06_totalRecuperat / 30) : 0

  // Formula 07 — Valoare pe 12 Luni
  const f07_investAn = n(f06.I) * 12
  const f07_recuperatAn = f06_totalRecuperat * 12
  const f07_profitNet = f07_recuperatAn - f07_investAn
  const f07_pierdereTotalaAn = f05_total * 12

  return {
    f01: { pierdere: f01_pierdere, potential: f01_potential, rataNoShow: f01_rataNoShow },
    f02: { adormita: f02_adormita, recuperabil: f02_recuperabil },
    f03: { venPierdut: f03_venPierdut, recuperabil: f03_recuperabil, leadsPierdute: f03_leadsPierdute, pacientiPierduti: f03_pacientiPierduti },
    f04: { C: f04_C, venPierdut: f04_venPierdut, recuperabil: f04_recuperabil, rataAcceptare: f04_rataAcceptare, pacientiExtra: f04_pacientiExtra },
    f05: { noShow: f05_noShow, mesaje: f05_mesaje, planuri: f05_planuri, adormita: f05_adormita, total: f05_total },
    f06: { totalRecuperat: f06_totalRecuperat, ROI: f06_ROI, breakEven: f06_breakEven },
    f07: { investAn: f07_investAn, recuperatAn: f07_recuperatAn, profitNet: f07_profitNet, pierdereTotalaAn: f07_pierdereTotalaAn },
  }
}

const countFilled = (clinic) => {
  const c = compute(clinic)
  return [c.f01.pierdere > 0, c.f02.adormita > 0, c.f03.venPierdut > 0, c.f04.venPierdut > 0,
    c.f05.total > 0, c.f06.ROI > 0, c.f07.profitNet !== 0].filter(Boolean).length
}

// ─── PDF Generator ────────────────────────────────────────────────────────────
const generatePDF = async (clinic, scenario) => {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF('p', 'mm', 'a4')
  const c = compute(clinic, scenario)
  const sc = SCENARIOS[scenario]
  const date = today()

  const W = 210, L = 14, R = 196, CW = 182
  let y = 0

  // ── Culori clare pe fond alb ──────────────────────────────────────────
  const NAVY    = [15, 30, 60]
  const WHITE   = [255, 255, 255]
  const NEAR_BK = [20, 25, 35]       // text principal — aproape negru
  const GRAY    = [90, 100, 115]     // etichete
  const LGRAY   = [200, 210, 220]    // linii separatoare
  const HBG     = [240, 244, 252]    // fundal header formulă
  const ALT     = [248, 250, 253]    // rând alternativ
  const RED     = [185, 28, 28]      // pierderi — roșu închis, lizibil pe alb
  const RED_BG  = [255, 242, 242]
  const GREEN   = [21, 128, 61]      // câștiguri — verde închis
  const GREEN_BG= [240, 253, 244]
  const BLUE    = [29, 78, 216]      // ROI
  const BLUE_BG = [239, 246, 255]
  const PURPLE  = [109, 40, 217]
  const PUR_BG  = [245, 243, 255]

  const setFont = (style, size, col = NEAR_BK) => {
    doc.setFont('helvetica', style)
    doc.setFontSize(size)
    doc.setTextColor(...col)
  }
  const filled = (x, ry, w, h, col) => { doc.setFillColor(...col); doc.rect(x, ry, w, h, 'F') }
  const stroked = (x, ry, w, h, col, lw = 0.3) => { doc.setDrawColor(...col); doc.setLineWidth(lw); doc.rect(x, ry, w, h) }
  const hline = (x1, y1, x2, col = LGRAY, lw = 0.2) => { doc.setDrawColor(...col); doc.setLineWidth(lw); doc.line(x1, y1, x2, y1) }
  const txt = (t, x, ty, style = 'normal', size = 9, col = NEAR_BK, align = 'left') => {
    setFont(style, size, col); doc.text(String(t), x, ty, { align })
  }

  // ── Ce secțiuni au date completate ───────────────────────────────────
  const hasF01 = c.f01.pierdere > 0
  const hasF02 = c.f02.adormita > 0
  const hasF03 = c.f03.venPierdut > 0
  const hasF04 = c.f04.venPierdut > 0
  const hasF05 = c.f05.total > 0 || c.f05.adormita > 0
  const hasF06 = n(clinic.f06.I) > 0 || c.f06.totalRecuperat > 0
  const hasF07 = c.f07.recuperatAn > 0 || c.f07.profitNet !== 0

  // Fundal alb
  filled(0, 0, W, 297, WHITE)

  const checkPage = (need) => {
    if (y + need > 275) {
      doc.addPage()
      filled(0, 0, W, 297, WHITE)
      filled(0, 0, W, 9, HBG)
      hline(0, 9, W, LGRAY, 0.3)
      txt(`${clinic.name}  ·  Calculator ROI  ·  ${date}  ·  Scenariu: ${sc.label}`, W / 2, 6.5, 'normal', 7, GRAY, 'center')
      y = 15
    }
  }

  // ── HEADER ────────────────────────────────────────────────────────────
  filled(0, 0, W, 28, NAVY)
  filled(0, 0, 5, 28, [59, 130, 246])
  txt('CALCULATOR ROI', L + 8, 11, 'bold', 16, WHITE)
  txt('Sistemul Clinica Plina', L + 8, 19, 'normal', 8.5, [180, 195, 220])
  txt(clinic.name, R, 10, 'bold', 13, WHITE, 'right')
  txt(`${date}  ·  Scenariu: ${sc.label}`, R, 19, 'normal', 8.5, [180, 195, 220], 'right')
  y = 34

  // ── SUMAR EXECUTIV ────────────────────────────────────────────────────
  txt('SUMAR EXECUTIV', L, y + 4, 'bold', 7.5, GRAY)
  y += 8
  const bW = (CW - 6) / 3
  const sumBoxes = [
    { label: 'PIERDERE LUNARA ESTIMATA', val: fmtEur(c.f05.total), sub: '/luna', col: RED, bg: RED_BG, brd: [220, 100, 100] },
    { label: 'ROI SISTEM', val: fmtX(c.f06.ROI), sub: 'lunar', col: BLUE, bg: BLUE_BG, brd: [100, 140, 230] },
    { label: 'PROFIT NET / AN', val: fmtEur(c.f07.profitNet), sub: 'la 12 luni', col: GREEN, bg: GREEN_BG, brd: [100, 190, 130] },
  ]
  sumBoxes.forEach((b, i) => {
    const bx = L + i * (bW + 3)
    filled(bx, y, bW, 24, b.bg)
    doc.setDrawColor(...b.brd); doc.setLineWidth(0.5); doc.rect(bx, y, bW, 24)
    txt(b.label, bx + bW / 2, y + 5.5, 'bold', 6, GRAY, 'center')
    txt(b.val, bx + bW / 2, y + 15, 'bold', 16, b.col, 'center')
    txt(b.sub, bx + bW / 2, y + 21, 'normal', 7, GRAY, 'center')
  })
  y += 30

  // ── HELPERS FORMULĂ ───────────────────────────────────────────────────
  const fHeader = (num, title, subtitle) => {
    checkPage(12)
    filled(L, y, CW, 10, HBG)
    hline(L, y + 10, R, LGRAY, 0.3)
    doc.setFillColor(...BLUE); doc.rect(L, y, 3, 10, 'F')
    txt(`0${num}`, L + 5, y + 7, 'bold', 11, BLUE)
    txt(title, L + 17, y + 7, 'bold', 10, NEAR_BK)
    txt(subtitle, R, y + 7, 'normal', 7.5, GRAY, 'right')
    y += 13
  }

  let rowAlt = false
  const fRow = (label, val, formula = '', valCol = NEAR_BK) => {
    checkPage(7)
    if (rowAlt) filled(L, y, CW, 7, ALT)
    rowAlt = !rowAlt
    txt(label, L + 3, y + 4.8, 'normal', 8.5, GRAY)
    txt(String(val), R - 52, y + 4.8, 'bold', 9, valCol, 'right')
    if (formula) txt(`(${formula})`, R, y + 4.8, 'normal', 7, [160, 170, 185], 'right')
    y += 7
  }

  const fBoxes = (left, right) => {
    checkPage(22)
    rowAlt = false
    const hW = (CW - 3) / 2
    // Left — pierdere
    filled(L, y, hW, 19, RED_BG)
    doc.setDrawColor(...[220, 100, 100]); doc.setLineWidth(0.5); doc.rect(L, y, hW, 19)
    txt(left.label, L + hW / 2, y + 5.5, 'bold', 6.5, [160, 50, 50], 'center')
    txt(left.val, L + hW / 2, y + 13, 'bold', 15, RED, 'center')
    txt(left.formula, L + hW / 2, y + 17.5, 'normal', 6.5, [160, 80, 80], 'center')
    // Right — câștig
    const rx = L + hW + 3
    filled(rx, y, hW, 19, GREEN_BG)
    doc.setDrawColor(...[100, 180, 120]); doc.setLineWidth(0.5); doc.rect(rx, y, hW, 19)
    txt(right.label, rx + hW / 2, y + 5.5, 'bold', 6.5, [30, 100, 60], 'center')
    txt(right.val, rx + hW / 2, y + 13, 'bold', 15, GREEN, 'center')
    txt(right.formula, rx + hW / 2, y + 17.5, 'normal', 6.5, [50, 120, 75], 'center')
    y += 23
  }

  const fExample = (t) => {
    checkPage(8)
    rowAlt = false
    filled(L, y, CW, 7, [252, 253, 254])
    doc.setDrawColor(...LGRAY); doc.setLineWidth(0.2); doc.rect(L, y, CW, 7)
    txt(`Exemplu: ${t}`, L + 3, y + 4.8, 'italic', 7.5, GRAY)
    y += 9
  }
  const gap = (s = 6) => { y += s; rowAlt = false }

  // ── FORMULA 01 ────────────────────────────────────────────────────────
  if (hasF01) {
  fHeader(1, 'Pacienti cu programare care nu s-au prezentat', '')
  fRow('Programari pe saptamana [A]', clinic.f01.A || '—')
  fRow('Pacienti care nu se prezinta si nu anunta [B]', clinic.f01.B || '—')
  fRow('Valoarea medie a unei consultatii [C]', clinic.f01.C ? `${clinic.f01.C} euro` : '—')
  fRow('Cati pacienti neprezentati', fmtPct(c.f01.rataNoShow), 'B / A x 100')
  fRow('Venit pierdut datorita neprezentarii', fmtEur(c.f01.pierdere), 'B x C x 4', RED)
  fBoxes(
    { label: 'PIERDETI LUNAR DIN NEPREZENTARI', val: fmtEur(c.f01.pierdere), formula: 'B x C x 4' },
    { label: `PUTETI RECUPERA (${sc.label} - ${sc.noShowReduction * 100}%)`, val: fmtEur(c.f01.potential), formula: `B x ${sc.noShowReduction} x C x 4` }
  )
  fExample('6 pacienti/sapt. nu vin x 180 euro x 4 = 4.320 euro pierduti lunar. Cu sistemul, recuperati intre 1.080 si 1.944 euro.')
  gap()
  }

  // ── FORMULA 02 ────────────────────────────────────────────────────────
  if (hasF02) {
  fHeader(2, 'Pacienti care nu mai vin de 6-12 luni', 'Valoarea ascunsa in baza de date')
  fRow('Total pacienti in evidenta [A]', clinic.f02.A || '—')
  fRow('Cati nu au mai venit de 6-12 luni [B] (de obicei 30-40% din total)', clinic.f02.B || '—')
  fRow('Valoarea medie a unei consultatii [C]', clinic.f02.C ? `${clinic.f02.C} euro` : '—')
  fRow('De cate ori vine un pacient activ pe an [D]', clinic.f02.D || '—')
  fRow('Valoarea care doarme in baza de date', fmtEur(c.f02.adormita), 'B x C x D', RED)
  fBoxes(
    { label: 'VALOAREA CARE DOARME IN BAZA DE DATE', val: `${fmtEur(c.f02.adormita)}/an`, formula: 'B x C x D' },
    { label: `RECUPERATI DIN PRIMA CAMPANIE (${sc.label} - ${sc.patientReactivation * 100}%)`, val: fmtEur(c.f02.recuperabil), formula: `B x ${sc.patientReactivation} x C` }
  )
  fExample('300 pacienti inactivi x 220 euro x 1.8 vizite = 118.800 euro/an care nu aduc nimic. O singura campanie de reactivare poate aduce 12.700 euro.')
  gap()
  }

  // ── FORMULA 03 ────────────────────────────────────────────────────────
  if (hasF03) {
  fHeader(3, 'Mesaje la care nu ati raspuns', 'Pacienti pierduti pe WhatsApp, Messenger, Instagram')
  fRow('Mesaje primite zilnic pe WhatsApp, Messenger, Instagram [A]', clinic.f03.A || '—')
  fRow('La cate nu raspundeti in aceeasi zi [B] (de obicei 30-50%)', clinic.f03.B || '—')
  fRow('Din 100 de mesaje, cati se programeaza (%) [C]', clinic.f03.C ? `${clinic.f03.C}%` : '—')
  fRow('Valoarea medie a unei consultatii [D]', clinic.f03.D ? `${clinic.f03.D} euro` : '—')
  fRow('Mesaje pierdute lunar', `${fmt(c.f03.leadsPierdute)} mesaje`, 'B x 22 zile')
  fRow('Pacienti pierduti lunar din mesaje fara raspuns', `${fmt(c.f03.pacientiPierduti)} pacienti`, '(B x 22) x C%')
  fRow('Pierdeti lunar din cauza asta', fmtEur(c.f03.venPierdut), '(B x 22) x C% x D', RED)
  fBoxes(
    { label: 'PIERDETI LUNAR DIN MESAJE IGNORATE', val: `${fmtEur(c.f03.venPierdut)}/luna`, formula: '(B x 22) x C% x D' },
    { label: `RECUPERATI CU RASPUNS RAPID (${sc.label} - ${sc.messageRecovery * 100}%)`, val: fmtEur(c.f03.recuperabil), formula: `(B x 22) x ${sc.messageRecovery} x C% x D` }
  )
  fExample('4 mesaje/zi x 22 zile = 88 cereri fara raspuns. Daca 25% s-ar fi programat la 180 euro = 3.960 euro pierduti lunar.')
  gap()
  }

  // ── FORMULA 04 ────────────────────────────────────────────────────────
  if (hasF04) {
  fHeader(4, 'Planuri mari de tratament neincepute', 'Pacienti care au primit oferta si nu au mai revenit')
  fRow('Planuri mari prezentate pe luna (implanturi, fatete, lucrari complexe) [A]', clinic.f04.A || '—')
  fRow('Cati pacienti revin sa inceapa tratamentul [B] (in Romania: ~3 din 10)', clinic.f04.B || '—')
  fRow('Valoarea medie a unui plan mare [D]', clinic.f04.C ? `${clinic.f04.C} euro` : '—')
  fRow('Cati nu revin (A - B)', `${fmt(c.f04.C)} pacienti`, 'A - B')
  fRow('Din 10 devize prezentate, cati revin sa inceapa', fmtPct(c.f04.rataAcceptare), 'B / A x 100')
  fRow('Pierdeti lunar din planuri neacceptate', fmtEur(c.f04.venPierdut), '(A - B) x D', RED)
  fRow(`Pacienti extra lunar cu un simplu follow-up (${sc.label})`, `${fmt(c.f04.pacientiExtra)} pacienti`, `A x ${sc.treatmentFollowup}`)
  fBoxes(
    { label: 'PIERDETI LUNAR DIN PLANURI NEACCEPTATE', val: `${fmtEur(c.f04.venPierdut)}/luna`, formula: '(A-B) x D' },
    { label: `RECUPERATI CU FOLLOW-UP (${sc.label} - ${sc.treatmentFollowup * 100}%)`, val: `${fmtEur(c.f04.recuperabil)}/luna`, formula: `A x ${sc.treatmentFollowup} x D` }
  )
  fExample('8 devize prezentate x 5 pacienti care nu revin x 1.800 euro = 7.200 euro pierduti lunar. Un follow-up telefonic aduce 1-2 pacienti in plus = 1.800-3.600 euro extra.')
  gap()
  }

  // ── FORMULA 05 ────────────────────────────────────────────────────────
  if (hasF05) {
  fHeader(5, 'Total pierderi pe luna', 'Suma tuturor gaurilor din venitul clinicii')
  if (hasF01) fRow('Pierdeti din no-show (pacienti care nu vin)', `${fmtEur(c.f05.noShow)}/luna`, 'B x C x 4', RED)
  if (hasF03) fRow('Pierdeti din mesaje fara raspuns', `${fmtEur(c.f05.mesaje)}/luna`, '(B x 22) x C% x D', RED)
  if (hasF04) fRow('Pierdeti din planuri mari neacceptate', `${fmtEur(c.f05.planuri)}/luna`, '(A-B) x D', RED)
  if (hasF02) fRow('Valoare adormita in baza de date (pe an)', `${fmtEur(c.f05.adormita)}/an`, 'B x C x D', GRAY)
  gap(4)
  checkPage(22)
  filled(L, y, CW, 20, RED_BG)
  doc.setDrawColor(...[210, 80, 80]); doc.setLineWidth(0.8); doc.rect(L, y, CW, 20)
  txt('TOTAL PIERDETI PE LUNA', W / 2, y + 7, 'bold', 9, [140, 30, 30], 'center')
  txt(fmtEur(c.f05.total), W / 2, y + 16.5, 'bold', 22, RED, 'center')
  y += 25
  gap(4)
  }

  // ── FORMULA 06 ────────────────────────────────────────────────────────
  if (hasF06) {
  fHeader(6, 'Cat castigati cu sistemul', 'Ce recuperati vs. cat investiti')
  fRow('Investitia lunara in sistem [I]', clinic.f06.I ? `${clinic.f06.I} euro/luna` : '—')
  fRow(`Reducere no-show — ${sc.noShowReduction * 100}% [R1]`, clinic.f06.R1 ? `${clinic.f06.R1} euro/luna` : '—', '', GREEN)
  fRow(`Pacienti reactivati — ${sc.patientReactivation * 100}% [R2]`, clinic.f06.R2 ? `${clinic.f06.R2} euro/luna` : '—', '', GREEN)
  fRow(`Mesaje convertite — ${sc.messageRecovery * 100}% [R3]`, clinic.f06.R3 ? `${clinic.f06.R3} euro/luna` : '—', '', GREEN)
  fRow(`Planuri acceptate extra — ${sc.treatmentFollowup * 100}% [R4]`, clinic.f06.R4 ? `${clinic.f06.R4} euro/luna` : '—', '', GREEN)
  gap(3)
  const r6W = (CW - 6) / 3
  const r6Data = [
    { label: 'PLATITI LUNAR', val: fmtEur(n(clinic.f06.I)), sub: 'investitie', col: NEAR_BK, bg: [246,247,249], brd: LGRAY },
    { label: 'RECUPERATI LUNAR', val: fmtEur(c.f06.totalRecuperat), sub: 'estimat', col: GREEN, bg: GREEN_BG, brd: [100,180,120] },
    { label: 'ROI', val: fmtX(c.f06.ROI), sub: 'lunar', col: BLUE, bg: BLUE_BG, brd: [100,140,220] },
  ]
  checkPage(24)
  r6Data.forEach((b, i) => {
    const bx = L + i * (r6W + 3)
    filled(bx, y, r6W, 22, b.bg)
    doc.setDrawColor(...b.brd); doc.setLineWidth(0.5); doc.rect(bx, y, r6W, 22)
    txt(b.label, bx + r6W / 2, y + 6, 'bold', 6.5, GRAY, 'center')
    txt(b.val, bx + r6W / 2, y + 15, 'bold', 15, b.col, 'center')
    txt(b.sub, bx + r6W / 2, y + 20, 'normal', 7, GRAY, 'center')
  })
  y += 26
  rowAlt = false
  fRow('In cate zile se recupereaza investitia', fmtDays(c.f06.breakEven), 'I / (Total recuperat / 30)')
  fExample('Recuperati 8.500 euro / Platiti 600 euro = ROI 14x lunar. Investitia se recupereaza in 2 zile.')
  gap()
  }

  // ── FORMULA 07 ────────────────────────────────────────────────────────
  if (hasF07) {
  fHeader(7, 'Rezultat pe 12 luni', '')
  if (hasF05) fRow('Pierdere anuala fara sistem', `- ${fmtEur(c.f07.pierdereTotalaAn)}/an`, 'Pierdere lunara x 12', RED)
  fRow('Venit recuperat cu sistemul', `+ ${fmtEur(c.f07.recuperatAn)}`, 'Total recuperat lunar x 12', GREEN)
  fRow('din care: investitie anuala in sistem', `- ${fmtEur(c.f07.investAn)}`, 'I x 12', GRAY)
  gap(2)
  checkPage(20)
  filled(L, y, CW, 18, GREEN_BG)
  doc.setDrawColor(...[100, 180, 120]); doc.setLineWidth(0.5); doc.rect(L, y, CW, 18)
  txt('CASTIG NET IN 12 LUNI', L + 8, y + 7, 'bold', 8, [30, 100, 60])
  txt(fmtEur(c.f07.profitNet), R, y + 13, 'bold', 16, GREEN, 'right')
  y += 22
  gap(5)
  }

  // ── FOOTER ────────────────────────────────────────────────────────────
  const totalPages = doc.internal.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    hline(L, 285, R, LGRAY, 0.3)
    txt('Sistemul Clinica Plina  |  Calculator ROI  |  Uz intern - Confidential', L, 290, 'normal', 7, GRAY)
    txt(`Pagina ${i} din ${totalPages}`, R, 290, 'normal', 7, GRAY, 'right')
  }

  doc.save(`ROI_${clinic.name.replace(/\s+/g, '_')}_${date.replace(/\//g, '-')}.pdf`)
}

// ─── Pie Chart ────────────────────────────────────────────────────────────────
function arcPath(cx, cy, r, innerR, sa, ea) {
  const cos = Math.cos, sin = Math.sin
  const x1 = cx + r * cos(sa), y1 = cy + r * sin(sa)
  const x2 = cx + r * cos(ea), y2 = cy + r * sin(ea)
  const x3 = cx + innerR * cos(ea), y3 = cy + innerR * sin(ea)
  const x4 = cx + innerR * cos(sa), y4 = cy + innerR * sin(sa)
  const lg = (ea - sa) > Math.PI ? 1 : 0
  return `M${x1},${y1} A${r},${r} 0 ${lg},1 ${x2},${y2} L${x3},${y3} A${innerR},${innerR} 0 ${lg},0 ${x4},${y4}Z`
}

function PieChart({ noShow, mesaje, planuri }) {
  const items = [
    { label: 'Neprezentări', value: noShow, color: '#ef4444' },
    { label: 'Mesaje fără răspuns', value: mesaje, color: '#f97316' },
    { label: 'Planuri Neacceptate', value: planuri, color: '#ec4899' },
  ].filter(d => d.value > 0)

  const total = items.reduce((s, d) => s + d.value, 0)
  if (total === 0) return null

  let angle = -Math.PI / 2
  const slices = items.map(d => {
    const start = angle
    angle += (d.value / total) * 2 * Math.PI
    return { ...d, path: arcPath(100, 100, 76, 40, start, angle), pct: Math.round((d.value / total) * 100) }
  })

  return (
    <div className="pie-wrapper">
      <svg viewBox="0 0 200 200" className="pie-svg">
        {slices.map((s, i) => (
          <path key={i} d={s.path} fill={s.color} stroke="#0f0f13" strokeWidth="1.5" />
        ))}
        <text x="100" y="96" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="sans-serif">PIERDERI TOTALE</text>
        <text x="100" y="110" textAnchor="middle" fill="#ef4444" fontSize="11" fontWeight="bold" fontFamily="sans-serif">{total > 0 ? `${Math.round(total).toLocaleString('ro-RO')} €` : ''}</text>
      </svg>
      <div className="pie-legend">
        {slices.map((s, i) => (
          <div key={i} className="pie-legend-item">
            <div className="pie-dot" style={{ background: s.color }} />
            <div>
              <div className="pie-legend-label">{s.label}</div>
              <div className="pie-legend-val">{s.value.toLocaleString('ro-RO', { maximumFractionDigits: 0 })} € <span className="pie-legend-pct">({s.pct}%)</span></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Scenario Selector ────────────────────────────────────────────────────────
function ScenarioSelector({ value, onChange }) {
  return (
    <div className="scenario-bar">
      <span className="scenario-bar-label">Scenariu:</span>
      {Object.entries(SCENARIOS).map(([key, sc]) => (
        <button
          key={key}
          className={`scenario-btn scenario-${sc.color} ${value === key ? 'active' : ''}`}
          onClick={() => onChange(key)}
        >
          <span>{sc.icon}</span>
          <span>{sc.label}</span>
        </button>
      ))}
    </div>
  )
}

// ─── Input ────────────────────────────────────────────────────────────────────
function Input({ label, value, onChange, suffix = '', hint = '' }) {
  return (
    <div className="input-row">
      <label className="input-label">
        {label}
        {hint && <span className="input-hint">{hint}</span>}
      </label>
      <div className="input-wrap">
        <input type="number" min="0" value={value} onChange={(e) => onChange(e.target.value)}
          placeholder="0" className="input-field" />
        {suffix && <span className="input-suffix">{suffix}</span>}
      </div>
    </div>
  )
}

// ─── Result Row ───────────────────────────────────────────────────────────────
function ResultRow({ label, value, formula, color = 'neutral', big = false }) {
  return (
    <div className={`result-row result-${color} ${big ? 'result-big' : ''}`}>
      <div className="result-label">{label}</div>
      <div className="result-value-block">
        <span className="result-value">{value}</span>
        {formula && <span className="result-formula">{formula}</span>}
      </div>
    </div>
  )
}

// ─── Result Boxes ─────────────────────────────────────────────────────────────
function ResultBoxes({ left, right }) {
  return (
    <div className="result-boxes">
      <div className="result-box result-box-red">
        <div className="result-box-label">{left.label}</div>
        <div className="result-box-value">{left.value}</div>
        <div className="result-box-formula">{left.formula}</div>
      </div>
      <div className="result-box result-box-green">
        <div className="result-box-label">{right.label}</div>
        <div className="result-box-value">{right.value}</div>
        <div className="result-box-formula">{right.formula}</div>
      </div>
    </div>
  )
}

function Example({ text }) {
  return (
    <div className="example-note">
      <span className="example-icon">💡</span>
      <span>{text}</span>
    </div>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────
function Modal({ title, message, onConfirm, onCancel, confirmLabel = 'Confirmă', danger = false, children }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
    }} onClick={onCancel}>
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: '16px', padding: '28px 28px 24px', maxWidth: '420px', width: '100%',
        boxShadow: '0 32px 80px rgba(0,0,0,0.5)'
      }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text)', marginBottom: '10px' }}>{title}</div>
        {message && (
          <div style={{ fontSize: '13.5px', color: 'var(--text-muted)', lineHeight: '1.6', marginBottom: children ? '16px' : '0' }}>
            {message}
          </div>
        )}
        {children}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
          <button style={{
            padding: '9px 20px', borderRadius: '8px', border: '1px solid var(--border)',
            background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '14px', fontWeight: '500'
          }} onClick={onCancel}>Anulează</button>
          <button style={{
            padding: '9px 20px', borderRadius: '8px', border: 'none',
            background: danger ? '#dc2626' : '#2563eb', color: 'white',
            cursor: 'pointer', fontSize: '14px', fontWeight: '600'
          }} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}

// ─── Formula Section ──────────────────────────────────────────────────────────
function FormulaSection({ number, title, subtitle, children, onReset, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className={`formula-section ${open ? 'formula-section-open' : ''}`}>
      <button className="formula-header" onClick={() => setOpen(o => !o)}>
        <div className="formula-header-left">
          <span className="formula-number">{String(number).padStart(2, '0')}</span>
          <div>
            <div className="formula-title">{title}</div>
            {subtitle && <div className="formula-subtitle">{subtitle}</div>}
          </div>
        </div>
        <div className="formula-header-right">
          <button className="btn-reset-small" onClick={e => { e.stopPropagation(); onReset() }} title="Resetează">↺</button>
          <span className="formula-chevron">{open ? '▲' : '▼'}</span>
        </div>
      </button>
      {open && <div className="formula-body">{children}</div>}
    </div>
  )
}

// ─── Formula 01 ──────────────────────────────────────────────────────────────
function Formula01({ data, onChange, computed: c, scenario }) {
  const upd = k => v => onChange({ ...data, [k]: v })
  const sc = SCENARIOS[scenario]
  return (
    <>
      <Input label="Câte programări aveți pe săptămână" value={data.A} onChange={upd('A')} suffix="progr." hint="[A]" />
      <Input label="Câți pacienți nu se prezintă și nu anunță (pe săptămână)" value={data.B} onChange={upd('B')} suffix="pac." hint="[B]" />
      <Input label="Valoarea medie a unei consultații" value={data.C} onChange={upd('C')} suffix="€" hint="[C]" />
      <div className="calc-results">
        <ResultRow label="Câți pacienți neprezentați" value={fmtPct(c.rataNoShow)} formula="B ÷ A × 100" />
        <ResultRow label="Venit pierdut datorită neprezentării" value={fmtEur(c.pierdere)} formula="B × C × 4" color="red" />
      </div>
      <ResultBoxes
        left={{ label: 'PIERDEȚI LUNAR DIN NEPREZENTĂRI', value: fmtEur(c.pierdere), formula: 'B × C × 4' }}
        right={{ label: `PUTEȚI RECUPERA (${sc.label} — ${sc.noShowReduction * 100}%)`, value: fmtEur(c.potential), formula: `B × ${sc.noShowReduction} × C × 4` }}
      />
      <Example text="6 pacienți/săpt. nu vin × 180 € × 4 = 4.320 € pierduți lunar. Cu sistemul, recuperați între 1.080 € și 1.944 € în funcție de scenariu." />
    </>
  )
}

// ─── Formula 02 ──────────────────────────────────────────────────────────────
function Formula02({ data, onChange, computed: c, scenario }) {
  const upd = k => v => onChange({ ...data, [k]: v })
  const sc = SCENARIOS[scenario]
  return (
    <>
      <Input label="Câți pacienți aveți în total în evidență" value={data.A} onChange={upd('A')} suffix="pac." hint="[A]" />
      <Input label="Câți nu au mai venit de 6–12 luni (de obicei 30-40% din total)" value={data.B} onChange={upd('B')} suffix="pac." hint="[B]" />
      <Input label="Valoarea medie a unei consultații" value={data.C} onChange={upd('C')} suffix="€" hint="[C]" />
      <Input label="De câte ori vine un pacient activ pe an" value={data.D} onChange={upd('D')} suffix="viz./an" hint="[D] — media în stomatologie: 1.5–2 viz./an" />
      <div className="calc-results">
        <ResultRow label={'Valoarea care „doarme” în baza de date'} value={`${fmtEur(c.adormita)}/an`} formula="B × C × D" color="red" />
        <ResultRow label={`Puteți recupera din prima campanie de reactivare (${sc.label})`} value={fmtEur(c.recuperabil)} formula={`B × ${sc.patientReactivation} × C`} color="green" />
      </div>
      <ResultBoxes
        left={{ label: 'VALOAREA CARE „DOARME" ÎN BAZA DE DATE', value: `${fmtEur(c.adormita)}/an`, formula: 'B × C × D' }}
        right={{ label: `RECUPERAȚI DIN PRIMA CAMPANIE (${sc.label} — ${sc.patientReactivation * 100}%)`, value: fmtEur(c.recuperabil), formula: `B × ${sc.patientReactivation} × C` }}
      />
      <Example text="300 pacienți inactivi × 220 € × 1.8 vizite = 118.800 €/an care stau fără să vă aducă nimic. O singură campanie de reactivare poate aduce 12.700 €." />
    </>
  )
}

// ─── Formula 03 ──────────────────────────────────────────────────────────────
function Formula03({ data, onChange, computed: c, scenario }) {
  const upd = k => v => onChange({ ...data, [k]: v })
  const sc = SCENARIOS[scenario]
  return (
    <>
      <Input label="Mesaje primite zilnic pe WhatsApp, Messenger, Instagram" value={data.A} onChange={upd('A')} suffix="msg/zi" hint="[A]" />
      <Input label="La câte nu răspundeți în aceeași zi (de obicei 30-50%)" value={data.B} onChange={upd('B')} suffix="msg/zi" hint="[B]" />
      <Input label="Din 100 de mesaje, câți se programează (%)" value={data.C} onChange={upd('C')} suffix="%" hint="[C]" />
      <Input label="Valoarea medie a unei consultații" value={data.D} onChange={upd('D')} suffix="€" hint="[D]" />
      <div className="calc-results">
        <ResultRow label="Mesaje pierdute lunar" value={`${fmt(c.leadsPierdute)} mesaje`} formula="B × 22 zile" />
        <ResultRow label="Pacienți pierduți lunar din mesaje fără răspuns" value={`${fmt(c.pacientiPierduti)} pac.`} formula="(B × 22) × C%" />
        <ResultRow label="Venituri pierdute lunar din cauza asta" value={fmtEur(c.venPierdut)} formula="(B × 22) × C% × D" color="red" />
      </div>
      <ResultBoxes
        left={{ label: 'PIERDEȚI LUNAR DIN MESAJE IGNORATE', value: `${fmtEur(c.venPierdut)}/lună`, formula: '(B × 22) × C% × D' }}
        right={{ label: `RECUPERAȚI CU RĂSPUNS RAPID (${sc.label} — ${sc.messageRecovery * 100}%)`, value: fmtEur(c.recuperabil), formula: `(B × 22) × ${sc.messageRecovery} × C% × D` }}
      />
      <Example text="4 mesaje/zi × 22 zile = 88 cereri de programare fără răspuns. Dacă 25% s-ar fi programat la o valoare medie de 180 € = 3.960 € pierduți lunar." />
    </>
  )
}

// ─── Formula 04 ──────────────────────────────────────────────────────────────
function Formula04({ data, onChange, computed: c, scenario }) {
  const upd = k => v => onChange({ ...data, [k]: v })
  const sc = SCENARIOS[scenario]
  return (
    <>
      <Input label="Planuri mari prezentate pe lună (implanturi, fațete, lucrări complexe)" value={data.A} onChange={upd('A')} suffix="planuri" hint="[A]" />
      <Input label="Câți pacienți revin să înceapă tratamentul (în România: ~3 din 10)" value={data.B} onChange={upd('B')} suffix="pac." hint="[B]" />
      <Input label="Valoarea medie a unui plan mare" value={data.C} onChange={upd('C')} suffix="€" hint="[D]" />
      <div className="calc-results">
        <ResultRow label="Câți nu revin (A − B)" value={`${fmt(c.C)} pac.`} formula="A − B" />
        <ResultRow label="Din 10 devize prezentate, câți revin să înceapă" value={fmtPct(c.rataAcceptare)} formula="B ÷ A × 100" />
        <ResultRow label="Pierdeți lunar din planuri neacceptate" value={fmtEur(c.venPierdut)} formula="(A − B) × D" color="red" />
        <ResultRow label={`Pacienți extra lunar cu follow-up (${sc.label})`} value={`${fmt(c.pacientiExtra)} pac.`} formula={`A × ${sc.treatmentFollowup}`} color="green" />
      </div>
      <ResultBoxes
        left={{ label: 'PIERDEȚI LUNAR DIN PLANURI NEACCEPTATE', value: `${fmtEur(c.venPierdut)}/lună`, formula: '(A−B) × D' }}
        right={{ label: `RECUPERAȚI CU UN SIMPLU FOLLOW-UP (${sc.label} — ${sc.treatmentFollowup * 100}%)`, value: `${fmtEur(c.recuperabil)}/lună`, formula: `A × ${sc.treatmentFollowup} × D` }}
      />
      <Example text="8 devize prezentate × 5 pacienți care nu revin × 1.800 € = 7.200 € pierduți lunar. Un follow-up telefonic aduce 1–2 pacienți în plus = 1.800–3.600 € extra." />
    </>
  )
}

// ─── Formula 05 ──────────────────────────────────────────────────────────────
function Formula05({ computed: c }) {
  const hasData = c.noShow > 0 || c.mesaje > 0 || c.planuri > 0
  return (
    <>
      <p className="formula-auto-note">Valorile se calculează automat — nu trebuie să introduceți nimic.</p>
      <div className="calc-results">
        <ResultRow label="Pierdeți din no-show (pacienți care nu vin)" value={`${fmtEur(c.noShow)}/lună`} formula="B × C × 4" color="red" />
        <ResultRow label="Pierdeți din mesaje fără răspuns" value={`${fmtEur(c.mesaje)}/lună`} formula="(B × 22) × C% × D" color="red" />
        <ResultRow label="Pierdeți din planuri mari neacceptate" value={`${fmtEur(c.planuri)}/lună`} formula="(A−B) × D" color="red" />
        <ResultRow label="Valoare adormită în baza de date (pe an)" value={`${fmtEur(c.adormita)}/an`} formula="B × C × D" />
      </div>
      <div className="total-box">
        <div className="total-label">TOTAL PIERDEȚI PE LUNĂ</div>
        <div className="total-value">{fmtEur(c.total)}<span className="total-suffix">/lună</span></div>
        <div className="total-formula">(No-Show + Mesaje + Planuri neacceptate)</div>
      </div>
      {hasData && (
        <>
          <div className="chart-title">Distribuția pierderilor</div>
          <PieChart noShow={c.noShow} mesaje={c.mesaje} planuri={c.planuri} />
        </>
      )}
    </>
  )
}

// ─── Formula 06 ──────────────────────────────────────────────────────────────
function Formula06({ data, onChange, computed: c, allComputed, scenario, onScenarioChange }) {
  const upd = k => v => onChange({ ...data, [k]: v })
  const sc = SCENARIOS[scenario]

  const autoFill = () => {
    onChange({
      ...data,
      R1: allComputed.f01.potential > 0 ? String(Math.round(allComputed.f01.potential)) : data.R1,
      R2: allComputed.f02.recuperabil > 0 ? String(Math.round(allComputed.f02.recuperabil)) : data.R2,
      R3: allComputed.f03.recuperabil > 0 ? String(Math.round(allComputed.f03.recuperabil)) : data.R3,
      R4: allComputed.f04.recuperabil > 0 ? String(Math.round(allComputed.f04.recuperabil)) : data.R4,
    })
  }

  const hasFormulas = allComputed.f01.potential > 0 || allComputed.f02.recuperabil > 0 ||
    allComputed.f03.recuperabil > 0 || allComputed.f04.recuperabil > 0

  const pct = (v) => `${(v * 100).toLocaleString('ro-RO', { maximumFractionDigits: 1 })}%`

  return (
    <>
      <div className="f06-scenario-row">
        <span className="f06-scenario-label">Scenariu:</span>
        {Object.entries(SCENARIOS).map(([key, s]) => (
          <button key={key}
            className={`scenario-btn scenario-${s.color} ${scenario === key ? 'active' : ''}`}
            onClick={() => onScenarioChange(key)}>
            <span>{s.icon}</span><span>{s.label}</span>
          </button>
        ))}
      </div>

      <Input label="Investiția lunară în sistem" value={data.I} onChange={upd('I')} suffix="€/lună" hint="[I]" />

      <div className="f06-autofill-bar">
        <span className="f06-autofill-label">Ce recuperați lunar (estimat pe scenariu):</span>
        {hasFormulas && (
          <button className="btn-autofill" onClick={autoFill}>
            ⚡ Completează automat cu valorile calculate mai sus
          </button>
        )}
      </div>

      <Input label={`Reducere no-show — ${pct(sc.noShowReduction)}`} value={data.R1} onChange={upd('R1')} suffix="€/lună" hint="[R1]" />
      <Input label={`Pacienți reactivați — ${pct(sc.patientReactivation)}`} value={data.R2} onChange={upd('R2')} suffix="€/lună" hint="[R2]" />
      <Input label={`Mesaje convertite — ${pct(sc.messageRecovery)}`} value={data.R3} onChange={upd('R3')} suffix="€/lună" hint="[R3]" />
      <Input label={`Planuri acceptate extra — ${pct(sc.treatmentFollowup)}`} value={data.R4} onChange={upd('R4')} suffix="€/lună" hint="[R4]" />

      <div className="calc-results">
        <ResultRow label="Total recuperat pe lună" value={fmtEur(c.totalRecuperat)} formula="R1 + R2 + R3 + R4" color="green" />
        <ResultRow label="ROI (câștig raportat la investiție)" value={fmtX(c.ROI)} formula="Total recuperat ÷ I" color="green" />
        <ResultRow label="În câte zile se recuperează investiția" value={fmtDays(c.breakEven)} formula="I ÷ (Total recuperat ÷ 30)" />
      </div>
      <div className="roi-boxes">
        <div className="roi-box roi-box-invest">
          <div className="roi-box-label">PLĂTIȚI LUNAR</div>
          <div className="roi-box-value">{fmtEur(n(data.I))}</div>
          <div className="roi-box-sub">investiție</div>
        </div>
        <div className="roi-box roi-box-recover">
          <div className="roi-box-label">RECUPERAȚI LUNAR</div>
          <div className="roi-box-value">{fmtEur(c.totalRecuperat)}</div>
          <div className="roi-box-sub">estimat</div>
        </div>
        <div className="roi-box roi-box-roi">
          <div className="roi-box-label">ROI</div>
          <div className="roi-box-value">{fmtX(c.ROI)}</div>
          <div className="roi-box-sub">lunar</div>
        </div>
      </div>
      <Example text="Exemplu: Recuperați 8.500 € / Plătiți 600 € = ROI 14x lunar. Investiția se recuperează în 2 zile." />
    </>
  )
}

// ─── Formula 07 ──────────────────────────────────────────────────────────────
function Formula07({ computed: c }) {
  return (
    <>
      <p className="formula-auto-note">Valorile se completează automat din datele introduse mai sus.</p>
      <div className="calc-results">
        <div className="result-row">
          <div className="result-label">Pierdere anuală fără sistem</div>
          <div className="result-value-block">
            <span className="result-value" style={{ color: 'var(--red)' }}>− {fmtEur(c.pierdereTotalaAn)}/an</span>
            <span className="result-formula">Pierdere lunară × 12</span>
          </div>
        </div>
        <div className="result-row">
          <div className="result-label">Venit recuperat cu sistemul</div>
          <div className="result-value-block">
            <span className="result-value" style={{ color: 'var(--green)' }}>+ {fmtEur(c.recuperatAn)}</span>
            <span className="result-formula">Total recuperat lunar × 12</span>
          </div>
        </div>
        <div className="result-row" style={{ background: 'var(--surface2)' }}>
          <div className="result-label" style={{ fontSize: '13px' }}>din care: investiție anuală în sistem</div>
          <div className="result-value-block">
            <span className="result-value" style={{ color: 'var(--text-muted)', fontSize: '14px' }}>− {fmtEur(c.investAn)}</span>
            <span className="result-formula">I × 12</span>
          </div>
        </div>
        <div style={{ height: '1px', background: 'var(--border-light)' }} />
        <div className="result-row" style={{ background: 'var(--green-glow)', borderBottom: 'none' }}>
          <div className="result-label" style={{ color: 'var(--text)', fontWeight: '600' }}>Câștig net în 12 luni</div>
          <div className="result-value-block">
            <span className="result-value result-big" style={{ color: 'var(--green)', fontSize: '20px' }}>{fmtEur(c.profitNet)}</span>
            <span className="result-formula">(R × 12) − (I × 12)</span>
          </div>
        </div>
      </div>
    </>
  )
}

// ─── Calculator ───────────────────────────────────────────────────────────────
function Calculator({ clinic, onUpdate, onBack }) {
  const [scenario, setScenario] = useState('mediu')
  const [exporting, setExporting] = useState(false)
  const [resetModal, setResetModal] = useState(false)
  const c = compute(clinic, scenario)

  const updateField = field => val =>
    onUpdate({ ...clinic, [field]: val, updatedAt: new Date().toISOString() })

  const resetFormula = (field, defaults) =>
    onUpdate({ ...clinic, [field]: defaults, updatedAt: new Date().toISOString() })

  const resetAll = () => setResetModal(true)
  const confirmResetAll = () => {
    const fresh = defaultClinic(clinic.name)
    onUpdate({ ...fresh, id: clinic.id, notes: clinic.notes })
    setResetModal(false)
  }

  const handleExport = async () => {
    setExporting(true)
    try { await generatePDF(clinic, scenario) }
    catch (e) { alert('Eroare la generarea PDF: ' + e.message) }
    finally { setExporting(false) }
  }

  const filled = countFilled(clinic)

  return (
    <div className="calculator-view">
      <div className="calc-header">
        <button className="btn-back" onClick={onBack}>← Înapoi</button>
        <div className="calc-header-center">
          <input className="clinic-name-input" value={clinic.name}
            onChange={e => onUpdate({ ...clinic, name: e.target.value })} placeholder="Numele clinicii" />
          <div className="calc-progress">{filled}/7 secțiuni completate</div>
        </div>
        <div className="calc-header-actions">
          <button className="btn-export" onClick={handleExport} disabled={exporting} title="Exportă PDF">
            {exporting ? '⏳' : '📄'} <span className="btn-export-label">Export PDF</span>
          </button>
          <button className="btn-reset-all" onClick={resetAll} title="Resetează tot">↺</button>
        </div>
      </div>

      <ScenarioSelector value={scenario} onChange={setScenario} />

      <div className="calc-body">
        <FormulaSection number={1} title="Pacienți cu programare care nu s-au prezentat" subtitle="" defaultOpen onReset={() => resetFormula('f01', { A: '', B: '', C: '' })}>
          <Formula01 data={clinic.f01} onChange={updateField('f01')} computed={c.f01} scenario={scenario} />
        </FormulaSection>
        <FormulaSection number={2} title="Pacienți care nu mai vin de 6–12 luni" subtitle="Valoarea ascunsă în baza dumneavoastră de date" defaultOpen onReset={() => resetFormula('f02', { A: '', B: '', C: '', D: '' })}>
          <Formula02 data={clinic.f02} onChange={updateField('f02')} computed={c.f02} scenario={scenario} />
        </FormulaSection>
        <FormulaSection number={3} title="Mesaje la care nu ați răspuns" subtitle="Pacienți pierduți pe WhatsApp, Messenger, Instagram" defaultOpen onReset={() => resetFormula('f03', { A: '', B: '', C: '', D: '' })}>
          <Formula03 data={clinic.f03} onChange={updateField('f03')} computed={c.f03} scenario={scenario} />
        </FormulaSection>
        <FormulaSection number={4} title="Planuri mari de tratament neîncepute" subtitle="Pacienți care au primit devizul și nu au mai revenit" defaultOpen onReset={() => resetFormula('f04', { A: '', B: '', C: '', D: '' })}>
          <Formula04 data={clinic.f04} onChange={updateField('f04')} computed={c.f04} scenario={scenario} />
        </FormulaSection>
        <FormulaSection number={5} title="Total pierderi pe lună" subtitle="Suma tuturor găurilor din venitul clinicii" defaultOpen onReset={() => {}}>
          <Formula05 computed={c.f05} />
        </FormulaSection>
        <div className="formula-gap" />
        <FormulaSection number={6} title="Cât câștigați cu sistemul" subtitle="Ce recuperați vs. cât investiți" defaultOpen onReset={() => resetFormula('f06', { I: '', R1: '', R2: '', R3: '', R4: '' })}>
          <Formula06 data={clinic.f06} onChange={updateField('f06')} computed={c.f06} allComputed={c} scenario={scenario} onScenarioChange={setScenario} />
        </FormulaSection>
        <FormulaSection number={7} title="Rezultat pe 12 luni" subtitle="" defaultOpen onReset={() => {}}>
          <Formula07 computed={c.f07} />
        </FormulaSection>
        <div className="notes-section">
          <div className="notes-label">📝 Note</div>
          <textarea className="notes-area" value={clinic.notes}
            onChange={e => onUpdate({ ...clinic, notes: e.target.value })}
            placeholder="Observații, următori pași, data întâlnirii..." rows={4} />
        </div>
      </div>
      {resetModal && (
        <Modal
          title="Resetezi toate datele?"
          message={`Toate cifrele introduse pentru „${clinic.name}" vor fi șterse. Acțiunea nu poate fi anulată.`}
          confirmLabel="Da, resetează"
          danger
          onConfirm={confirmResetAll}
          onCancel={() => setResetModal(false)}
        />
      )}
    </div>
  )
}

// ─── Clinic Card ──────────────────────────────────────────────────────────────
function ClinicCard({ clinic, onOpen, onDelete }) {
  const c = compute(clinic)
  const filled = countFilled(clinic)
  const hasData = c.f05.total > 0 || c.f06.ROI > 0
  const lastDate = new Date(clinic.updatedAt).toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: '2-digit' })

  return (
    <div className="clinic-card" onClick={onOpen}>
      <div className="clinic-card-top">
        <div className="clinic-card-icon">🦷</div>
        <div className="clinic-card-meta">
          <div className="clinic-card-name">{clinic.name}</div>
          <div className="clinic-card-date">Actualizat: {lastDate}</div>
        </div>
        <button className="btn-delete" onClick={e => { e.stopPropagation(); onDelete(clinic.id) }} title="Șterge">×</button>
      </div>
      <div className="clinic-card-stats">
        {c.f05.total > 0 && (
          <div className="stat-badge stat-red">
            <div className="stat-badge-label">Pierdere lunară</div>
            <div className="stat-badge-value">{fmtEur(c.f05.total)}</div>
          </div>
        )}
        {c.f06.ROI > 0 && (
          <div className="stat-badge stat-green">
            <div className="stat-badge-label">ROI sistem</div>
            <div className="stat-badge-value">{fmtX(c.f06.ROI)}</div>
          </div>
        )}
        {!hasData && (
          <div className="stat-badge stat-neutral">
            <div className="stat-badge-label">Nicio cifră introdusă</div>
            <div className="stat-badge-value">Apasă pentru a începe</div>
          </div>
        )}
      </div>
      <div className="clinic-card-progress">
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${(filled / 7) * 100}%` }} /></div>
        <div className="progress-label">{filled}/7 formule</div>
      </div>
    </div>
  )
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({ clinics, onSelectClinic, onAddClinic, onDeleteClinic }) {
  const totalLoss = clinics.reduce((s, cl) => s + compute(cl).f05.total, 0)
  const roiClinics = clinics.filter(cl => compute(cl).f06.ROI > 0)
  const avgROI = roiClinics.length ? roiClinics.reduce((s, cl) => s + compute(cl).f06.ROI, 0) / roiClinics.length : 0

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="dashboard-logo">🦷</div>
        <div>
          <h1 className="dashboard-title">ROI Calculator</h1>
          <p className="dashboard-subtitle">Clinica Plina — Analiză Performanță</p>
        </div>
      </div>
      {clinics.length > 1 && (
        <div className="summary-bar">
          {totalLoss > 0 && (
            <div className="summary-item">
              <div className="summary-label">Pierdere totală (toate clinicile)</div>
              <div className="summary-value red">{fmtEur(totalLoss)}<span className="summary-suffix">/lună</span></div>
            </div>
          )}
          {avgROI > 0 && (
            <div className="summary-item">
              <div className="summary-label">ROI mediu</div>
              <div className="summary-value green">{fmtX(avgROI)}</div>
            </div>
          )}
          <div className="summary-item">
            <div className="summary-label">Clinici în portofoliu</div>
            <div className="summary-value neutral">{clinics.length}</div>
          </div>
        </div>
      )}
      <div className="clinics-grid">
        {clinics.map(clinic => (
          <ClinicCard key={clinic.id} clinic={clinic} onOpen={() => onSelectClinic(clinic.id)} onDelete={onDeleteClinic} />
        ))}
        <button className="clinic-add-card" onClick={onAddClinic}>
          <span className="add-icon">+</span>
          <span className="add-label">Adaugă clinică</span>
        </button>
      </div>
      <div className="dashboard-footer">
        <span>Datele sunt salvate pe dispozitivul dvs.</span>
        <span>Confidențial — Uz intern</span>
      </div>
    </div>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [clinics, setClinics] = useState(() => {
    try {
      const saved = localStorage.getItem('roi_clinics_v2')
      return saved ? JSON.parse(saved) : [defaultClinic('Clinica mea')]
    } catch { return [defaultClinic('Clinica mea')] }
  })
  const [selectedId, setSelectedId] = useState(null)
  const [addModal, setAddModal] = useState({ open: false, name: '' })
  const [deleteModal, setDeleteModal] = useState({ open: false, id: null, clinicName: '' })

  useEffect(() => {
    try { localStorage.setItem('roi_clinics_v2', JSON.stringify(clinics)) } catch {}
  }, [clinics])

  const updateClinic = useCallback(updated =>
    setClinics(prev => prev.map(cl => cl.id === updated.id ? updated : cl)), [])

  const addClinic = () => setAddModal({ open: true, name: '' })
  const confirmAddClinic = () => {
    const fresh = defaultClinic(addModal.name.trim() || 'Clinică Nouă')
    setClinics(prev => [...prev, fresh])
    setSelectedId(fresh.id)
    setAddModal({ open: false, name: '' })
  }

  const deleteClinic = (id) => {
    const cl = clinics.find(c => c.id === id)
    setDeleteModal({ open: true, id, clinicName: cl?.name || '' })
  }
  const confirmDeleteClinic = () => {
    setClinics(prev => prev.filter(cl => cl.id !== deleteModal.id))
    if (selectedId === deleteModal.id) setSelectedId(null)
    setDeleteModal({ open: false, id: null, clinicName: '' })
  }

  const selectedClinic = clinics.find(cl => cl.id === selectedId)

  return (
    <>
      {selectedClinic
        ? <Calculator clinic={selectedClinic} onUpdate={updateClinic} onBack={() => setSelectedId(null)} />
        : <Dashboard clinics={clinics} onSelectClinic={setSelectedId} onAddClinic={addClinic} onDeleteClinic={deleteClinic} />
      }
      {addModal.open && (
        <Modal
          title="Clinică nouă"
          confirmLabel="Adaugă"
          onConfirm={confirmAddClinic}
          onCancel={() => setAddModal({ open: false, name: '' })}
        >
          <input
            autoFocus
            type="text"
            value={addModal.name}
            onChange={e => setAddModal(m => ({ ...m, name: e.target.value }))}
            onKeyDown={e => e.key === 'Enter' && confirmAddClinic()}
            placeholder="Numele clinicii"
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '10px 14px', borderRadius: '8px',
              border: '1px solid var(--border)', background: 'var(--surface2)',
              color: 'var(--text)', fontSize: '14px', outline: 'none'
            }}
          />
        </Modal>
      )}
      {deleteModal.open && (
        <Modal
          title="Ștergi această clinică?"
          message={`Toate datele pentru „${deleteModal.clinicName}" vor fi șterse definitiv.`}
          confirmLabel="Da, șterge"
          danger
          onConfirm={confirmDeleteClinic}
          onCancel={() => setDeleteModal({ open: false, id: null, clinicName: '' })}
        />
      )}
    </>
  )
}
