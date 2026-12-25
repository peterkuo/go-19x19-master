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
        en: 'The Ear-Reddening Game (1846, Opening)',
        'zh-TW': '耳赤之局（1846 秀策 vs 幻庵因碩）',
        'zh-CN': '耳赤之局（1846 秀策 vs 幻庵因硕）',
        ja: '耳赤の一局（1846 秀策 vs 幻庵因碩）',
        ko: '귀가 붉어진 일국 (1846 슈사쿠 vs 겐안)'
      },
      note: {
        en: 'Shusaku (Black) vs Gennan Inseki — classical Taisha joseki & the famous Shusaku diagonal.',
        'zh-TW': '本因坊秀策執黑對井上幻庵因碩，流傳百年的古譜開局與秀策尖。',
        'zh-CN': '本因坊秀策执黑对井上幻庵因硕，流传百年的古谱开局与秀策尖。',
        ja: '本因坊秀策と井上幻庵因碩の名局序盤。',
        ko: '혼인보 슈사쿠와 이노우에 겐안의 역사적 명국 초반.'
      },
      moves: ['Q16', 'D4', 'Q3', 'D16', 'C14', 'F17', 'C16', 'C15', 'D15', 'E16', 'C17', 'D17', 'C13', 'E14', 'E17', 'F16', 'E18', 'F18']
    },
    {
      id: 'alphago-g4',
      category: 'classic',
      komi: 7.5,
      turn: 'B',
      title: {
        en: 'Lee Sedol vs AlphaGo — Game 4 Opening (2016)',
        'zh-TW': '李世乭 vs AlphaGo 第四局（神之一手開局）',
        'zh-CN': '李世石 vs AlphaGo 第四局（神之一手开局）',
        ja: '李世ドル vs AlphaGo 第4局序盤',
        ko: '이세돌 vs 알파고 제4국 초반 (2016)'
      },
      note: {
        en: 'The historic 2016 match where Lee Sedol (White) won with the legendary Move 78 wedge.',
        'zh-TW': '2016 年人機大戰唯一由人類獲勝的歷史名局，展現黑高中國流對白二連星的對峙。',
        'zh-CN': '2016 年人机大战唯一由人类获胜的历史名局，展现黑高中国流对白二连星的对峙。',
        ja: '2016年、李世ドルが白78の神の一手で勝利した歴史的一局の序盤。',
        ko: '이세돌 9단이 신의 한 수로 승리한 2016년 역사적 대국의 초반.'
      },
      moves: ['Q16', 'D16', 'Q4', 'D4', 'F3', 'C6', 'D3', 'C3', 'C4', 'C2', 'D2', 'B3', 'E4', 'C5', 'G4', 'F17']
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
