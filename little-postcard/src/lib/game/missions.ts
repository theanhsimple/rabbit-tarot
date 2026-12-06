/**
 * A Little Game for Two — the 20 official missions.
 *
 * Titles, prompts and order are the agreed content and must not change.
 * `lead`, `instructions` and `theme` are the short framing shown on the
 * Daily Mission Card. This module has no imports so it can be used by the
 * schedule tests and the setup script as well as the app.
 */

export type ResponseMode = "text" | "voice" | "image" | "music" | "emoji" | "choice";

export interface MissionChoice {
  id: string;
  label: string;
  /** Hex colour, for the colour choices of Day 01 */
  color?: string;
}

export interface Chapter {
  number: 1 | 2 | 3 | 4;
  id: string;
  title: string;
  subtitle: string;
}

export interface Mission {
  id: string;
  day: number;
  chapter: Chapter["number"];
  title: string;
  /** The official prompt */
  prompt: string;
  theme: string;
  lead: string;
  instructions: string[];
  estimatedMinutes: number;
  /** Modes shown first on the card; every mode stays available */
  suggested: ResponseMode[];
  choices?: MissionChoice[];
  /** Up to how many choices can be picked */
  maxChoices?: number;
  /** Day 01 lets players pick any colour, not only the swatches */
  allowCustomColor?: boolean;
  /** Light missions can be done in a combined catch-up session */
  light: boolean;
  /** Illustration motif key, see components/game/mission-illustration.tsx */
  motif: string;
}

export const CHAPTERS: Chapter[] = [
  { number: 1, id: "get-to-know-me", title: "Get to Know Me", subtitle: "Làm quen với mình" },
  { number: 2, id: "understand-me", title: "Understand Me", subtitle: "Hiểu mình hơn" },
  { number: 3, id: "be-kind-to-yourself", title: "Be Kind to Yourself", subtitle: "Dịu dàng với bản thân" },
  { number: 4, id: "a-new-chapter", title: "A New Chapter", subtitle: "Một chương mới" },
];

const pad = (n: number) => String(n).padStart(2, "0");

type MissionInput = Omit<Mission, "id">;

