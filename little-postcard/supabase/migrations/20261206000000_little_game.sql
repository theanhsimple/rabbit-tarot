-- A Little Game for Two — schema, private media bucket and the 20 missions.
--
-- Access model: every table has Row Level Security ON and NO policies, so the
-- public anon key can read and write nothing. The Next.js server talks to
-- these tables with the service-role key only, after checking the player's
-- invitation session (src/lib/game/service.ts decides what each player may
-- see of the other). Answers, media and check-ins are never public.

create table public.game_games (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  start_date  date not null,
  end_date    date not null,
  timezone    text not null default 'Asia/Ho_Chi_Minh',
  status      text not null default 'active' check (status in ('active', 'archived')),
  created_at  timestamptz not null default now(),
  check (end_date >= start_date)
);

create table public.game_participants (
  id               uuid primary key default gen_random_uuid(),
  game_id          uuid not null references public.game_games (id) on delete cascade,
  user_id          uuid,
  display_name     text not null check (char_length(display_name) between 1 and 40),
  role             text not null check (role in ('player_01', 'player_02')),
  permission       text not null default 'player' check (permission in ('owner', 'player')),
  -- sha256 of the invitation code; set to a new value (or null) to revoke
  access_code_hash text unique,
  revoked_at       timestamptz,
  share_responses  boolean not null default false,
  share_emotions   boolean not null default false,
  created_at       timestamptz not null default now(),
  unique (game_id, role)
);

create table public.game_missions (
  id                 text primary key,
  day_number         int  not null unique check (day_number between 1 and 20),
  chapter            text not null,
  title              text not null,
  description        text not null,
  scheduled_date     date not null,
  content            jsonb not null default '{}',
  estimated_duration int  not null check (estimated_duration between 1 and 30)
);

create table public.game_mission_progress (
  id               uuid primary key default gen_random_uuid(),
  participant_id   uuid not null references public.game_participants (id) on delete cascade,
  mission_id       text not null references public.game_missions (id),
  status           text not null default 'pending'
                   check (status in ('pending', 'in_progress', 'completed', 'skipped')),
  response_type    text[] not null default '{}',
  response_content jsonb not null default '{}',
  started_at       timestamptz,
  completed_at     timestamptz,
  updated_at       timestamptz not null default now(),
  -- one record per player per mission: no duplicate completions
  unique (participant_id, mission_id),
  check (status <> 'completed' or completed_at is not null)
);

create table public.game_emotion_checkins (
  id             uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.game_participants (id) on delete cascade,
  mission_id     text not null references public.game_missions (id),
  recorded_at    timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  mood_labels    text[] not null check (cardinality(mood_labels) between 1 and 2),
  mood_score     int not null check (mood_score between 1 and 5),
  energy_score   int not null check (energy_score between 1 and 5),
  optional_note  text check (optional_note is null or char_length(optional_note) <= 280),
  unique (participant_id, mission_id)
);

-- Keep the first check-in time when a player edits their check-in.
create function public.game_keep_recorded_at() returns trigger
language plpgsql as $$
begin
  new.recorded_at := old.recorded_at;
  return new;
end;
$$;

create trigger game_emotion_checkins_keep_recorded_at
  before update on public.game_emotion_checkins
  for each row execute function public.game_keep_recorded_at();

create table public.game_media_attachments (
  id             uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.game_participants (id) on delete cascade,
  mission_id     text not null references public.game_missions (id),
  storage_path   text not null unique,
  media_type     text not null check (media_type in ('image', 'audio')),
  mime_type      text not null,
  size_bytes     int  not null check (size_bytes > 0 and size_bytes <= 10485760),
  created_at     timestamptz not null default now()
);

create index game_progress_participant_idx on public.game_mission_progress (participant_id);
create index game_checkins_participant_idx on public.game_emotion_checkins (participant_id);
create index game_media_participant_idx on public.game_media_attachments (participant_id);

alter table public.game_games enable row level security;
alter table public.game_participants enable row level security;
alter table public.game_missions enable row level security;
alter table public.game_mission_progress enable row level security;
alter table public.game_emotion_checkins enable row level security;
alter table public.game_media_attachments enable row level security;
-- Intentionally no policies: only the service role (server) has access.

-- Private bucket for voice notes and photos (10 MB max per file).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'game-media', 'game-media', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif',
        'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/aac']
)
on conflict (id) do nothing;

-- The 20 official missions (generated from src/lib/game/missions.ts).
insert into public.game_missions
  (id, day_number, chapter, title, description, scheduled_date, content, estimated_duration)
