import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Sparkles,
  CalendarDays,
  Volume2,
  VolumeX,
  Gift,
  Flame,
  RefreshCw,
  X,
  Clock,
  Lightbulb,
  Compass,
  Info,
} from 'lucide-react';
import './Tet2027Widget.css';

/* ============================================================================
   1. CONFIG & DATA
   Cấu hình nhạc Tết, mốc đếm ngược (+07:00), lịch trình Đinh Mùi 2027 & quẻ lộc
   ============================================================================ */

/**
 * Dán link file nhạc Tết (.mp3) của bạn vào biến này.
 * Ví dụ: const CUSTOM_MUSIC_URL = "https://example.com/nhac-xuan.mp3";
 * Nếu để trống "", widget sẽ tự phát giai điệu mùa xuân Ngũ Cung bằng Web Audio API.
 */
const CUSTOM_MUSIC_URL = '';

const SOLAR_NEW_YEAR_TARGET = '2027-01-01T00:00:00+07:00';
const LUNAR_NEW_YEAR_TARGET = '2027-02-06T00:00:00+07:00';

type EffectType =
  | 'sparkle'
  | 'clean_sparkle'
  | 'lantern'
  | 'carp_lantern'
  | 'petal_soft'
  | 'blossom_rain'
  | 'banh_chung'
  | 'gold_fruit_sparkle'
  | 'fireworks'
  | 'lucky_money_rain'
  | 'lucky_flowers'
  | 'calligraphy_fireworks'
  | 'fortune_gold';

type DayPhase = 'before' | 'during';

interface TetDayItem {
  id: string;
  dateStr: string; // YYYY-MM-DD (Vietnam timezone)
  solarLabel: string;
  weekdayLabel: string;
  lunarLabel: string;
  title: string;
  shortDesc: string;
  customDetail: string;
  prepTip: string;
  icon: string;
  phase: DayPhase;
  effect: EffectType;
  effectLabel: string;
  isEveNote?: boolean;
}

