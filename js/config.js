/**
 * ENCHANTED CHRISTMAS NIGHT — CENTRALIZED PERSONALIZATION & THEME CONFIG
 * Thay đổi tên, tên thân mật, lời chúc, thư, đường dẫn nhạc tại đây.
 * Lưu ý: Giữ nguyên chữ thường "boo cute" theo yêu cầu.
 */

(function () {
  'use strict';

  const PERSONALIZATION = {
    fullName: 'Bùi Thị Hương Giang',
    nickname: 'boo cute',
    occasion: 'Merry Christmas',
    date: '24/12',
    audioSrc: 'assets/audio/last-christmas-remix.m4a',
    audioTitle: 'Last Christmas Remix',
    storageKey: 'noel_huong_giang_wishes_v2',

    defaultWishes: [
      { text: 'Noel thật ấm áp & bình an nha boo cute~', x: 6, y: 18 },
      { text: 'Mọi dự định của boo cute đều suôn sẻ nhé!', x: 68, y: 20 },
      { text: 'Luôn xinh xắn và cười thật tươi nha boo cute~', x: 8, y: 34 }
    ],

    intro: {
      occasion: 'Merry Christmas',
      greeting: 'Gửi boo cute',
      subtitle: 'Có một điều bất ngờ nhỏ đang chờ cậu trong đêm nay.',
      hint: 'Chạm vào ngôi sao để khám phá'
    },

    // 5 lời chúc gốc tương ứng đúng thứ tự 5 bức ảnh trong js/photos-data.js
    // Chỉ điều chỉnh cách gọi trực tiếp sang "boo cute"
    photoWishes: [
      {
        tag: 'Kỷ niệm 01 • Ánh Sao Đêm Đông',
        title: 'Dịu Dàng & Ấm Áp',
        wish: 'Chúc boo cute một mùa Giáng Sinh thật bình yên, luôn giữ được ánh mắt trong trẻo và nụ cười nhẹ nhàng sưởi ấm cả ngày đông.'
      },
      {
        tag: 'Kỷ niệm 02 • Ngọn Nến Niềm Tin',
        title: 'Tự Tin & Rạng Rỡ',
        wish: 'Mong rằng mọi nỗ lực và dự định của cậu trong năm mới sắp tới đều nở hoa rực rỡ và suôn sẻ như ý muốn.'
      },
      {
        tag: 'Kỷ niệm 03 • Hoa Tuyết Tinh Khôi',
        title: 'Thanh Lịch & Duyên Dáng',
        wish: 'Giữa đêm Noel lung linh, chúc cậu lúc nào cũng tỏa sáng theo cách riêng thật tự nhiên và cuốn hút.'
      },
      {
        tag: 'Kỷ niệm 04 • Giấc Mơ Đêm 24/12',
        title: 'Ngọt Ngào & An Nhiên',
        wish: 'Gửi đến cậu thật nhiều niềm vui nhỏ bé nhưng ấm lòng — ăn ngon, ngủ yên và luôn được yêu thương thật nhiều.'
      },
      {
        tag: 'Kỷ niệm 05 • Chuông Vàng Hạnh Phúc',
        title: 'Tươi Tắn & Đầy Năng Lượng',
        wish: 'Cảm ơn boo cute vì luôn mang lại nguồn năng lượng ấm áp cho mọi người xung quanh. Merry Christmas 24/12!'
      }
    ],

    // Lá thư gốc giữ nguyên ý nghĩa, chỉnh xưng hô thân mật sang "boo cute"
    letter: {
      kicker: 'CHRISTMAS EVE • 24/12',
      heading: 'Giáng Sinh An Lành Nhé',
      salutation: 'Gửi boo cute,',
      paragraphs: [
        'Một mùa Giáng Sinh nữa lại về rồi! Giữa không khí se lạnh của đêm 24/12, chúc boo cute luôn thật ấm áp, bình an và có một buổi tối thật trọn vẹn, ngọt ngào bên những người thương yêu.',
        'Mong rằng ánh sáng từ cây thông dệt bằng chính tên của Bùi Thị Hương Giang sẽ mang đến thật nhiều may mắn: mọi điều chưa trọn vẹn của năm cũ hãy để tuyết phủ qua nhẹ nhàng, để nhường chỗ cho thật nhiều niềm vui mới, sức khỏe dồi dào và những khoảnh khắc khiến cậu luôn mỉm cười thật tươi.',
        'Merry Christmas! Chúc cô gái tháng 12 lúc nào cũng rạng rỡ, tự tin và hạnh phúc nhé!'
      ],
      signature: 'Gửi boo cute nhân đêm Noel 24/12',
      scratchPrompt: 'boo cute thử cào lớp tuyết này xem nhé!',
      secretTitle: 'Điều ước đêm Noel giấu kín',
      secretWish: 'Chúc cho tất cả những mong ước thầm lặng nhất trong lòng boo cute đều sớm hóa thành hiện thực trong năm mới sắp tới!'
    },

    santaWishes: [
      'Ông già Noel gửi boo cute: Chúc mùa đông này luôn ấm áp từ trong tim đến ngoài tay!',
      'Quà bất ngờ 24/12: Năm mới sắp tới chúc cậu vạn sự hanh thông, gặp toàn điều dễ thương!',
      'Bông tuyết may mắn: Mọi nỗi buồn năm cũ để tuyết phủ lấp, chỉ giữ lại niềm vui thôi nhé!',
      'Quà từ Bắc Cực: Chúc boo cute luôn tự tin, rạng rỡ và được yêu thương thật nhiều!'
    ]
  };

  // Tạo chính xác 16 dòng tên cho "Bùi Thị Hương Giang" (bỏ dòng kết thúc bằng dấu cách)
  function buildPyramidLines(fullName) {
    const lines = [];
    for (let i = 1; i <= fullName.length; i++) {
      const sub = fullName.slice(0, i);
      if (sub.endsWith(' ')) continue;
      lines.push(sub);
    }
    return lines;
  }

  // 5 Bảng Màu Cao Cấp (Luxury Champagne, Arctic Aurora, Royal Noel, Rose Winter, Frozen Diamond)
  const PALETTES = {
    champagne: {
      id: 'champagne',
      label: 'Champagne Gold',
      skyTop: '#050914',
      skyMid: '#080F1C',
      skyLow: '#101D32',
      horizon: '#192C45',
      mountainFar: '#0d192b',
      mountainMid: '#122238',
      mountainNear: '#172b44',
      forestDark: '#071816',
      forestMid: '#0B2B24',
      foliageDark: '#0B2B24',
      foliageMid: '#123C32',
      foliageRim: 'rgba(229, 192, 120, 0.30)',
      accent: '#E5C078',
      softAccent: '#F3D69B',
      ivory: '#F7F0E2',
      snow: '#F4F8FF',
      glow: 'rgba(229, 192, 120, 0.55)',
      aurora1: 'rgba(229, 192, 120, 0.11)',
      aurora2: 'rgba(174, 220, 255, 0.09)',
      lights: ['#F3D69B', '#F7F0E2', '#842D3C', '#123C32'],
      giftMain: '#842D3C',
      giftRibbon: '#E5C078'
    },
    aurora: {
      id: 'aurora',
      label: 'Arctic Aurora',
      skyTop: '#040914',
      skyMid: '#071524',
      skyLow: '#0D2638',
      horizon: '#163B4D',
      mountainFar: '#0a1c29',
      mountainMid: '#102938',
      mountainNear: '#163547',
      forestDark: '#061a1e',
      forestMid: '#0c2f34',
      foliageDark: '#08252b',
      foliageMid: '#103e47',
      foliageRim: 'rgba(130, 235, 220, 0.32)',
      accent: '#86E8DA',
      softAccent: '#C9F7F0',
      ivory: '#F0FBF9',
      snow: '#F4F8FF',
      glow: 'rgba(134, 232, 218, 0.52)',
      aurora1: 'rgba(110, 232, 212, 0.18)',
      aurora2: 'rgba(164, 146, 238, 0.15)',
      lights: ['#86E8DA', '#C8B8FF', '#AEDCFF', '#F4F8FF'],
      giftMain: '#3D4C8A',
      giftRibbon: '#C9F7F0'
    },
    royal: {
      id: 'royal',
      label: 'Royal Noel',
      skyTop: '#070812',
      skyMid: '#110E1A',
      skyLow: '#1E1522',
      horizon: '#2C1E2B',
      mountainFar: '#16111c',
      mountainMid: '#1f1726',
      mountainNear: '#271d2f',
      forestDark: '#091f17',
      forestMid: '#103326',
      foliageDark: '#0B2B20',
      foliageMid: '#134230',
      foliageRim: 'rgba(229, 192, 120, 0.34)',
      accent: '#E5C078',
      softAccent: '#F3D69B',
      ivory: '#F7F0E2',
      snow: '#F4F8FF',
      glow: 'rgba(229, 192, 120, 0.56)',
      aurora1: 'rgba(132, 45, 60, 0.18)',
      aurora2: 'rgba(229, 192, 120, 0.12)',
      lights: ['#E5C078', '#A8384A', '#1E5B45', '#F7F0E2'],
      giftMain: '#842D3C',
      giftRibbon: '#F3D69B'
    },
    rose: {
      id: 'rose',
      label: 'Rose Winter',
      skyTop: '#090712',
      skyMid: '#140E1F',
      skyLow: '#23172C',
      horizon: '#35223B',
      mountainFar: '#181124',
      mountainMid: '#231832',
      mountainNear: '#2d1f3e',
      forestDark: '#161020',
      forestMid: '#261a32',
      foliageDark: '#1f1529',
      foliageMid: '#332240',
      foliageRim: 'rgba(232, 180, 173, 0.34)',
      accent: '#E8B4AD',
      softAccent: '#F7D7D2',
      ivory: '#FCF4F2',
      snow: '#F9F4F7',
      glow: 'rgba(232, 180, 173, 0.55)',
      aurora1: 'rgba(232, 180, 173, 0.17)',
      aurora2: 'rgba(182, 148, 224, 0.14)',
      lights: ['#E8B4AD', '#F7D7D2', '#F3D69B', '#F9F4F7'],
      giftMain: '#9B4657',
      giftRibbon: '#F7D7D2'
    },
    diamond: {
      id: 'diamond',
      label: 'Frozen Diamond',
      skyTop: '#040914',
      skyMid: '#091529',
      skyLow: '#112542',
      horizon: '#1C395E',
      mountainFar: '#0c1c33',
      mountainMid: '#122845',
      mountainNear: '#193558',
      forestDark: '#071728',
      forestMid: '#0e2842',
      foliageDark: '#0b2238',
      foliageMid: '#143757',
      foliageRim: 'rgba(174, 220, 255, 0.36)',
      accent: '#AEDCFF',
      softAccent: '#DCEFFF',
      ivory: '#F4F8FF',
      snow: '#FFFFFF',
      glow: 'rgba(174, 220, 255, 0.56)',
      aurora1: 'rgba(174, 220, 255, 0.16)',
      aurora2: 'rgba(244, 248, 255, 0.10)',
      lights: ['#AEDCFF', '#FFFFFF', '#7FBEEB', '#DCEFFF'],
      giftMain: '#284C78',
      giftRibbon: '#DCEFFF'
    }
  };

  // Ánh xạ bảng màu tự động theo 4 chế độ (chỉ áp dụng khi người dùng bật Auto Palette)
  const MODE_DEFAULT_PALETTE = {
    pyramid: 'champagne',
    tree: 'aurora',
    heart: 'rose',
    galaxy: 'diamond'
  };

  // Phát hiện mức hiệu năng Adaptive Quality (HIGH / MEDIUM / LOW)
  function detectInitialQuality() {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return 'low';
    const mem = navigator.deviceMemory || 4;
    const cores = navigator.hardwareConcurrency || 4;
    const isSmall = Math.min(window.innerWidth, window.innerHeight) < 420;
    if (mem <= 2 || cores <= 2) return 'low';
    if (isSmall || mem <= 4) return 'medium';
    return 'high';
  }

  window.ENCHANTED_CONFIG = {
    PERSONALIZATION,
    PYRAMID_LINES: buildPyramidLines(PERSONALIZATION.fullName),
    PALETTES,
    MODE_DEFAULT_PALETTE,
    detectInitialQuality
  };
})();