values
  ('day-01', 1, '01 · Get to Know Me', 'Nếu hôm nay là một màu sắc?', 'Chọn một màu đại diện cho tâm trạng hôm nay. Có thể giải thích hoặc chỉ gửi một màu.', '2026-12-05', '{"theme":"Cảm xúc","lead":"Có những ngày không cần lời, chỉ cần một màu là đủ.","instructions":["Nhắm mắt vài giây và để ý cảm giác của mình lúc này.","Chọn một màu gần nhất với tâm trạng hôm nay.","Nếu muốn, viết thêm một câu vì sao. Không muốn thì chỉ cần gửi màu."],"suggested":["choice","text","emoji"],"choices":[{"id":"nang-som","label":"Nắng sớm","color":"#F2D27A"},{"id":"dao-nhat","label":"Đào nhạt","color":"#F3C9B4"},{"id":"hong-tra","label":"Hồng trà","color":"#D9A38E"},{"id":"la-non","label":"Lá non","color":"#A9B7A1"},{"id":"troi-trong","label":"Trời trong","color":"#B7C5D3"},{"id":"bien-sau","label":"Biển sâu","color":"#5E7389"},{"id":"oai-huong","label":"Oải hương","color":"#B9AACB"},{"id":"may-xam","label":"Mây xám","color":"#A3A19B"},{"id":"dem-muon","label":"Đêm muộn","color":"#3B3D45"}],"light":true}'::jsonb, 3),
  ('day-02', 2, '01 · Get to Know Me', 'Ba điều nhỏ bé', 'Kể tên 3 điều gần đây khiến mình vui, dù rất nhỏ.', '2026-12-06', '{"theme":"Niềm vui nhỏ","lead":"Niềm vui thường đến rất khẽ, đến mức mình suýt không nhận ra.","instructions":["Nghĩ lại vài ngày vừa qua.","Ghi ra 3 điều nhỏ khiến mình mỉm cười: một món ăn, một câu nói, một khoảnh khắc.","Có thể gửi bằng chữ, ảnh hoặc ba biểu tượng cảm xúc."],"suggested":["text","image","emoji"],"choices":null,"light":true}'::jsonb, 4),
  ('day-03', 3, '01 · Get to Know Me', 'Nhạc phim cuộc đời', 'Chọn một bài hát đại diện cho một giai đoạn đáng nhớ trong cuộc đời.', '2026-12-07', '{"theme":"Âm nhạc","lead":"Mỗi giai đoạn của đời người đều có một giai điệu riêng.","instructions":["Nghĩ về một giai đoạn mình còn nhớ rõ.","Chọn một bài hát gắn với giai đoạn ấy và chia sẻ tên hoặc đường dẫn.","Nếu muốn, kể thêm bài hát ấy gợi lại điều gì."],"suggested":["music","text","voice"],"choices":null,"light":true}'::jsonb, 5),
  ('day-04', 4, '01 · Get to Know Me', 'Phiên bản của em', 'Nếu được gặp chính mình lúc 10 tuổi, em muốn nói điều gì?', '2026-12-08', '{"theme":"Tuổi thơ","lead":"Đứa trẻ năm ấy vẫn đang ở đâu đó trong mình.","instructions":["Hình dung mình lúc 10 tuổi: đang ở đâu, đang thích gì.","Nói với bạn nhỏ ấy một điều, bằng chữ hoặc bằng giọng nói.","Một ảnh hồi nhỏ cũng là một câu trả lời đẹp."],"suggested":["text","voice","image"],"choices":null,"light":false}'::jsonb, 6),
  ('day-05', 5, '01 · Get to Know Me', 'Điều ít ai biết', 'Có điều gì về em mà mọi người thường không nhận ra?', '2026-12-09', '{"theme":"Khám phá","lead":"Ai cũng có một góc nhỏ ít người nhìn thấy.","instructions":["Nghĩ về một điều ở mình mà người khác hay bỏ qua.","Chia sẻ điều ấy theo cách mình thấy thoải mái nhất.","Chỉ kể những gì mình muốn kể."],"suggested":["text","voice","emoji"],"choices":null,"light":false}'::jsonb, 5),
  ('day-06', 6, '02 · Understand Me', 'Chiếc hộp ký ức', 'Chọn một kỷ niệm mà em muốn giữ lại mãi.', '2026-12-10', '{"theme":"Ký ức","lead":"Nếu có một chiếc hộp nhỏ để cất giữ một kỷ niệm, em sẽ cất gì?","instructions":["Chọn một kỷ niệm mà em muốn giữ lại mãi.","Gửi một tấm ảnh, vài dòng kể lại hoặc một đoạn ghi âm.","Không cần kể hết, một chi tiết nhỏ cũng đủ."],"suggested":["image","text","voice"],"choices":null,"light":false}'::jsonb, 6),
  ('day-07', 7, '02 · Understand Me', 'Nếu được quay lại', 'Chọn một khoảnh khắc muốn được sống lại, không nhất thiết phải thay đổi điều gì.', '2026-12-11', '{"theme":"Khoảnh khắc","lead":"Có những khoảnh khắc mình chỉ muốn được ở trong đó thêm một lần.","instructions":["Chọn một khoảnh khắc em muốn được sống lại.","Kể lại điều em nhớ nhất: ánh sáng, âm thanh, cảm giác.","Không cần thay đổi gì cả, chỉ cần nhớ lại."],"suggested":["text","image","voice"],"choices":null,"light":false}'::jsonb, 5),
  ('day-08', 8, '02 · Understand Me', 'Điều khiến em mệt mỏi', 'Có điều gì gần đây thường khiến em cạn năng lượng?', '2026-12-12', '{"theme":"Năng lượng","lead":"Gọi tên được điều làm mình mệt đã là một cách chăm sóc bản thân.","instructions":["Để ý điều gì gần đây hay lấy đi năng lượng của em.","Chia sẻ ngắn gọn, hoặc chỉ một biểu tượng cảm xúc.","Đây không phải lời phàn nàn, chỉ là một lời kể."],"suggested":["text","emoji","voice"],"choices":null,"light":false}'::jsonb, 4),
  ('day-09', 9, '02 · Understand Me', 'Khi em không ổn', 'Khi không vui, em muốn người bên cạnh làm gì nhất?', '2026-12-13', '{"theme":"Thấu hiểu","lead":"Mỗi người cần được ở bên theo một cách rất riêng.","instructions":["Chọn một hoặc vài điều em cần nhất khi không vui.","Nếu là một cách khác, hãy viết thêm vài chữ."],"suggested":["choice","text"],"choices":[{"id":"lang-nghe","label":"Lắng nghe"},{"id":"mot-cai-om","label":"Một cái ôm"},{"id":"o-canh","label":"Ở cạnh em"},{"id":"khong-gian-rieng","label":"Cho em không gian riêng"},{"id":"di-dau-do","label":"Cùng đi đâu đó"},{"id":"cach-khac","label":"Một cách khác"}],"light":true}'::jsonb, 3),
  ('day-10', 10, '02 · Understand Me', 'Một điều chưa được nói', 'Có điều gì em từng muốn người khác hiểu nhưng chưa biết cách diễn đạt?', '2026-12-14', '{"theme":"Lời chưa nói","lead":"Có những điều cần thời gian mới tìm được lời.","instructions":["Nghĩ về một điều em từng muốn người khác hiểu.","Thử diễn đạt theo cách dễ nhất với em: chữ, giọng nói hay một bài hát.","Không cần trọn vẹn. Một nửa câu cũng được."],"suggested":["text","voice","music"],"choices":null,"light":false}'::jsonb, 7),
  ('day-11', 11, '03 · Be Kind to Yourself', 'Ngày không cần hoàn hảo', 'Làm một việc mình thích mà không cần phải làm tốt.', '2026-12-15', '{"theme":"Buông lỏng","lead":"Hôm nay, làm tốt không phải là mục tiêu.","instructions":["Chọn một việc nhỏ mình thích: vẽ nguệch ngoạc, hát, nấu một món.","Làm nó trong vài phút, không cần đẹp, không cần đúng.","Chụp một tấm ảnh hoặc kể lại cảm giác lúc ấy."],"suggested":["image","text","emoji"],"choices":null,"light":false}'::jsonb, 7),
  ('day-12', 12, '03 · Be Kind to Yourself', 'Gửi một cái ôm', 'Chọn một người, một con vật hoặc một ký ức khiến mình cảm thấy an toàn.', '2026-12-16', '{"theme":"An toàn","lead":"Ai cũng cần một nơi để trở về.","instructions":["Nghĩ về một người, một con vật hoặc một ký ức khiến mình thấy an toàn.","Gửi một tấm ảnh, một cái tên hoặc một biểu tượng cảm xúc."],"suggested":["image","emoji","text"],"choices":null,"light":true}'::jsonb, 3),
  ('day-13', 13, '03 · Be Kind to Yourself', 'Bỏ xuống một điều', 'Chọn một suy nghĩ hoặc áp lực mà mình muốn tạm thời không mang theo hôm nay.', '2026-12-17', '{"theme":"Nhẹ lòng","lead":"Không cần giải quyết, chỉ cần đặt xuống một lúc.","instructions":["Gọi tên một suy nghĩ hoặc áp lực đang mang theo.","Viết nó ra, rồi cho phép mình tạm đặt nó xuống hôm nay.","Một từ thôi cũng đủ."],"suggested":["text","emoji"],"choices":null,"light":true}'::jsonb, 3),
  ('day-14', 14, '03 · Be Kind to Yourself', 'Hẹn hò với chính mình', 'Tự thưởng một khoảng thời gian nhỏ theo cách mình thích.', '2026-12-18', '{"theme":"Tự chăm sóc","lead":"Một cuộc hẹn nhỏ, chỉ dành cho mình.","instructions":["Dành cho mình một khoảng thời gian ngắn: một tách trà, một đoạn đi bộ, một bài hát.","Sau đó, chia sẻ khoảnh khắc ấy bằng ảnh, nhạc hoặc vài dòng."],"suggested":["image","music","text"],"choices":null,"light":false}'::jsonb, 7),
  ('day-15', 15, '03 · Be Kind to Yourself', 'Nếu mình là người bạn thân nhất', 'Em sẽ an ủi bản thân như thế nào khi mắc sai lầm?', '2026-12-19', '{"theme":"Tự thương","lead":"Mình thường dịu dàng với bạn bè hơn với chính mình.","instructions":["Nhớ lại một lần mình mắc lỗi.","Nói với bản thân điều mình sẽ nói với một người bạn thân trong lúc ấy.","Viết hoặc ghi âm, cách nào cũng được."],"suggested":["text","voice"],"choices":null,"light":false}'::jsonb, 5),
  ('day-16', 16, '04 · A New Chapter', 'Một ngày trong mơ', 'Hình dung một ngày bình yên mà em muốn có.', '2026-12-20', '{"theme":"Ước mơ","lead":"Một ngày bình yên trông như thế nào với em?","instructions":["Hình dung một ngày bình yên từ sáng đến tối.","Kể lại vài khoảnh khắc trong ngày ấy, hoặc chọn một tấm ảnh gần giống."],"suggested":["text","image","music"],"choices":null,"light":false}'::jsonb, 6),
  ('day-17', 17, '04 · A New Chapter', 'Điều muốn thử', 'Chọn một trải nghiệm mà em chưa từng làm nhưng muốn thử.', '2026-12-21', '{"theme":"Trải nghiệm","lead":"Có những điều nhỏ vẫn đang chờ mình lần đầu.","instructions":["Nghĩ về một trải nghiệm em chưa từng làm.","Gọi tên nó, bằng chữ, ảnh hoặc biểu tượng cảm xúc."],"suggested":["text","emoji","image"],"choices":null,"light":true}'::jsonb, 3),
  ('day-18', 18, '04 · A New Chapter', 'Những người em muốn giữ', 'Điều gì khiến một mối quan hệ trở nên đáng quý?', '2026-12-22', '{"theme":"Kết nối","lead":"Những mối quan hệ đẹp thường được làm từ những điều rất nhỏ.","instructions":["Nghĩ về những người em muốn giữ bên mình.","Chia sẻ điều khiến một mối quan hệ trở nên đáng quý với em."],"suggested":["text","voice","image"],"choices":null,"light":false}'::jsonb, 5),
  ('day-19', 19, '04 · A New Chapter', 'Gửi mình của một năm sau', 'Ghi âm hoặc viết một lời nhắn khoảng 30 giây cho chính mình trong tương lai.', '2026-12-23', '{"theme":"Tương lai","lead":"Một năm nữa, mình sẽ muốn nghe điều gì?","instructions":["Tìm một chỗ yên tĩnh.","Ghi âm hoặc viết một lời nhắn khoảng 30 giây cho mình của một năm sau.","Lời nhắn sẽ được giữ lại trong hành trình này."],"suggested":["voice","text"],"choices":null,"light":false}'::jsonb, 5),
  ('day-20', 20, '04 · A New Chapter', 'Một lời cảm ơn', 'Chọn một điều ở bản thân mà em muốn cảm ơn vì đã không từ bỏ.', '2026-12-24', '{"theme":"Biết ơn","lead":"Khép lại hành trình bằng một lời cảm ơn dành cho chính mình.","instructions":["Nghĩ về một điều ở bản thân đã giúp em đi tiếp.","Gửi một lời cảm ơn đến điều ấy, theo cách em muốn."],"suggested":["text","voice","image"],"choices":null,"light":false}'::jsonb, 5);