const TET_2027_SCHEDULE: TetDayItem[] = [
  {
    id: '20-chap',
    dateStr: '2027-01-27',
    solarLabel: '27/01/2027',
    weekdayLabel: 'Thứ Tư',
    lunarLabel: '20 tháng Chạp',
    title: 'Sắm đồ khô, bánh mứt Tết',
    shortDesc: 'Chuẩn bị măng khô, miến, nấm hương, trà và bánh mứt tiếp khách.',
    customDetail:
      'Bước khởi đầu rộn ràng của tuần giáp Tết: các gia đình lên danh sách thực phẩm khô, hạt dưa, trà sen và mứt Tết truyền thống để tránh cập rập những ngày sát Giao thừa.',
    prepTip: 'Nên ưu tiên đồ khô đóng gói rõ nguồn gốc, chia sẵn theo nhóm mâm cỗ và khay tiếp khách.',
    icon: '✨',
    phase: 'before',
    effect: 'sparkle',
    effectLabel: 'Ánh sao lấp lánh ✨',
  },
  {
    id: '21-chap',
    dateStr: '2027-01-28',
    solarLabel: '28/01/2027',
    weekdayLabel: 'Thứ Năm',
    lunarLabel: '21 tháng Chạp',
    title: 'Tổng vệ sinh, dọn dẹp nhà cửa',
    shortDesc: 'Quét dọn phòng khách, gian bếp, giặt giũ rèm cửa đón vận khí mới.',
    customDetail:
      'Theo quan niệm dân gian, dọn sạch bụi bặm năm cũ giúp không gian quang đãng, xua đi điều không may và sẵn sàng đón tài lộc năm Đinh Mùi 2027.',
    prepTip: 'Phân loại gọn góc làm việc và tài liệu giấy tờ quan trọng trước khi lau dọn nội thất.',
    icon: '🧹',
    phase: 'before',
    effect: 'clean_sparkle',
    effectLabel: 'Sạch sẽ & Lấp lánh 🧹✨',
  },
  {
    id: '22-chap',
    dateStr: '2027-01-29',
    solarLabel: '29/01/2027',
    weekdayLabel: 'Thứ Sáu',
    lunarLabel: '22 tháng Chạp',
    title: 'Chuẩn bị lễ vật Ông Công Ông Táo',
    shortDesc: 'Sắm mũ áo Táo Quân, hoa cúc vàng, trầu cau và cá chép đỏ.',
    customDetail:
      'Ngày 22 Chạp thường được dành để sắm sửa trước bộ đồ cúng Táo Quân, kiểm tra hương đèn và chọn cá chép khỏe mạnh chuẩn bị cho lễ tiễn Táo chầu trời.',
    prepTip: 'Chọn cá chép đỏ tươi bơi khỏe, đựng trong chậu nước sạch thoáng khí trước giờ cúng.',
    icon: '🏮',
    phase: 'before',
    effect: 'lantern',
    effectLabel: 'Đèn lồng ấm áp 🏮',
  },
  {
    id: '23-chap',
    dateStr: '2027-01-30',
    solarLabel: '30/01/2027',
    weekdayLabel: 'Thứ Bảy',
    lunarLabel: '23 tháng Chạp',
    title: 'Cúng Ông Công Ông Táo & thả cá chép',
    shortDesc: 'Làm lễ tiễn Táo Quân về trời, phóng sinh cá chép nhẹ nhàng.',
    customDetail:
      'Nghi lễ thiêng liêng trước trưa 23 tháng Chạp để Táo Quân báo cáo chuyện bếp núc bình an cả năm, sau đó mang cá chép ra sông hồ thả nhẹ tay.',
    prepTip: 'Nghiêng miệng túi sát mặt nước để cá tự bơi ra; không thả kèm túi nilon ra sông hồ.',
    icon: '🐟',
    phase: 'before',
    effect: 'carp_lantern',
    effectLabel: 'Cá chép & Đèn lồng bay lên trời 🐟🏮',
  },
  {
    id: '24-chap',
    dateStr: '2027-01-31',
    solarLabel: '31/01/2027',
    weekdayLabel: 'Chủ Nhật',
    lunarLabel: '24 tháng Chạp',
    title: 'Lễ Tảo Mộ / Chạp Mả',
    shortDesc: 'Con cháu sum vầy sửa sang phần mộ gia tiên, mời tổ tiên về ăn Tết.',
    customDetail:
      'Dịp bày tỏ lòng hiếu kính uống nước nhớ nguồn: gia đình cùng dọn cỏ, đắp đất mới, thắp hương hoa tươi kính mời ông bà tổ tiên về sum họp dịp Tết.',
    prepTip: 'Chuẩn bị hoa tươi, nhang đèn và áo khoác nhẹ khi đi tảo mộ buổi sáng sớm.',
    icon: '🌸',
    phase: 'before',
    effect: 'petal_soft',
    effectLabel: 'Cánh hoa rơi dịu nhẹ 🌸',
  },
  {
    id: '25-chap',
    dateStr: '2027-02-01',
    solarLabel: '01/02/2027',
    weekdayLabel: 'Thứ Hai',
    lunarLabel: '25 tháng Chạp',
    title: 'Đi chợ hoa, mua mai đào & trang trí nhà',
    shortDesc: 'Chọn cành đào phai, cây mai vàng, quất cảnh và treo câu đối đỏ.',
    customDetail:
      'Phố phường rực rỡ sắc xuân nhất vào ngày 25 Chạp. Một chậu mai vàng phương Nam hay cành đào bích miền Bắc mang hơi thở Tết tràn ngập gian nhà.',
    prepTip: 'Chọn cành có cả hoa nở lẫn nhiều nụ mập để hoa bung đều đúng ba ngày Tết.',
    icon: '🌼',
    phase: 'before',
    effect: 'blossom_rain',
    effectLabel: 'Mưa hoa mai vàng & đào hồng 🌼🌸',
  },
  {
    id: '26-chap',
    dateStr: '2027-02-02',
    solarLabel: '02/02/2027',
    weekdayLabel: 'Thứ Ba',
    lunarLabel: '26 tháng Chạp',
    title: 'Chuẩn bị lá dong, đãi đỗ gói bánh chưng',
    shortDesc: 'Rửa lá dong xanh, ngâm nếp cái hoa vàng, ướp thịt ba chỉ tiêu thơm.',
    customDetail:
      'Không khí quây quần bên mâm lá dong, rổ nếp trắng và đỗ xanh chín bùi là ký ức ấm áp nhất trước thềm năm mới của mọi thế hệ.',
    prepTip: 'Lau khô từng tàu lá dong và tước bớt sống lá cứng để gói bánh vuông vắn không rách.',
    icon: '🌿',
    phase: 'before',
    effect: 'banh_chung',
    effectLabel: 'Lá dong xanh & Bánh chưng 🌿🟩',
  },
  {
    id: '27-chap',
    dateStr: '2027-02-03',
    solarLabel: '03/02/2027',
    weekdayLabel: 'Thứ Tư',
    lunarLabel: '27 tháng Chạp',
    title: 'Gói & luộc bánh chưng / bánh tét đón Tết',
    shortDesc: 'Nổi lửa canh nồi bánh suốt đêm, vớt bánh ép ráo thơm mùi lá mới.',
    customDetail:
      'Bếp lửa hồng rực suốt 8–10 tiếng luộc bánh chưng, bánh tét giúp gắn kết các thành viên cùng trò chuyện ôn lại kỷ niệm một năm đã qua.',
    prepTip: 'Châm sẵn nước sôi khi tiếp nước vào nồi để bánh chín dền đều và giữ màu xanh vỏ lá.',
    icon: '🟩',
    phase: 'before',
    effect: 'banh_chung',
    effectLabel: 'Lá xanh & Bánh chưng Tết 🌿🟩',
  },
  {
    id: '28-chap',
    dateStr: '2027-02-04',
    solarLabel: '04/02/2027',
    weekdayLabel: 'Thứ Năm',
    lunarLabel: '28 tháng Chạp',
    title: 'Bao sái bàn thờ & bày mâm ngũ quả',
    shortDesc: 'Lau dọn ban thờ bằng nước ngũ vị thơm, sắp xếp mâm ngũ quả trang nghiêm.',
    customDetail:
      'Ngày 28 Chạp hoàn tất khâu chỉnh trang không gian thờ tự, bày trí năm thức quả tươi tượng trưng ngũ hành sinh sôi và bình an cho gia đạo.',
    prepTip: 'Dùng khăn sạch riêng và nước ấm pha gừng hoặc thảo mộc để bao sái đồ thờ cẩn trọng.',
    icon: '🍊',
    phase: 'before',
    effect: 'gold_fruit_sparkle',
    effectLabel: 'Ánh vàng trang nghiêm ✨🍊',
  },
  {
    id: '29-tet',
    dateStr: '2027-02-05',
    solarLabel: '05/02/2027',
    weekdayLabel: 'Thứ Sáu',
    lunarLabel: '29 Tết (Giao Thừa)',
    title: 'Cúng Tất Niên & Đón Giao Thừa',
    shortDesc: 'Tháng Chạp Đinh Mùi thiếu 30 Tết — tối 29 là đêm Giao Thừa thiêng liêng!',
    customDetail:
      'Lưu ý đặc biệt của năm Đinh Mùi 2027: tháng Chạp chỉ có 29 ngày (không có 30 Tết). Gia đình sum họp ăn cơm Tất Niên, chuẩn bị lễ Trừ Tịch tiễn năm cũ Bính Ngọ và đón thời khắc Giao Thừa Đinh Mùi.',
    prepTip: 'Hoàn tất lễ Tất Niên trong chiều 29 Tết và chuẩn bị trà bánh đón khoảnh khắc 00:00.',
    icon: '🎆',
    phase: 'before',
    effect: 'fireworks',
    effectLabel: 'Pháo hoa Giao Thừa đa sắc 🎆',
    isEveNote: true,
  },
  {
    id: 'mung-1',
    dateStr: '2027-02-06',
    solarLabel: '06/02/2027',
    weekdayLabel: 'Thứ Bảy',
    lunarLabel: 'Mùng 1 Tết',
    title: 'Mùng 1 Tết Cha – Xông đất, chúc Tết, lì xì',
    shortDesc: 'Khởi đầu năm Đinh Mùi: chúc thọ ông bà, đón khách xông đất, mừng tuổi đỏ thắm.',
    customDetail:
      'Sáng Mùng 1 cả nhà mặc áo dài hoặc trang phục tươi sáng, dâng hương Tân Niên, chúc thọ đấng sinh thành và trao nhau những phong bao lì xì may mắn.',
    prepTip: 'Chuẩn bị sẵn phong bao lì xì tiền mới và những lời chúc đầu năm nhẹ nhàng, vui vẻ.',
    icon: '🧧',
    phase: 'during',
    effect: 'lucky_money_rain',
    effectLabel: 'Mưa bao lì xì & Đồng xu vàng 🧧🪙',
  },
  {
    id: 'mung-2',
    dateStr: '2027-02-07',
    solarLabel: '07/02/2027',
    weekdayLabel: 'Chủ Nhật',
    lunarLabel: 'Mùng 2 Tết',
    title: 'Mùng 2 Tết Mẹ – Thăm chúc bên ngoại',
    shortDesc: 'Thăm hỏi gia đình bên ngoại, gắn kết tình thân hai họ.',
    customDetail:
      'Tiếp nối truyền thống "Mùng 1 Tết cha, Mùng 2 Tết mẹ", con cháu mang quà biếu Tết sang chúc sức khỏe ông bà ngoại và sum vầy đầu xuân.',
    prepTip: 'Mang theo giỏ quà sức khỏe hoặc đặc sản địa phương trang nhã biếu người thân.',
    icon: '💐',
    phase: 'during',
    effect: 'lucky_flowers',
    effectLabel: 'Lì xì & Hoa xuân rực rỡ 💐🧧',
  },
  {
    id: 'mung-3',
    dateStr: '2027-02-08',
    solarLabel: '08/02/2027',
    weekdayLabel: 'Thứ Hai',
    lunarLabel: 'Mùng 3 Tết',
    title: 'Mùng 3 Tết Thầy & Lễ Hóa Vàng',
    shortDesc: 'Thăm hỏi tri ân thầy cô giáo và làm lễ hóa vàng tạ ơn tổ tiên.',
    customDetail:
      'Ngày tôn sư trọng đạo truyền thống của người Việt. Các gia đình cũng thực hiện lễ tạ và hóa vàng tiễn gia tiên sau ba ngày Tết sum vầy.',
    prepTip: 'Đặt lịch thăm thầy cô gọn nhẹ và đảm bảo an toàn phòng cháy khi hóa vàng mã.',
    icon: '🌸',
    phase: 'during',
    effect: 'petal_soft',
    effectLabel: 'Cánh hoa đào rơi an yên 🌸',
  },
  {
    id: 'mung-4',
    dateStr: '2027-02-09',
    solarLabel: '09/02/2027',
    weekdayLabel: 'Thứ Ba',
    lunarLabel: 'Mùng 4 Tết',
    title: 'Du xuân vãn cảnh & Chúc Tết bạn bè',
    shortDesc: 'Dạo phố xuân, thăm chùa đầu năm cầu bình an, gặp mặt tri kỷ.',
    customDetail:
      'Không khí xuân thư thái để cùng gia đình đi lễ chùa cầu bình an, tham quan hội xuân hoặc hội ngộ bạn bè thân hữu.',
    prepTip: 'Chọn khung giờ sáng sớm để du xuân thoáng đãng và tránh kẹt xe khu vực lễ hội.',
    icon: '✨',
    phase: 'during',
    effect: 'calligraphy_fireworks',
    effectLabel: 'Hoa xuân & Pháo chúc mừng 🌸🎆',
  },
  {
    id: 'mung-5',
    dateStr: '2027-02-10',
    solarLabel: '10/02/2027',
    weekdayLabel: 'Thứ Tư',
    lunarLabel: 'Mùng 5 Tết',
    title: 'Khai bút đầu năm & Lễ Hạ Nêu',
    shortDesc: 'Viết những dòng chữ khai xuân, đặt mục tiêu học tập và công việc mới.',
    customDetail:
      'Nghi thức Khai bút đầu năm tượng trưng cho tinh thần hiếu học, minh mẫn và khát vọng khởi đầu thuận lợi cho cả năm Đinh Mùi.',
    prepTip: 'Viết ra 3 mục tiêu trọng tâm của năm 2027 và chọn ngày đẹp khai trương công việc.',
    icon: '✍️',
    phase: 'during',
    effect: 'calligraphy_fireworks',
    effectLabel: 'Khai bút & Pháo hoa chúc mừng ✍️🎆',
  },
  {
    id: 'mung-10',
    dateStr: '2027-02-15',
    solarLabel: '15/02/2027',
    weekdayLabel: 'Thứ Hai',
    lunarLabel: 'Mùng 10 Tết (Vía Thần Tài)',
    title: 'Ngày Vía Thần Tài – Rước lộc khai xuân',
    shortDesc: 'Cầu công việc hanh thông, kinh doanh phát đạt, tài lộc sung túc cả năm.',
    customDetail:
      'Ngày Vía Thần Tài đầu năm Đinh Mùi: nhiều người chọn dọn lại ban Thần Tài, bày lễ cá lóc nướng hoặc bộ tam sên và cầu may mắn tài chính suốt 12 tháng.',
    prepTip: 'Lập kế hoạch tiết kiệm và đầu tư kỷ luật trong năm mới là "lộc Thần Tài" bền vững nhất.',
    icon: '🪙',
    phase: 'during',
    effect: 'fortune_gold',
    effectLabel: 'Đồng xu vàng & Ánh kim lấp lánh 🪙✨',
  },
];