const input: MissionInput[] = [
  // CHAPTER 01: GET TO KNOW ME
  {
    day: 1,
    chapter: 1,
    title: "Nếu hôm nay là một màu sắc?",
    prompt:
      "Chọn một màu đại diện cho tâm trạng hôm nay. Có thể giải thích hoặc chỉ gửi một màu.",
    theme: "Cảm xúc",
    lead: "Có những ngày không cần lời, chỉ cần một màu là đủ.",
    instructions: [
      "Nhắm mắt vài giây và để ý cảm giác của mình lúc này.",
      "Chọn một màu gần nhất với tâm trạng hôm nay.",
      "Nếu muốn, viết thêm một câu vì sao. Không muốn thì chỉ cần gửi màu.",
    ],
    estimatedMinutes: 3,
    suggested: ["choice", "text", "emoji"],
    choices: [
      { id: "nang-som", label: "Nắng sớm", color: "#F2D27A" },
      { id: "dao-nhat", label: "Đào nhạt", color: "#F3C9B4" },
      { id: "hong-tra", label: "Hồng trà", color: "#D9A38E" },
      { id: "la-non", label: "Lá non", color: "#A9B7A1" },
      { id: "troi-trong", label: "Trời trong", color: "#B7C5D3" },
      { id: "bien-sau", label: "Biển sâu", color: "#5E7389" },
      { id: "oai-huong", label: "Oải hương", color: "#B9AACB" },
      { id: "may-xam", label: "Mây xám", color: "#A3A19B" },
      { id: "dem-muon", label: "Đêm muộn", color: "#3B3D45" },
    ],
    maxChoices: 1,
    allowCustomColor: true,
    light: true,
    motif: "palette",
  },
  {
    day: 2,
    chapter: 1,
    title: "Ba điều nhỏ bé",
    prompt: "Kể tên 3 điều gần đây khiến mình vui, dù rất nhỏ.",
    theme: "Niềm vui nhỏ",
    lead: "Niềm vui thường đến rất khẽ, đến mức mình suýt không nhận ra.",
    instructions: [
      "Nghĩ lại vài ngày vừa qua.",
      "Ghi ra 3 điều nhỏ khiến mình mỉm cười: một món ăn, một câu nói, một khoảnh khắc.",
      "Có thể gửi bằng chữ, ảnh hoặc ba biểu tượng cảm xúc.",
    ],
    estimatedMinutes: 4,
    suggested: ["text", "image", "emoji"],
    light: true,
    motif: "three",
  },
  {
    day: 3,
    chapter: 1,
    title: "Nhạc phim cuộc đời",
    prompt: "Chọn một bài hát đại diện cho một giai đoạn đáng nhớ trong cuộc đời.",
    theme: "Âm nhạc",
    lead: "Mỗi giai đoạn của đời người đều có một giai điệu riêng.",
    instructions: [
      "Nghĩ về một giai đoạn mình còn nhớ rõ.",
      "Chọn một bài hát gắn với giai đoạn ấy và chia sẻ tên hoặc đường dẫn.",
      "Nếu muốn, kể thêm bài hát ấy gợi lại điều gì.",
    ],
    estimatedMinutes: 5,
    suggested: ["music", "text", "voice"],
    light: true,
    motif: "music",
  },
  {
    day: 4,
    chapter: 1,
    title: "Phiên bản của em",
    prompt: "Nếu được gặp chính mình lúc 10 tuổi, em muốn nói điều gì?",
    theme: "Tuổi thơ",
    lead: "Đứa trẻ năm ấy vẫn đang ở đâu đó trong mình.",
    instructions: [
      "Hình dung mình lúc 10 tuổi: đang ở đâu, đang thích gì.",
      "Nói với bạn nhỏ ấy một điều, bằng chữ hoặc bằng giọng nói.",
      "Một ảnh hồi nhỏ cũng là một câu trả lời đẹp.",
    ],
    estimatedMinutes: 6,
    suggested: ["text", "voice", "image"],
    light: false,
    motif: "child",
  },
  {
    day: 5,
    chapter: 1,
    title: "Điều ít ai biết",
    prompt: "Có điều gì về em mà mọi người thường không nhận ra?",
    theme: "Khám phá",
    lead: "Ai cũng có một góc nhỏ ít người nhìn thấy.",
    instructions: [
      "Nghĩ về một điều ở mình mà người khác hay bỏ qua.",
      "Chia sẻ điều ấy theo cách mình thấy thoải mái nhất.",
      "Chỉ kể những gì mình muốn kể.",
    ],
    estimatedMinutes: 5,
    suggested: ["text", "voice", "emoji"],
    light: false,
    motif: "key",
  },

  // CHAPTER 02: UNDERSTAND ME
  {
    day: 6,
    chapter: 2,
    title: "Chiếc hộp ký ức",
    prompt: "Chọn một kỷ niệm mà em muốn giữ lại mãi.",
    theme: "Ký ức",
    lead: "Nếu có một chiếc hộp nhỏ để cất giữ một kỷ niệm, em sẽ cất gì?",
    instructions: [
      "Chọn một kỷ niệm mà em muốn giữ lại mãi.",
      "Gửi một tấm ảnh, vài dòng kể lại hoặc một đoạn ghi âm.",
      "Không cần kể hết, một chi tiết nhỏ cũng đủ.",
    ],
    estimatedMinutes: 6,
    suggested: ["image", "text", "voice"],
    light: false,
    motif: "box",
  },
  {
    day: 7,
    chapter: 2,
    title: "Nếu được quay lại",
    prompt:
      "Chọn một khoảnh khắc muốn được sống lại, không nhất thiết phải thay đổi điều gì.",
    theme: "Khoảnh khắc",
    lead: "Có những khoảnh khắc mình chỉ muốn được ở trong đó thêm một lần.",
    instructions: [
      "Chọn một khoảnh khắc em muốn được sống lại.",
      "Kể lại điều em nhớ nhất: ánh sáng, âm thanh, cảm giác.",
      "Không cần thay đổi gì cả, chỉ cần nhớ lại.",
    ],
    estimatedMinutes: 5,
    suggested: ["text", "image", "voice"],
    light: false,
    motif: "clock",
  },
  {
    day: 8,
    chapter: 2,
    title: "Điều khiến em mệt mỏi",
    prompt: "Có điều gì gần đây thường khiến em cạn năng lượng?",
    theme: "Năng lượng",
    lead: "Gọi tên được điều làm mình mệt đã là một cách chăm sóc bản thân.",
    instructions: [
      "Để ý điều gì gần đây hay lấy đi năng lượng của em.",
      "Chia sẻ ngắn gọn, hoặc chỉ một biểu tượng cảm xúc.",
      "Đây không phải lời phàn nàn, chỉ là một lời kể.",
    ],
    estimatedMinutes: 4,
    suggested: ["text", "emoji", "voice"],
    light: false,
    motif: "battery",
  },
  {
    day: 9,
    chapter: 2,
    title: "Khi em không ổn",
    prompt: "Khi không vui, em muốn người bên cạnh làm gì nhất?",
    theme: "Thấu hiểu",
    lead: "Mỗi người cần được ở bên theo một cách rất riêng.",
    instructions: [
      "Chọn một hoặc vài điều em cần nhất khi không vui.",
      "Nếu là một cách khác, hãy viết thêm vài chữ.",
    ],
    estimatedMinutes: 3,
    suggested: ["choice", "text"],
    choices: [
      { id: "lang-nghe", label: "Lắng nghe" },
      { id: "mot-cai-om", label: "Một cái ôm" },
      { id: "o-canh", label: "Ở cạnh em" },
      { id: "khong-gian-rieng", label: "Cho em không gian riêng" },
      { id: "di-dau-do", label: "Cùng đi đâu đó" },
      { id: "cach-khac", label: "Một cách khác" },
    ],
    maxChoices: 6,
    light: true,
    motif: "hands",
  },
  {
    day: 10,
    chapter: 2,
    title: "Một điều chưa được nói",
    prompt:
      "Có điều gì em từng muốn người khác hiểu nhưng chưa biết cách diễn đạt?",
    theme: "Lời chưa nói",
    lead: "Có những điều cần thời gian mới tìm được lời.",
    instructions: [
      "Nghĩ về một điều em từng muốn người khác hiểu.",
      "Thử diễn đạt theo cách dễ nhất với em: chữ, giọng nói hay một bài hát.",
      "Không cần trọn vẹn. Một nửa câu cũng được.",
    ],
    estimatedMinutes: 7,
    suggested: ["text", "voice", "music"],
    light: false,
    motif: "letter",
  },

  // CHAPTER 03: BE KIND TO YOURSELF
  {
    day: 11,
    chapter: 3,
    title: "Ngày không cần hoàn hảo",
    prompt: "Làm một việc mình thích mà không cần phải làm tốt.",
    theme: "Buông lỏng",
    lead: "Hôm nay, làm tốt không phải là mục tiêu.",
    instructions: [
      "Chọn một việc nhỏ mình thích: vẽ nguệch ngoạc, hát, nấu một món.",
      "Làm nó trong vài phút, không cần đẹp, không cần đúng.",
      "Chụp một tấm ảnh hoặc kể lại cảm giác lúc ấy.",
    ],
    estimatedMinutes: 7,
    suggested: ["image", "text", "emoji"],
    light: false,
    motif: "brush",
  },
  {
    day: 12,
    chapter: 3,
    title: "Gửi một cái ôm",
    prompt:
      "Chọn một người, một con vật hoặc một ký ức khiến mình cảm thấy an toàn.",
    theme: "An toàn",
    lead: "Ai cũng cần một nơi để trở về.",
    instructions: [
      "Nghĩ về một người, một con vật hoặc một ký ức khiến mình thấy an toàn.",
      "Gửi một tấm ảnh, một cái tên hoặc một biểu tượng cảm xúc.",
    ],
    estimatedMinutes: 3,
    suggested: ["image", "emoji", "text"],
    light: true,
    motif: "hug",
  },
  {
    day: 13,
    chapter: 3,
    title: "Bỏ xuống một điều",
    prompt:
      "Chọn một suy nghĩ hoặc áp lực mà mình muốn tạm thời không mang theo hôm nay.",
    theme: "Nhẹ lòng",
    lead: "Không cần giải quyết, chỉ cần đặt xuống một lúc.",
    instructions: [
      "Gọi tên một suy nghĩ hoặc áp lực đang mang theo.",
      "Viết nó ra, rồi cho phép mình tạm đặt nó xuống hôm nay.",
      "Một từ thôi cũng đủ.",
    ],
    estimatedMinutes: 3,
    suggested: ["text", "emoji"],
    light: true,
    motif: "feather",
  },
  {
    day: 14,
    chapter: 3,
    title: "Hẹn hò với chính mình",
    prompt: "Tự thưởng một khoảng thời gian nhỏ theo cách mình thích.",
    theme: "Tự chăm sóc",
    lead: "Một cuộc hẹn nhỏ, chỉ dành cho mình.",
    instructions: [
      "Dành cho mình một khoảng thời gian ngắn: một tách trà, một đoạn đi bộ, một bài hát.",
      "Sau đó, chia sẻ khoảnh khắc ấy bằng ảnh, nhạc hoặc vài dòng.",
    ],
    estimatedMinutes: 7,
    suggested: ["image", "music", "text"],
    light: false,
    motif: "cup",
  },
  {
    day: 15,
    chapter: 3,
    title: "Nếu mình là người bạn thân nhất",
    prompt: "Em sẽ an ủi bản thân như thế nào khi mắc sai lầm?",
    theme: "Tự thương",
    lead: "Mình thường dịu dàng với bạn bè hơn với chính mình.",
    instructions: [
      "Nhớ lại một lần mình mắc lỗi.",
      "Nói với bản thân điều mình sẽ nói với một người bạn thân trong lúc ấy.",
      "Viết hoặc ghi âm, cách nào cũng được.",
    ],
    estimatedMinutes: 5,
    suggested: ["text", "voice"],
    light: false,
    motif: "heart",
  },

  // CHAPTER 04: A NEW CHAPTER
  {
    day: 16,
    chapter: 4,
    title: "Một ngày trong mơ",
    prompt: "Hình dung một ngày bình yên mà em muốn có.",
    theme: "Ước mơ",
    lead: "Một ngày bình yên trông như thế nào với em?",
    instructions: [
      "Hình dung một ngày bình yên từ sáng đến tối.",
      "Kể lại vài khoảnh khắc trong ngày ấy, hoặc chọn một tấm ảnh gần giống.",
    ],
    estimatedMinutes: 6,
    suggested: ["text", "image", "music"],
    light: false,
    motif: "sun",
  },
  {
    day: 17,
    chapter: 4,
    title: "Điều muốn thử",
    prompt: "Chọn một trải nghiệm mà em chưa từng làm nhưng muốn thử.",
    theme: "Trải nghiệm",
    lead: "Có những điều nhỏ vẫn đang chờ mình lần đầu.",
    instructions: [
      "Nghĩ về một trải nghiệm em chưa từng làm.",
      "Gọi tên nó, bằng chữ, ảnh hoặc biểu tượng cảm xúc.",
    ],
    estimatedMinutes: 3,
    suggested: ["text", "emoji", "image"],
    light: true,
    motif: "compass",
  },
  {
    day: 18,
    chapter: 4,
    title: "Những người em muốn giữ",
    prompt: "Điều gì khiến một mối quan hệ trở nên đáng quý?",
    theme: "Kết nối",
    lead: "Những mối quan hệ đẹp thường được làm từ những điều rất nhỏ.",
    instructions: [
      "Nghĩ về những người em muốn giữ bên mình.",
      "Chia sẻ điều khiến một mối quan hệ trở nên đáng quý với em.",
    ],
    estimatedMinutes: 5,
    suggested: ["text", "voice", "image"],
    light: false,
    motif: "thread",
  },
  {
    day: 19,
    chapter: 4,
    title: "Gửi mình của một năm sau",
    prompt:
      "Ghi âm hoặc viết một lời nhắn khoảng 30 giây cho chính mình trong tương lai.",
    theme: "Tương lai",
    lead: "Một năm nữa, mình sẽ muốn nghe điều gì?",
    instructions: [
      "Tìm một chỗ yên tĩnh.",
      "Ghi âm hoặc viết một lời nhắn khoảng 30 giây cho mình của một năm sau.",
      "Lời nhắn sẽ được giữ lại trong hành trình này.",
    ],
    estimatedMinutes: 5,
    suggested: ["voice", "text"],
    light: false,
    motif: "envelope",
  },
  {
    day: 20,
    chapter: 4,
    title: "Một lời cảm ơn",
    prompt: "Chọn một điều ở bản thân mà em muốn cảm ơn vì đã không từ bỏ.",
    theme: "Biết ơn",
    lead: "Khép lại hành trình bằng một lời cảm ơn dành cho chính mình.",
    instructions: [
      "Nghĩ về một điều ở bản thân đã giúp em đi tiếp.",
      "Gửi một lời cảm ơn đến điều ấy, theo cách em muốn.",
    ],
    estimatedMinutes: 5,
    suggested: ["text", "voice", "image"],
    light: false,
    motif: "star",
  },
];

export const MISSIONS: Mission[] = input.map((m) => ({ ...m, id: `day-${pad(m.day)}` }));

export const TOTAL_MISSIONS = MISSIONS.length;

export function getMission(id: string): Mission | undefined {
  return MISSIONS.find((m) => m.id === id);
}

export function getChapter(number: number): Chapter {
  return CHAPTERS.find((c) => c.number === number) ?? CHAPTERS[0];
}

export const formatDay = (day: number) => pad(day);
