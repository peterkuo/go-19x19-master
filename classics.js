'use strict';

// Curated 19x19 Go (Weiqi / Baduk) Classics, Fuseki Openings, Joseki, Tsumego & Tesuji Library.
// All coordinates use standard 19x19 notation (A..T skipping I, rows 1..19 bottom to top).
const GoClassics = (() => {
  const ITEMS = [
    {
      id: 'ear-reddening',
      category: 'classic',
      komi: 0,
      turn: 'B',
      title: {
        en: 'The Ear-Reddening Game (1846, Full 325 Moves)',
        'zh-TW': '耳赤之局（1846 秀策 vs 幻庵因碩 · 完整 325 手）',
        'zh-CN': '耳赤之局（1846 秀策 vs 幻庵因硕 · 完整 325 手）',
        ja: '耳赤の一局（1846 秀策 vs 幻庵因碩 · 全325手）',
        ko: '귀가 붉어진 일국 (1846 슈사쿠 vs 겐안 · 전보 325수)'
      },
      note: {
        en: 'Honinbo Shusaku (Black) vs Inoue Gennan Inseki — full 325-move historical game featuring the Taisha joseki and Move 127 (K11), Black wins by 2 points.',
        'zh-TW': '本因坊秀策執黑對井上幻庵因碩完整 325 手古譜：包含大斜定石與第 127 手「耳赤之妙手」（K11），最終黑勝 2 目。',
        'zh-CN': '本因坊秀策执黑对井上幻庵因硕完整 325 手古谱：包含大斜定式与第 127 手“耳赤之妙手”（K11），最终黑胜 2 目。',
        ja: '本因坊秀策と井上幻庵因碩による全325手の歴史的棋譜。第127手「耳赤の一手」（K11）を経て黒2目勝ち。',
        ko: '혼인보 슈사쿠(흑)와 이노우에 겐안(백)의 325수 완보. 127수(K11) 묘수로 흑 2집승.'
      },
      moves: [
        'R16', 'D17', 'Q3', 'P17', 'C4', 'C14', 'E4', 'R5', 'Q15', 'O4', 'Q5', 'Q4', 'P4', 'R4', 'P3',
        'P5', 'Q6', 'R3', 'O3', 'P6', 'Q7', 'P7', 'Q8', 'N4', 'N3', 'P8', 'Q9', 'M3', 'M2', 'L2',
        'M4', 'L3', 'R2', 'S2', 'S1', 'N2', 'O2', 'Q2', 'Q1', 'R1', 'O5', 'N5', 'R2', 'S7', 'S8',
        'R1', 'M5', 'N6', 'R2', 'R7', 'P2', 'R8', 'R10', 'S10', 'S11', 'S9', 'M6', 'N7', 'R11', 'S3',
        'K6', 'M1', 'O1', 'G3', 'G5', 'C9', 'L17', 'J17', 'Q17', 'O10', 'L15', 'P13', 'P12', 'Q18', 'R18',
        'O13', 'N11', 'N10', 'O16', 'Q12', 'R13', 'Q13', 'H3', 'H2', 'J2', 'J3', 'H4', 'K2', 'F17', 'M17',
        'M16', 'N17', 'M18', 'N18', 'N16', 'R14', 'Q14', 'R12', 'S13', 'S12', 'T12', 'S14', 'T13', 'Q10', 'Q11',
        'P11', 'P10', 'O11', 'R9', 'P9', 'R15', 'L18', 'K18', 'L19', 'K17', 'P18', 'K19', 'M19', 'D18', 'C17',
        'F15', 'C6', 'G2', 'J1', 'F3', 'J5', 'K11', 'E18', 'F18', 'E13', 'D10', 'D9', 'E10', 'C10', 'D12',
        'J10', 'H7', 'G10', 'E12', 'F8', 'F13', 'E2', 'D7', 'F6', 'D6', 'G6', 'K10', 'K9', 'L9', 'J11',
        'J9', 'K8', 'L8', 'J8', 'K12', 'C5', 'D5', 'J12', 'H6', 'H8', 'B8', 'D13', 'G12', 'C12', 'J13',
        'E17', 'C2', 'F16', 'G16', 'E16', 'G17', 'B9', 'C7', 'G1', 'G4', 'M11', 'L13', 'J6', 'M10', 'M13',
        'G7', 'K14', 'K13', 'J7', 'F7', 'L14', 'M14', 'N14', 'M15', 'G14', 'H14', 'F14', 'G13', 'M9', 'L10',
        'L7', 'M7', 'M8', 'K7', 'G15', 'H15', 'E14', 'E19', 'C18', 'F2', 'F1', 'D2', 'R19', 'S19', 'Q19',
        'S18', 'D19', 'G11', 'F10', 'F11', 'F19', 'G19', 'G8', 'E9', 'E7', 'H5', 'E8', 'E6', 'K5', 'L6',
        'C11', 'M12', 'N12', 'N13', 'D11', 'E11', 'M13', 'R6', 'S6', 'S15', 'T8', 'N13', 'B7', 'A7', 'M13',
        'E3', 'E1', 'N13', 'H19', 'G18', 'M13', 'D1', 'H1', 'N13', 'T10', 'T11', 'M13', 'T2', 'T3', 'N13',
        'H16', 'H18', 'M13', 'S5', 'T5', 'N13', 'T1', 'R1', 'M13', 'T6', 'S4', 'N13', 'C8', 'B6', 'M13',
        'N8', 'N9', 'N13', 'Q10', 'T14', 'M13', 'O6', 'O8', 'N13', 'J18', 'J19', 'M13', 'O17', 'O18', 'N13',
        'K16', 'L16', 'M13', 'N19', 'O19', 'N13', 'R17', 'S17', 'M13', 'K1', 'L1', 'N13', 'H17', 'J16', 'M13',
        'F9', 'H10', 'N13', 'H12', 'H13', 'M13', 'G9', 'H9', 'N13', 'A9', 'M13', 'A8', 'B7', 'O14', 'P16',
        'L11', 'N1', 'L4', 'J4', 'K4', 'M2', 'P10', 'N2', 'E19', 'T2'
      ]
    },
    {
      id: 'alphago-g4',
      category: 'classic',
      komi: 7.5,
      turn: 'B',
      title: {
        en: 'AlphaGo vs Lee Sedol — Game 4 (2016, Full 180 Moves)',
        'zh-TW': 'AlphaGo vs 李世乭 第四局（2016 神之一手 · 完整 180 手）',
        'zh-CN': 'AlphaGo vs 李世石 第四局（2016 神之一手 · 完整 180 手）',
        ja: 'AlphaGo vs 李世ドル 第4局（2016 神の一手 · 全180手）',
        ko: '알파고 vs 이세돌 제4국 (2016 신의 한 수 · 전보 180수)'
      },
      note: {
        en: 'Historic 2016 match (AlphaGo Black vs Lee Sedol White) — full 180-move record including Lee Sedol’s Move 78 wedge (L11); White wins by resignation.',
        'zh-TW': '2016 年人機大戰第四局完整 180 手棋譜（AlphaGo 執黑、李世乭執白）：含第 78 手「神之一手」白棋挖（L11），白中盤勝。',
        'zh-CN': '2016 年人机大战第四局完整 180 手棋谱（AlphaGo 执黑、李世石执白）：含第 78 手“神之一手”白棋挖（L11），白中盘胜。',
        ja: '2016年対局の全180手棋譜（黒AlphaGo・白李世ドル）。白78の「神の一手」（L11）で流れを決め、白中押し勝ち。',
        ko: '2016년 세기의 대결 제4국 전보 180수(흑 알파고, 백 이세돌). 백 78수 끼움(L11) 신의 한 수로 백 불계승.'
      },
      moves: [
        'Q16', 'D4', 'C16', 'R4', 'P4', 'P3', 'O3', 'Q3', 'C6', 'F3', 'N4', 'Q5', 'J3', 'E17', 'H16',
        'C13', 'E16', 'C10', 'D17', 'B4', 'O17', 'R11', 'E4', 'E5', 'D9', 'F4', 'C9', 'D10', 'E10', 'E11',
        'F11', 'E12', 'F12', 'B10', 'F9', 'F13', 'G13', 'F14', 'G14', 'N17', 'N16', 'M17', 'O18', 'J16', 'H17',
        'K13', 'Q10', 'Q11', 'P10', 'P11', 'O11', 'O12', 'N12', 'O13', 'N13', 'N11', 'O10', 'N14', 'M11', 'O15',
        'O16', 'N10', 'M14', 'N9', 'N15', 'O14', 'M12', 'R10', 'L9', 'J9', 'K11', 'G12', 'H10', 'G15', 'H15',
        'F16', 'F17', 'L11', 'K10', 'M10', 'L12', 'K12', 'N8', 'O9', 'P8', 'P9', 'Q9', 'Q8', 'R9', 'O8',
        'L10', 'J11', 'S9', 'P7', 'Q13', 'R8', 'C4', 'C5', 'P15', 'S8', 'T9', 'S10', 'H13', 'J10', 'L7',
        'G11', 'F10', 'K8', 'L8', 'G8', 'F8', 'G7', 'C12', 'E15', 'E18', 'B13', 'D13', 'E13', 'E6', 'F5',
        'D14', 'D12', 'J7', 'H9', 'B6', 'J14', 'G16', 'F15', 'H14', 'J12', 'B12', 'C11', 'H5', 'G5', 'P2',
        'S13', 'D6', 'C3', 'Q2', 'R2', 'S14', 'R13', 'R14', 'K17', 'G2', 'T14', 'T15', 'T13', 'S16', 'B8',
        'B9', 'A9', 'C8', 'H6', 'J6', 'H4', 'F2', 'E2', 'E1', 'D1', 'A12', 'A11', 'L16', 'J15', 'L17',
        'L18', 'G9', 'J18', 'R12', 'S12', 'R1', 'S1', 'P12', 'T8', 'P14', 'T10', 'O11', 'O10', 'P5', 'K4'
      ]
    },
    {
      id: 'shusaku-fuseki',
      category: 'opening',
      komi: 6.5,
      turn: 'B',
      title: {
        en: 'Shusaku Opening (1-3-5 Komoku)',
        'zh-TW': '秀策流布局（1-3-5 小目）',
        'zh-CN': '秀策流布局（1-3-5 小目）',
        ja: '秀策流布石（1・3・5の小目）',
        ko: '슈사쿠류 포석 (1-3-5 소목)'
      },
      note: {
        en: 'Solid territory-first 3-4 corners with the signature 1-3-5 kosumi enclosure.',
        'zh-TW': '以三手小目搭配招牌締角構築堅實實地，實戰中最經典的穩健開局。',
        'zh-CN': '以三手小目搭配招牌守角构筑坚实实地，实战中最经典的稳健开局。',
        ja: '小目とコスミ締まりで堅実に地を稼ぐ伝統布石。',
        ko: '소목과 날일자 굳힘으로 실리를 중시하는 전통 포석.'
      },
      moves: ['Q16', 'D16', 'R4', 'D4', 'P3', 'F3', 'O4', 'C6', 'Q14', 'O17', 'R14', 'D14']
    },
    {
      id: 'sanrensei',
      category: 'opening',
      komi: 7.5,
      turn: 'B',
      title: {
        en: 'Sanrensei (Three Star Points)',
        'zh-TW': '三連星宇宙流布局',
        'zh-CN': '三连星宇宙流布局',
        ja: '三連星布石',
        ko: '삼연성 포석'
      },
      note: {
        en: 'Three star points along the right side aiming for a massive moyo framework.',
        'zh-TW': '武宮正樹名譽本因坊代表性的宇宙流，以右邊三顆星位構築大模樣。',
        'zh-CN': '武宫正树名誉本因坊代表性的宇宙流，以右边三颗星位构筑大模样。',
        ja: '右辺の三つの星で壮大な模様を築く宇宙流の代表布石。',
        ko: '우변 세 화점으로 웅장한 모양을 짜는 우주류 포석.'
      },
      moves: ['Q16', 'D16', 'Q4', 'D4', 'Q10', 'F17', 'C14', 'C16', 'D14', 'E16', 'F3', 'C6']
    },
    {
      id: 'chinese-opening',
      category: 'opening',
      komi: 7.5,
      turn: 'B',
      title: {
        en: 'Low Chinese Opening',
        'zh-TW': '低中國流布局',
        'zh-CN': '低中国流布局',
        ja: '低い中国流布石',
        ko: '낮은 중국식 포석'
      },
      note: {
        en: 'Star point + komoku + Q9 side stone — balanced speed, territory, and attack.',
        'zh-TW': '星位配小目再加右邊星下一路（Q9），兼顧實地與擴張速度的經典現代布局。',
        'zh-CN': '星位配小目再加右边星下一路（Q9），兼顾实地与扩张速度的经典现代布局。',
        ja: '星・小目・右辺Q9の組み合わせで速度と実利を両立する布石。',
        ko: '화점·소목·우변 Q9로 속도와 실리를 겸비한 현대 포석.'
      },
      moves: ['Q16', 'D4', 'R4', 'D16', 'Q9', 'O3', 'Q6', 'F3', 'C14', 'C16', 'D14', 'E16']
    },
    {
      id: 'kobayashi',
      category: 'opening',
      komi: 6.5,
      turn: 'B',
      title: {
        en: 'Kobayashi Opening',
        'zh-TW': '小林流布局',
        'zh-CN': '小林流布局',
        ja: '小林流布石',
        ko: '고바야시류 포석'
      },
      note: {
        en: 'Popularized by Kobayashi Koichi — fast development on the lower side with strong corner control.',
        'zh-TW': '小林光一九段發揚光大的實戰名布局，兼顧下邊發展與右下守角的彈力。',
        'zh-CN': '小林光一九段发扬光大的实战名布局，兼顾下边发展与右下守角的弹力。',
        ja: '小林光一名誉棋聖が愛用した実戦的な名布石。',
        ko: '고바야시 고이치 9단이 유행시킨 실전적인 포석.'
      },
      moves: ['Q16', 'D4', 'Q4', 'D16', 'F3', 'C6', 'K3', 'O17', 'R14', 'M17', 'Q10', 'F17']
    },
    {
      id: 'ai-33-invasion',
      category: 'opening',
      komi: 7.5,
      turn: 'B',
      title: {
        en: 'Modern AI Direct 3-3 Invasion Joseki',
        'zh-TW': '現代 AI 直接點三三定石',
        'zh-CN': '现代 AI 直接点三三定式',
        ja: '現代AI流 ダイレクト三々定石',
        ko: '현대 AI 다이렉트 삼삼 정석'
      },
      note: {
        en: 'The signature KataGo/AlphaGo early 3-3 invasion — Black takes clean corner territory while White builds outer thickness.',
        'zh-TW': 'AlphaGo 與 KataGo 顛覆圍棋觀念的直接點三三定石，黑取角地、白得外勢。',
        'zh-CN': 'AlphaGo 与 KataGo 颠覆围棋观念的直接点三三定式，黑取角地、白得外势。',
        ja: 'AI時代を象徴するダイレクト三々の基本定石。',
        ko: 'AI 시대를 대표하는 다이렉트 삼삼 기본 정석.'
      },
      moves: ['Q16', 'D4', 'Q4', 'D16', 'R17', 'Q17', 'R16', 'R15', 'S15', 'R14', 'Q18', 'P18', 'R18', 'P17']
    },
    {
      id: 'tsumego-corner-vital',
      category: 'tsumego',
      komi: 0,
      turn: 'B',
      setupB: ['Q19', 'Q18', 'R17', 'S17', 'T17', 'P19'],
      setupW: ['R19', 'S18', 'T18', 'R18'],
      title: {
        en: 'Tsumego 1: Corner Vital Point (Black to Kill)',
        'zh-TW': '死活題 1：角部急所（黑先殺白）',
        'zh-CN': '死活题 1：角部急所（黑先杀白）',
        ja: '詰碁 1：隅の急所（黒先白死）',
        ko: '사활 1: 귀의 급소 (흑선 백사)'
      },
      note: {
        en: 'Black to play and reduce White in the corner to a single eye.',
        'zh-TW': '黑先點入角部要害，破除白棋兩眼活形。',
        'zh-CN': '黑先点入角部要害，破除白棋两眼活形。',
        ja: '黒先で白の眼を奪う基本詰碁。',
        ko: '흑선으로 귀의 백을 잡는 기본 사활.'
      },
      moves: ['T19', 'S19', 'P18']
    },
    {
      id: 'tsumego-throw-in',
      category: 'tsumego',
      komi: 0,
      turn: 'B',
      setupB: ['N19', 'N18', 'O17', 'P17', 'Q17', 'R18', 'R19'],
      setupW: ['O19', 'O18', 'P18', 'Q18', 'Q19'],
      title: {
        en: 'Tsumego 2: Side Throw-in (Black to Kill)',
        'zh-TW': '死活題 2：邊上撲殺（黑先殺白）',
        'zh-CN': '死活题 2：边上扑杀（黑先杀白）',
        ja: '詰碁 2：辺のホウリコミ（黒先）',
        ko: '사활 2: 변의 먹여치기 (흑선)'
      },
      note: {
        en: 'Play the vital point at P19 to prevent White from making two eyes.',
        'zh-TW': '黑先點中 P19 要害，令白棋無法做出真兩眼。',
        'zh-CN': '黑先点中 P19 要害，令白棋无法做出真两眼。',
        ja: 'P19の急所に打って白の二眼を奪います。',
        ko: 'P19 급소를 찔러 백의 두 집을 없앱니다.'
      },
      moves: ['P19']
    },
    {
      id: 'tsumego-make-life',
      category: 'tsumego',
      komi: 0,
      turn: 'B',
      setupB: ['A17', 'B17', 'C17', 'C18', 'C19'],
      setupW: ['A16', 'B16', 'C16', 'D16', 'D17', 'D18', 'D19'],
      title: {
        en: 'Tsumego 3: Corner Living Shape (Black to Live)',
        'zh-TW': '死活題 3：角部做活（黑先活）',
        'zh-CN': '死活题 3：角部做活（黑先活）',
        ja: '詰碁 3：隅の生き（黒先活）',
        ko: '사활 3: 귀의 삶 (흑선 삶)'
      },
      note: {
        en: 'Black to play the 2-2 vital point (B18) to secure unconditional life.',
        'zh-TW': '黑先佔據二之二（B18）急所，左右見合淨活。',
        'zh-CN': '黑先占据二之二（B18）急所，左右见合净活。',
        ja: '二の二（B18）に打てば見合いで無条件生きです。',
        ko: '2의 2(B18) 급소에 두어 무조건 살아갑니다.'
      },
      moves: ['B18', 'A18', 'B19']
    },
    {
      id: 'tesuji-ladder',
      category: 'tesuji',
      komi: 7.5,
      turn: 'B',
      setupB: ['D4', 'E5', 'D6'],
      setupW: ['E4', 'F4'],
      title: {
        en: 'Tesuji 1: Basic Ladder Chase (Shicho)',
        'zh-TW': '手筋 1：基本征子（扭羊頭）',
        'zh-CN': '手筋 1：基本征子（扭羊头）',
        ja: '手筋 1：基本シチョウ',
        ko: '맥점 1: 기본 축 (시초)'
      },
      note: {
        en: 'Chase the white stone diagonally across the 19×19 board with continuous ataris.',
        'zh-TW': '連續打吃將白子一路征至棋盤邊緣，19 路必學基本手筋。',
        'zh-CN': '连续打吃将白子一路征至棋盘边缘，19 路必学基本手筋。',
        ja: '連続アタリで白石を盤端まで追い詰める基本手筋。',
        ko: '연속 단수로 백돌을 변까지 몰아가는 기본 축 맥점.'
      },
      moves: ['E3', 'F5', 'G5', 'F6', 'G6', 'F7', 'G7']
    },
    {
      id: 'tesuji-net',
      category: 'tesuji',
      komi: 7.5,
      turn: 'B',
      setupB: ['K10', 'L11', 'J11', 'K12'],
      setupW: ['K11', 'L10'],
      title: {
        en: 'Tesuji 2: The Net (Geta)',
        'zh-TW': '手筋 2：枷吃（門吃）',
        'zh-CN': '手筋 2：枷吃（门吃）',
        ja: '手筋 2：ゲタ（枷）',
        ko: '맥점 2: 장문 (게타)'
      },
      note: {
        en: 'Capture the cutting stone cleanly with a loose net at M11 when a ladder fails.',
        'zh-TW': '利用枷吃將白子罩住，不依賴遠方征子有利即可淨吃。',
        'zh-CN': '利用枷吃将白子罩住，不依赖远方征子有利即可净吃。',
        ja: 'シチョウに関係なく石を捕獲するゲタの手筋。',
        ko: '축과 무관하게 돌을 잡는 장문 맥점.'
      },
      moves: ['M11', 'M10', 'N10', 'L9', 'M9']
    }
  ];

  function buildInitialState(item, E) {
    const board = new Uint8Array(E.CELLS);
    if (item.setupB) {
      for (const c of item.setupB) {
        const idx = E.parseCoord(c);
        if (idx !== null && idx >= 0) board[idx] = E.BLACK;
      }
    }
    if (item.setupW) {
      for (const c of item.setupW) {
        const idx = E.parseCoord(c);
        if (idx !== null && idx >= 0) board[idx] = E.WHITE;
      }
    }
    return E.createState({
      board,
      turn: item.turn === 'W' ? E.WHITE : E.BLACK,
      komi: typeof item.komi === 'number' ? item.komi : E.DEFAULT_KOMI
    });
  }

  return { ITEMS, buildInitialState };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GoClassics;
}