interface LuckyFortune {
  code: string;
  tier: string;
  title: string;
  blessing: string;
  advice: string;
}

const DINH_MUI_FORTUNES: LuckyFortune[] = [
  {
    code: 'Quẻ Số 01 • Thượng Thượng',
    tier: 'Đại Cát',
    title: 'Ngọc Dương Khai Xuân',
    blessing: 'Năm Đinh Mùi 2027 vạn sự hanh thông, quý nhân phù trợ đúng lúc, công việc nhẹ nhàng mà thành tựu rực rỡ.',
    advice: 'Hãy mạnh dạn khởi động dự án bạn ấp ủ từ quý I; sự kiên trì sẽ sinh trái ngọt.',
  },
  {
    code: 'Quẻ Số 02 • Thượng Cát',
    tier: 'Phú Quý',
    title: 'Kim Mai Đón Lộc',
    blessing: 'Tài chính năm mới vững vàng như cây mai bám rễ sâu, tiền bạc đến từ chính năng lực và sự uy tín.',
    advice: 'Giữ thói quen chi tiêu minh bạch và tích lũy đều mỗi tháng.',
  },
  {
    code: 'Quẻ Số 03 • Đại An',
    tier: 'Bình An',
    title: 'Gia Đạo Hòa Viên',
    blessing: 'Trong ấm ngoài êm, người thân khỏe mạnh an vui, mỗi bữa cơm sum họp đều ngập tràn tiếng cười.',
    advice: 'Dành thêm những cuộc gọi hỏi thăm và cuối tuần bên gia đình.',
  },
  {
    code: 'Quẻ Số 04 • Thượng Cát',
    tier: 'Công Danh',
    title: 'Văn Tinh Chiếu Sáng',
    blessing: 'Trí tuệ sáng suốt, học hành thi cử thuận buồm xuôi gió, năng lực chuyên môn được đồng nghiệp và cấp trên ghi nhận.',
    advice: 'Ghi chép ngắn mỗi ngày và học thêm một kỹ năng mới trong 90 ngày đầu năm.',
  },
  {
    code: 'Quẻ Số 05 • Trung Thượng',
    tier: 'Nhân Duyên',
    title: 'Đào Hoa Gặp Tri Kỷ',
    blessing: 'Mối quan hệ xung quanh thêm chân thành cởi mở; người độc thân dễ gặp người đồng điệu, người có đôi thêm gắn kết.',
    advice: 'Lắng nghe nhiều hơn và trao lời cảm ơn chân thành tới những người bên cạnh.',
  },
  {
    code: 'Quẻ Số 06 • Đại Cát',
    tier: 'Thịnh Vượng',
    title: 'Thuận Phong Dương Buồm',
    blessing: 'Gió xuân đẩy thuyền đi xa, các kế hoạch hợp tác, kinh doanh hoặc chuyển mình sự nghiệp đều gặp thời điểm thuận lợi.',
    advice: 'Chuẩn bị kỹ hồ sơ và phương án dự phòng trước mỗi bước tiến lớn.',
  },
  {
    code: 'Quẻ Số 07 • Trường Thọ',
    tier: 'Sức Khỏe',
    title: 'Xuân Tùng Vững Chãi',
    blessing: 'Thân tâm an lạc, giấc ngủ ngon và nguồn năng lượng dồi dào giúp bạn cân bằng tuyệt vời giữa làm việc và nghỉ ngơi.',
    advice: 'Duy trì đi bộ 20 phút mỗi ngày và uống đủ nước ấm vào buổi sáng.',
  },
  {
    code: 'Quẻ Số 08 • Cát Tường',
    tier: 'Hanh Thông',
    title: 'Cá Chép Vượt Vũ Môn',
    blessing: 'Những nút thắt tồn đọng từ năm cũ dần được tháo gỡ êm đẹp, mở ra chương mới tự tin và chủ động hơn.',
    advice: 'Giải quyết dứt điểm một việc quan trọng ngay trong tháng Giêng.',
  },
];

/* ============================================================================
   2. COUNTDOWN ENGINE
   Tính thời gian thực theo múi giờ Việt Nam (+07:00) với tabular-nums
   ============================================================================ */

interface CountdownSnapshot {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  arrived: boolean;
}

function getCountdownSnapshot(targetIso: string, nowMs: number): CountdownSnapshot {
  const targetMs = Date.parse(targetIso);
  const diff = Math.max(0, targetMs - nowMs);
  if (diff <= 0) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { totalMs: diff, days, hours, minutes, seconds, arrived: false };
}

function getVietnamTodayDateString(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const vnNow = new Date(Date.now() + 7 * 3600 * 1000);
    return vnNow.toISOString().slice(0, 10);
  }
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/* ============================================================================
   3. CANVAS FX ENGINE
   Một <canvas> phủ nền 60fps: cánh hoa mai/đào nền + hiệu ứng riêng từng ngày
   ============================================================================ */

interface AmbientPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  swayPhase: number;
  swayAmp: number;
  kind: 'mai' | 'dao';
  alpha: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  alpha: number;
  decay: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  kind: 'dot' | 'emoji' | 'spark';
  color?: string;
  emoji?: string;
}

/* ============================================================================
   4. AUDIO ENGINE
   Phát file MP3 nếu CUSTOM_MUSIC_URL có giá trị, hoặc tự tổng hợp nhạc Ngũ Cung
   ============================================================================ */

// Thang âm Ngũ Cung Việt Nam / Mùa xuân: C5, D5, E5, G5, A5, C6, D6
const SPRING_PENTATONIC_MELODY: Array<{ freq: number; dur: number; bass?: number }> = [
  { freq: 523.25, dur: 0.42, bass: 130.81 }, // C5
  { freq: 587.33, dur: 0.42 },               // D5
  { freq: 659.25, dur: 0.42 },               // E5
  { freq: 783.99, dur: 0.68, bass: 196.0 },  // G5
  { freq: 659.25, dur: 0.38 },               // E5
  { freq: 880.0, dur: 0.62, bass: 220.0 },   // A5
  { freq: 783.99, dur: 0.8, bass: 196.0 },   // G5

  { freq: 1046.5, dur: 0.45, bass: 261.63 }, // C6
  { freq: 880.0, dur: 0.42 },                // A5
  { freq: 783.99, dur: 0.42 },               // G5
  { freq: 659.25, dur: 0.65, bass: 164.81 }, // E5
  { freq: 587.33, dur: 0.4 },                // D5
  { freq: 659.25, dur: 0.4 },                // E5
  { freq: 523.25, dur: 0.9, bass: 130.81 },  // C5
];

/* ============================================================================
   5. MAIN REACT COMPONENT
   ============================================================================ */

export const Tet2027Widget: React.FC = () => {
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ambientPetalsRef = useRef<AmbientPetal[]>([]);
  const burstParticlesRef = useRef<BurstParticle[]>([]);
  const canvasSizeRef = useRef<{ width: number; height: number }>({ width: 900, height: 760 });
  const fireworksAutoTriggeredRef = useRef<{ solar: boolean; lunar: boolean }>({
    solar: false,
    lunar: false,
  });

  // Audio refs
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const melodyTimerRef = useRef<number | null>(null);
  const melodyIndexRef = useRef<number>(0);

  // Vietnam Today detection
  const todayVnDate = useMemo(() => getVietnamTodayDateString(), []);
  const todayMatch = useMemo(
    () => TET_2027_SCHEDULE.find((item) => item.dateStr === todayVnDate) || null,
    [todayVnDate]
  );

  // Component States
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [filterPhase, setFilterPhase] = useState<'all' | DayPhase>('all');
  const [activeDayId, setActiveDayId] = useState<string>(
    () => todayMatch?.id || TET_2027_SCHEDULE[0].id
  );
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const [musicLabel, setMusicLabel] = useState<string>('Bật nhạc Tết');
  const [fortuneModalOpen, setFortuneModalOpen] = useState<boolean>(false);
  const [currentFortuneIdx, setCurrentFortuneIdx] = useState<number>(() =>
    Math.floor(Math.random() * DINH_MUI_FORTUNES.length)
  );
  const [lastFxFeedback, setLastFxFeedback] = useState<string | null>(null);

  const activeDay = useMemo(
    () => TET_2027_SCHEDULE.find((d) => d.id === activeDayId) || TET_2027_SCHEDULE[0],
    [activeDayId]
  );

  const filteredDays = useMemo(() => {
    if (filterPhase === 'all') return TET_2027_SCHEDULE;
    return TET_2027_SCHEDULE.filter((d) => d.phase === filterPhase);
  }, [filterPhase]);

  const solarCountdown = useMemo(
    () => getCountdownSnapshot(SOLAR_NEW_YEAR_TARGET, nowMs),
    [nowMs]
  );
  const lunarCountdown = useMemo(
    () => getCountdownSnapshot(LUNAR_NEW_YEAR_TARGET, nowMs),
    [nowMs]
  );

  // --- Trigger Canvas Burst Effects ---
  const spawnEffectOnCanvas = useCallback((effect: EffectType) => {
    const { width, height } = canvasSizeRef.current;
    if (width <= 0 || height <= 0) return;

    const list = burstParticlesRef.current;
    // Cap burst buffer cleanly to guarantee 60fps
    if (list.length > 260) {
      list.splice(0, list.length - 200);
    }

    const pushFireworkShell = (cx: number, cy: number, count = 42) => {
      const palette = ['#fcd34d', '#fb7185', '#f97316', '#34d399', '#60a5fa', '#fef08a'];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 2.0 + Math.random() * 5.2;
        list.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          gravity: 0.085,
          drag: 0.975,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.01,
          size: 2.2 + Math.random() * 2.8,
          rotation: 0,
          rotSpeed: 0,
          kind: 'spark',
          color: palette[i % palette.length],
        });
      }
    };

    const pushEmojis = (
      emojis: string[],
      count: number,
      direction: 'fall' | 'rise' | 'radial'
    ) => {
      for (let i = 0; i < count; i++) {
        const emoji = emojis[i % emojis.length];
        if (direction === 'rise') {
          list.push({
            x: width * (0.1 + Math.random() * 0.8),
            y: height * (0.72 + Math.random() * 0.25),
            vx: (Math.random() - 0.5) * 1.4,
            vy: -(1.9 + Math.random() * 2.6),
            gravity: -0.02, // bay ngược lên trời
            drag: 0.992,
            alpha: 0.98,
            decay: 0.0055 + Math.random() * 0.004,
            size: 18 + Math.random() * 12,
            rotation: (Math.random() - 0.5) * 0.4,
            rotSpeed: (Math.random() - 0.5) * 0.025,
            kind: 'emoji',
            emoji,
          });
        } else if (direction === 'fall') {
          list.push({
            x: width * (0.06 + Math.random() * 0.88),
            y: Math.random() * height * 0.25,
            vx: (Math.random() - 0.5) * 1.9,
            vy: 1.5 + Math.random() * 2.4,
            gravity: 0.038,
            drag: 0.99,
            alpha: 0.98,
            decay: 0.006 + Math.random() * 0.004,
            size: 18 + Math.random() * 11,
            rotation: (Math.random() - 0.5) * 0.6,
            rotSpeed: (Math.random() - 0.5) * 0.04,
            kind: 'emoji',
            emoji,
          });
        } else {
          const cx = width * (0.25 + Math.random() * 0.5);
          const cy = height * (0.28 + Math.random() * 0.3);
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.6 + Math.random() * 3.8;
          list.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            gravity: 0.06,
            drag: 0.98,
            alpha: 1,
            decay: 0.0085 + Math.random() * 0.005,
            size: 17 + Math.random() * 10,
            rotation: 0,
            rotSpeed: (Math.random() - 0.5) * 0.05,
            kind: 'emoji',
            emoji,
          });
        }
      }
    };

    switch (effect) {
      case 'fireworks':
        pushFireworkShell(width * 0.28, height * 0.28, 44);
        pushFireworkShell(width * 0.72, height * 0.26, 44);
        pushFireworkShell(width * 0.5, height * 0.2, 50);
        pushEmojis(['🎆', '🎇', '✨'], 12, 'radial');
        break;
      case 'carp_lantern':
        pushEmojis(['🐟', '🏮', '✨'], 26, 'rise');
        break;
      case 'lantern':
        pushEmojis(['🏮', '✨'], 22, 'rise');
        break;
      case 'sparkle':
        pushEmojis(['✨', '⭐'], 24, 'radial');
        pushFireworkShell(width * 0.5, height * 0.34, 24);
        break;
      case 'clean_sparkle':
        pushEmojis(['🧹', '✨'], 24, 'radial');
        break;
      case 'petal_soft':
        pushEmojis(['🌸', '🌺'], 26, 'fall');
        break;
      case 'blossom_rain':
        pushEmojis(['🌼', '🌸', '🌺'], 34, 'fall');
        break;
      case 'banh_chung':
        pushEmojis(['🌿', '🟩', '🍃'], 28, 'fall');
        break;
      case 'gold_fruit_sparkle':
        pushEmojis(['✨', '🍊', '💛'], 26, 'radial');
        break;
      case 'lucky_money_rain':
        pushEmojis(['🧧', '🪙', '✨'], 34, 'fall');
        break;
      case 'lucky_flowers':
        pushEmojis(['💐', '🧧', '🌸'], 30, 'fall');
        break;
      case 'calligraphy_fireworks':
        pushEmojis(['✍️', '🌸', '✨'], 18, 'fall');
        pushFireworkShell(width * 0.35, height * 0.28, 30);
        pushFireworkShell(width * 0.65, height * 0.28, 30);
        break;
      case 'fortune_gold':
        pushEmojis(['🪙', '✨', '💰'], 32, 'fall');
        pushFireworkShell(width * 0.5, height * 0.25, 28);
        break;
    }
  }, []);

  // --- Real-Time Dual Countdown Ticker ---
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  // Trigger celebratory fireworks automatically if either clock hits zero
  useEffect(() => {
    if (solarCountdown.arrived && !fireworksAutoTriggeredRef.current.solar) {
      fireworksAutoTriggeredRef.current.solar = true;
      spawnEffectOnCanvas('fireworks');
    }
    if (lunarCountdown.arrived && !fireworksAutoTriggeredRef.current.lunar) {
      fireworksAutoTriggeredRef.current.lunar = true;
      spawnEffectOnCanvas('fireworks');
    }
  }, [solarCountdown.arrived, lunarCountdown.arrived, spawnEffectOnCanvas]);

  // --- 60fps Canvas Loop (Ambient Petals + Burst Particles) ---
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateCanvasBounds = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(400, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      canvasSizeRef.current = { width: w, height: h };
    };

    updateCanvasBounds();

    let resizeObs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(() => updateCanvasBounds());
      resizeObs.observe(container);
    }
    window.addEventListener('resize', updateCanvasBounds);

    // Seed gentle ambient apricot (hoa mai) & peach (hoa đào) petals
    const createAmbientPetal = (startAtTop = false): AmbientPetal => {
      const { width, height } = canvasSizeRef.current;
      return {
        x: Math.random() * width,
        y: startAtTop ? -14 : Math.random() * height,
        vx: -0.35 + Math.random() * 0.75,
        vy: 0.55 + Math.random() * 0.9,
        size: 5 + Math.random() * 5.5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.03,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.35 + Math.random() * 0.65,
        kind: Math.random() > 0.45 ? 'mai' : 'dao',
        alpha: 0.35 + Math.random() * 0.4,
      };
    };

    ambientPetalsRef.current = Array.from({ length: 28 }, () => createAmbientPetal(false));

    let rafId = 0;
    const renderFrame = () => {
      const { width, height } = canvasSizeRef.current;
      ctx.clearRect(0, 0, width, height);

      // 1. Render subtle floating mai & dao petals
      const ambient = ambientPetalsRef.current;
      for (let i = 0; i < ambient.length; i++) {
        const p = ambient[i];
        p.swayPhase += 0.022;
        p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
        p.y += p.vy;
        p.rotation += p.rotSpeed;

        if (p.y > height + 20 || p.x < -30 || p.x > width + 30) {
          ambient[i] = createAmbientPetal(true);
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.kind === 'mai' ? '#fbbf24' : '#fda4af';
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.5, p.size * 0.9, p.size * 0.7, 0, p.size);
        ctx.bezierCurveTo(-p.size * 0.9, p.size * 0.7, -p.size * 0.9, -p.size * 0.5, 0, -p.size);
        ctx.fill();
        ctx.restore();
      }

      // 2. Render interactive particles & automatically garbage-collect finished ones
      const bursts = burstParticlesRef.current;
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.vx *= b.drag;
        b.vy = b.vy * b.drag + b.gravity;
        b.x += b.vx;
        b.y += b.vy;
        b.rotation += b.rotSpeed;
        b.alpha -= b.decay;

        if (
          b.alpha <= 0.02 ||
          b.y < -60 ||
          b.y > height + 60 ||
          b.x < -60 ||
          b.x > width + 60
        ) {
          bursts.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, b.alpha);
        if (b.kind === 'emoji' && b.emoji) {
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rotation);
          ctx.font = `${Math.round(b.size)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.emoji, 0, 0);
        } else {
          ctx.fillStyle = b.color || '#fcd34d';
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateCanvasBounds);
      resizeObs?.disconnect();
      burstParticlesRef.current = [];
    };
  }, []);

  // --- Audio Cleanup on Unmount ---
  const stopAllMusic = useCallback(() => {
    if (melodyTimerRef.current !== null) {
      window.clearTimeout(melodyTimerRef.current);
      melodyTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setIsMusicPlaying(false);
    setMusicLabel('Bật nhạc Tết');
  }, []);

  useEffect(() => {
    return () => {
      stopAllMusic();
    };
  }, [stopAllMusic]);

  const startWebAudioSpringMelody = useCallback(async () => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      setMusicLabel('Trình duyệt không hỗ trợ âm thanh');
      return;
    }

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.22;
    masterGain.connect(ctx.destination);

    // Gentle lowpass filter for warm music-box / dàn tranh timbre
    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 2400;
    warmFilter.connect(masterGain);

    melodyIndexRef.current = 0;

    const scheduleNextNote = () => {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
      const note =
        SPRING_PENTATONIC_MELODY[melodyIndexRef.current % SPRING_PENTATONIC_MELODY.length];
      melodyIndexRef.current += 1;

      const tNow = ctx.currentTime;

      // Primary plucked note (music box / dàn tranh blend)
      const oscMain = ctx.createOscillator();
      const oscHarm = ctx.createOscillator();
      const noteGain = ctx.createGain();

      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(note.freq, tNow);
      oscHarm.type = 'triangle';
      oscHarm.frequency.setValueAtTime(note.freq * 2, tNow);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.14, tNow);
      oscHarm.connect(harmGain);
      harmGain.connect(noteGain);
      oscMain.connect(noteGain);
      noteGain.connect(warmFilter);

      noteGain.gain.setValueAtTime(0.001, tNow);
      noteGain.gain.exponentialRampToValueAtTime(0.85, tNow + 0.025);
      noteGain.gain.exponentialRampToValueAtTime(0.001, tNow + note.dur * 1.15);

      oscMain.start(tNow);
      oscHarm.start(tNow);
      oscMain.stop(tNow + note.dur * 1.2);
      oscHarm.stop(tNow + note.dur * 1.2);

      // Soft warm bass drone on downbeats
      if (note.bass) {
        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = 'sine';
        bassOsc.frequency.setValueAtTime(note.bass, tNow);
        bassOsc.connect(bassGain);
        bassGain.connect(warmFilter);

        bassGain.gain.setValueAtTime(0.001, tNow);
        bassGain.gain.exponentialRampToValueAtTime(0.35, tNow + 0.06);
        bassGain.gain.exponentialRampToValueAtTime(0.001, tNow + 1.1);
        bassOsc.start(tNow);
        bassOsc.stop(tNow + 1.15);
      }

      melodyTimerRef.current = window.setTimeout(
        scheduleNextNote,
        Math.round(note.dur * 1000)
      );
    };

    scheduleNextNote();
    setIsMusicPlaying(true);
    setMusicLabel('Đang phát nhạc Xuân');
  }, []);

  const handleToggleMusic = async () => {
    if (isMusicPlaying) {
      stopAllMusic();
      return;
    }

    const customUrl = CUSTOM_MUSIC_URL.trim();
    if (customUrl) {
      try {
        if (!audioElRef.current || audioElRef.current.src !== customUrl) {
          const audio = new Audio(customUrl);
          audio.loop = true;
          audioElRef.current = audio;
        }
        await audioElRef.current.play();
        setIsMusicPlaying(true);
        setMusicLabel('Đang phát nhạc Tết');
        return;
      } catch {
        // Fallback gracefully to Web Audio API melody if custom file fails
      }
    }

    await startWebAudioSpringMelody();
  };

  // --- Interaction Handlers ---
  const handleSelectDay = (day: TetDayItem) => {
    setActiveDayId(day.id);
    spawnEffectOnCanvas(day.effect);
    setLastFxFeedback(`Đã kích hoạt hiệu ứng: ${day.effectLabel}`);
  };

  const handleFireworksButton = () => {
    spawnEffectOnCanvas('fireworks');
    setLastFxFeedback('Đang bắn pháo hoa chào xuân Đinh Mùi 2027!');
  };

  const handleOpenFortuneModal = () => {
    setFortuneModalOpen(true);
    spawnEffectOnCanvas('fortune_gold');
  };

  const handleDrawNewFortune = () => {
    setCurrentFortuneIdx((prev) => {
      let next = Math.floor(Math.random() * DINH_MUI_FORTUNES.length);
      if (next === prev) {
        next = (prev + 1) % DINH_MUI_FORTUNES.length;
      }
      return next;
    });
    spawnEffectOnCanvas('sparkle');
  };

  // Escape closes Fortune Modal
  useEffect(() => {
    if (!fortuneModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFortuneModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fortuneModalOpen]);

  const currentFortune = DINH_MUI_FORTUNES[currentFortuneIdx];

  return (
    <section
      id="tet-2027-widget"
      ref={containerRef}
      aria-label="Lịch Đếm Ngược Tết Đinh Mùi 2027"
    >
      {/* Subtle Silk Texture & 60fps Particle Canvas */}
      <div className="tet-silk-bg" aria-hidden="true" />
      <canvas ref={canvasRef} className="tet-canvas-layer" aria-hidden="true" />

      <div className="tet-inner space-y-7">
        {/* ================= HEADER & AUDIO + QUICK ACTION BAR ================= */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-amber-300/20">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/35 text-amber-200 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Tết Truyền Thống Việt Nam • Xuân Đinh Mùi 2027 (Múi giờ +07:00)</span>
            </div>
            <h2 className="tet-font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight tet-gold-text">
              Lịch Đếm Ngược Tết Đinh Mùi 2027
            </h2>
            <p className="text-xs sm:text-sm text-amber-100/80 max-w-2xl leading-relaxed">
              Theo dõi đồng hồ đếm ngược Tết Dương Lịch &amp; Tết Nguyên Đán, khám phá phong tục từng ngày từ 20 tháng Chạp đến Mùng 10 Vía Thần Tài.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleFireworksButton}
              className="tet-btn-gold"
            >
              <Flame className="w-4 h-4" />
              <span>Bắn pháo hoa</span>
            </button>

            <button
              type="button"
              onClick={handleOpenFortuneModal}
              className="tet-btn-glass"
            >
              <Gift className="w-4 h-4 text-amber-300" />
              <span>Hái lộc đầu xuân</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMusic}
              aria-pressed={isMusicPlaying}
              className="tet-btn-glass"
              title="Bật hoặc tắt giai điệu mùa xuân"
            >
              {isMusicPlaying ? (
                <Volume2 className="w-4 h-4 text-amber-300" />
              ) : (
                <VolumeX className="w-4 h-4 text-amber-200/75" />
              )}
              <span>{musicLabel}</span>
              <span
                className={`tet-eq ${isMusicPlaying ? 'is-playing' : ''}`}
                aria-hidden="true"
              >
                <span />
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>

        {/* ================= DUAL REAL-TIME COUNTDOWN (+07:00) ================= */}
        <div className="tet-countdown-grid">
          {/* Card 1: Tết Dương Lịch 2027 */}
          <div className="tet-glass rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <Clock className="w-3.5 h-3.5" />
                  Đếm ngược 01
                </span>
                <h3 className="tet-font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
                  Tết Dương Lịch 2027
                </h3>
                <p className="text-xs text-amber-100/75 mt-0.5">
                  Thứ Sáu, 01/01/2027 • 00:00 (GMT+7)
                </p>
              </div>
              <span className="text-2xl" aria-hidden="true">🥂</span>
            </div>

            {solarCountdown.arrived ? (
              <div className="p-4 rounded-xl bg-amber-400/20 border border-amber-300/50 text-center space-y-1">
                <p className="tet-font-display text-lg sm:text-xl font-bold tet-gold-text">
                  Chúc Mừng Năm Mới 2027! 🎉
                </p>
                <p className="text-xs text-amber-100">
                  Khởi đầu năm 2027 rực rỡ, bình an và nhiều thành tựu mới.
                </p>
              </div>
            ) : (
              <div className="tet-digits-grid" role="timer" aria-label="Đếm ngược Tết Dương Lịch 2027">
                <div className="tet-digit-box">
                  <div className="tet-font-display tet-tabular text-2xl sm:text-3xl font-extrabold text-amber-300">
                    {pad2(solarCountdown.days)}
                  </div>
                  <div className="text-[11px] text-amber-100/75 mt-0.5">Ngày</div>
                </div>
                <div className="tet-digit-box">
                  <div className="tet-font-display tet-tabular text-2xl sm:text-3xl font-extrabold text-amber-300">
                    {pad2(solarCountdown.hours)}
                  </div>
                  <div className="text-[11px] text-amber-100/75 mt-0.5">Giờ</div>
                </div>
                <div className="tet-digit-box">
                  <div className="tet-font-display tet-tabular text-2xl sm:text-3xl font-extrabold text-amber-300">
                    {pad2(solarCountdown.minutes)}
                  </div>
                  <div className="text-[11px] text-amber-100/75 mt-0.5">Phút</div>
                </div>
                <div className="tet-digit-box">
                  <div className="tet-font-display tet-tabular text-2xl sm:text-3xl font-extrabold text-rose-300">
                    {pad2(solarCountdown.seconds)}
                  </div>
                  <div className="text-[11px] text-amber-100/75 mt-0.5">Giây</div>
                </div>
              </div>
            )}
          </div>

          {/* Card 2: Tết Nguyên Đán Đinh Mùi 2027 */}
          <div className="tet-glass-strong rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  Đếm ngược 02 • Trọng đại nhất
                </span>
                <h3 className="tet-font-display text-xl sm:text-2xl font-bold tet-gold-text mt-0.5">
                  Tết Nguyên Đán Đinh Mùi 2027
                </h3>
                <p className="text-xs text-amber-100/80 mt-0.5">
                  Thứ Bảy, 06/02/2027 (Mùng 1 Tết) • Tháng Chạp thiếu 29 ngày
                </p>
              </div>
              <span className="text-2xl" aria-hidden="true">🏮</span>
            </div>

            {lunarCountdown.arrived ? (
              <div className="p-4 rounded-xl bg-amber-400/25 border border-amber-300/60 text-center space-y-1">
                <p className="tet-font-display text-lg sm:text-xl font-bold tet-gold-text">
                  Chúc Mừng Năm Mới Đinh Mùi 2027! 🎆🧧
                </p>
                <p className="text-xs text-amber-100">
                  An Khang Thịnh Vượng – Vạn Sự Như Ý – Tấn Tài Tấn Lộc!
                </p>
              </div>
            ) : (
              <div className="tet-digits-grid" role="timer" aria-label="Đếm ngược Tết Nguyên Đán 2027">
                <div className="tet-digit-box">
                  <div className="tet-font-display tet-tabular text-2xl sm:text-3xl font-extrabold text-amber-300">
                    {pad2(lunarCountdown.days)}
                  </div>
                  <div className="text-[11px] text-amber-100/80 mt-0.5">Ngày</div>
                </div>
                <div className="tet-digit-box">
                  <div className="tet-font-display tet-tabular text-2xl sm:text-3xl font-extrabold text-amber-300">
                    {pad2(lunarCountdown.hours)}
                  </div>
                  <div className="text-[11px] text-amber-100/80 mt-0.5">Giờ</div>
                </div>
                <div className="tet-digit-box">
                  <div className="tet-font-display tet-tabular text-2xl sm:text-3xl font-extrabold text-amber-300">
                    {pad2(lunarCountdown.minutes)}
                  </div>
                  <div className="text-[11px] text-amber-100/80 mt-0.5">Phút</div>
                </div>
                <div className="tet-digit-box">
                  <div className="tet-font-display tet-tabular text-2xl sm:text-3xl font-extrabold text-amber-200">
                    {pad2(lunarCountdown.seconds)}
                  </div>
                  <div className="text-[11px] text-amber-100/80 mt-0.5">Giây</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ================= SPOTLIGHT CARD ================= */}
        <div className="tet-glass-strong rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-amber-400/20 border border-amber-300/45 flex items-center justify-center text-3xl sm:text-4xl shrink-0 shadow-inner">
                {activeDay.icon}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-rose-950 text-[11px] font-extrabold">
                    {activeDay.lunarLabel}
                  </span>
                  <span className="text-xs font-semibold text-amber-200/90">
                    {activeDay.weekdayLabel}, {activeDay.solarLabel}
                  </span>
                  {activeDay.dateStr === todayVnDate && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-emerald-950 text-[11px] font-extrabold">
                      Hôm nay
                    </span>
                  )}
                  {activeDay.isEveNote && (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-500/40 border border-rose-300/50 text-rose-100 text-[11px] font-bold">
                      Tháng Chạp thiếu • Không có 30 Tết
                    </span>
                  )}
                </div>

                <h3 className="tet-font-display text-xl sm:text-2xl font-bold text-white">
                  {activeDay.title}
                </h3>
                <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed max-w-3xl">
                  {activeDay.customDetail}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSelectDay(activeDay)}
              className="tet-btn-glass text-xs shrink-0 self-start"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Chạy lại hiệu ứng ngày</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-black/20 border border-amber-300/20 flex items-start gap-2.5 text-xs text-amber-100/85">
              <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-amber-200 block mb-0.5">Mẹo chuẩn bị Tết:</span>
                <span>{activeDay.prepTip}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-black/20 border border-amber-300/20 flex items-start gap-2.5 text-xs text-amber-100/85">
              <Compass className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-amber-200 block mb-0.5">Hiệu ứng Canvas tương ứng:</span>
                <span>{lastFxFeedback || activeDay.effectLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= CALENDAR FILTER & DAY GRID ================= */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-amber-300 shrink-0" />
              <h3 className="tet-font-display text-lg sm:text-xl font-bold text-white">
                Lịch Trình Phong Tục Tết Đinh Mùi 2027
              </h3>
            </div>

            <div
              className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-black/25 border border-amber-300/25 self-start sm:self-auto"
              role="tablist"
              aria-label="Lọc lịch trình Tết"
            >
              {[
                { key: 'all' as const, label: `Tất cả (${TET_2027_SCHEDULE.length})` },
                {
                  key: 'before' as const,
                  label: `Trước Tết (${TET_2027_SCHEDULE.filter((d) => d.phase === 'before').length})`,
                },
                {
                  key: 'during' as const,
                  label: `Trong Tết (${TET_2027_SCHEDULE.filter((d) => d.phase === 'during').length})`,
                },
              ].map((tab) => {
                const active = filterPhase === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilterPhase(tab.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-amber-300 text-rose-950 shadow-sm'
                        : 'text-amber-100/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-amber-200/80">
            <Info className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              Chạm vào từng thẻ ngày để xem phong tục chi tiết và kích hoạt hiệu ứng Tết riêng trên nền. Lưu ý: Chạp Đinh Mùi là tháng thiếu (29 Tết là đêm Giao Thừa).
            </span>
          </div>

          {/* Grid: Mobile 2 cols, Tablet 3 cols, Desktop 4 cols */}
          <div className="tet-calendar-grid">
            {filteredDays.map((day) => {
              const isSelected = day.id === activeDay.id;
              const isToday = day.dateStr === todayVnDate;

              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`tet-day-card ${isSelected ? 'is-active' : ''}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-2xl leading-none" aria-hidden="true">
                        {day.icon}
                      </span>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        {isToday && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-emerald-950 text-[10px] font-extrabold">
                            Hôm nay
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-black/25 border border-amber-300/25 text-[10px] font-semibold text-amber-200">
                          {day.solarLabel.slice(0, 5)}
                        </span>
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold text-amber-300">
                        {day.lunarLabel}
                      </p>
                      <h4 className="text-xs sm:text-sm font-bold text-white leading-snug mt-0.5">
                        {day.title}
                      </h4>
                    </div>
                  </div>

                  <p className="text-[11px] text-amber-100/75 leading-relaxed mt-2 line-clamp-2">
                    {day.shortDesc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= FORTUNE MODAL: HÁI LỘC ĐẦU XUÂN ================= */}
      {fortuneModalOpen && (
        <div
          className="tet-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tet-fortune-title"
          onClick={() => setFortuneModalOpen(false)}
        >
          <div
            className="tet-modal-panel space-y-5 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-300/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold">
                  <Gift className="w-3 h-3" />
                  Hái Lộc Đầu Xuân Đinh Mùi 2027
                </span>
                <h3
                  id="tet-fortune-title"
                  className="tet-font-display text-2xl font-extrabold tet-gold-text"
                >
                  {currentFortune.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setFortuneModalOpen(false)}
                aria-label="Đóng hộp hái lộc"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-black/25 border border-amber-300/30 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-200">{currentFortune.code}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-rose-950 font-extrabold text-[11px]">
                  {currentFortune.tier}
                </span>
              </div>

              <p className="text-sm text-white leading-relaxed font-medium">
                “{currentFortune.blessing}”
              </p>

              <div className="pt-2 border-t border-amber-300/20 text-xs text-amber-100/85">
                <span className="font-bold text-amber-300">Lời khuyên năm mới: </span>
                {currentFortune.advice}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setFortuneModalOpen(false)}
                className="tet-btn-glass text-xs"
              >
                Đóng lại
              </button>
              <button
                type="button"
                onClick={handleDrawNewFortune}
                className="tet-btn-gold text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Bốc lại quẻ khác</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
