# ERD — 숨한모금_금연 명상 뇌과학 (제출용 v1.4)

- 작성일: 2026-12-16 · 수정: 2026-12-29 (v1.4: 최종 구현 반영 — ocr_scans 추가, 세부 단계·장소·그때 마음·사진으로 알아낸 제품·앨범 종류·밀리초 호흡 길이·중복 저장 방지 컬럼 추가, 〔v1.4〕로 표시), 2026-12-17 (v1.2), 2026-12-22 (v1.3 보완: 앱 이름 표기 — 이름 '숨 한모금', 바로 아래 작은 제목 '금연 명상 뇌과학'), 2026-12-19 (v1.3: 소셜 로그인·약관·흡연 습관, 받음 기록, 핵심 흐름 컬럼, 호흡 길이 잠금·멈춤, 배경음악, 주파수 곡선, 단계 이력, 금연 도전·도장 — 표 30개)
- 사용법: 함께 제공하는 **02 ERD 제출용 v1.4 dbdiagram용.txt** 내용 전체(또는 아래 DBML 코드 블록 안쪽만)를 복사해 DB 다이어그램 사이트(dbdiagram.io 등)의 편집 창에 붙여 넣으면 다이어그램이 그려집니다. 이후 사이트의 내보내기 기능으로 PDF를 출력합니다.
- 관련 문서: 01 요구사항 정의서, 03 API 명세서, 04 와이어프레임

---

## 1. 엔터티 목록

| 엔터티 | 설명 | 관련 대단계 |
|---|---|---|
| users | 회원 | 공통 |
| user_settings | 현재 단계, 대기·기간·명상 설정 (users 1:1) | 공통 |
| media_files | (v1.2: 썸네일·용량·메모·삭제 시각 추가) 사진·영상·음성 파일 (비공개 저장) | 공통 |
| cigarette_products | 담배 제품 마스터 (바코드, 이름, 기준 가격) | Ⅰ |
| stores | 가게 정보 (지도 API 기반) | Ⅰ |
| purchases | 구매 기록 | Ⅰ |
| voice_notes | 음성 기록 (구매 이유, 효과 차이) | Ⅰ·Ⅲ |
| note_categories | 음성 분류 범주 마스터 | Ⅰ·Ⅲ |
| voice_note_categories | 음성 ↔ 범주 연결 (N:M) | Ⅰ·Ⅲ |
| smoking_events | 꺼낸 담배 1개비 = 1행. 대기·명상·결과·남은 길이·금연 시도 연결 (핵심) | Ⅰ~Ⅳ |
| breathing_patterns | 호흡 패턴 마스터 | Ⅲ·Ⅳ |
| frequency_presets | 주파수 프리셋 | Ⅲ·Ⅳ |
| meditation_sessions | 명상 세션 | Ⅲ·Ⅳ |
| quit_attempts | 금연 시도 | Ⅳ |
| pre_meditation_alerts | 사전 명상 알림 일정 | Ⅳ |
| reports | 기간별 집계 리포트 | 공통 |
| push_subscriptions | 웹 푸시 구독 정보 | 공통 |
| companions | 자주 함께 피우는 사람 (별칭·관계) | 공통 |
| smoking_event_companions | 흡연 기록 ↔ 함께한 사람 연결 (N:M) | Ⅰ~Ⅳ |
| user_identities 〔v1.3〕 | 카카오 · 네이버 · Apple · Google · 이메일 로그인 연결 | 공통 |
| consents 〔v1.3〕 | 약관 동의 (만 19세 · 이용약관 · 개인정보 · 사진·영상 저장 · 알림) | 공통 |
| habit_profiles 〔v1.3〕 | 첫 설정의 흡연 습관 (users 1:1) | 공통 |
| received_cigarettes 〔v1.3〕 | 담배를 건네받은 기록 (누구 · 장소 · 시간 · 분위기 · 목적) | Ⅰ |
| bgm_tracks 〔v1.3〕 | 배경음악 (기본 제공 + 내 음악 불러오기) | Ⅲ |
| freq_sequences 〔v1.3〕 | 주파수 명상 곡선 (소리 방식 · 기준음 · 배경 소리 · 안내) | Ⅲ |
| freq_sequence_points 〔v1.3〕 | 곡선의 지점 (시각 · 출렁임 빠르기 · 구간 이름) | Ⅲ |
| user_stage_history 〔v1.3〕 | 단계 자동 판정·되돌림 이력 | Ⅰ~Ⅳ |
| user_streaks 〔v1.3〕 | 금연 도전 연속 일수 (users 1:1) | Ⅳ |
| streak_milestones 〔v1.3〕 | 도장 받는 날 마스터 | Ⅳ |
| user_stamps 〔v1.3〕 | 받은 도장 (참 잘 참았습니다 · 참 잘 하셨습니다 · 단계 · 고비 날) | Ⅱ~Ⅳ |
| ocr_scans 〔v1.4〕 | 담뱃갑·영수증 사진 글자 읽기 결과 (같은 사진 다시 읽지 않음, 개인정보 가림) | Ⅰ |

---

## 2. DBML 코드 (DB 다이어그램 사이트에 붙여 넣기)

```dbml
Project quit_meditation_app {
  database_type: 'PostgreSQL'
  Note: '숨한모금_금연 명상 뇌과학 제출용 v1.4 — 기록 → 지연 → 명상 대체 → 금연 도전'
}

// ===== Enums =====
Enum stage_type {
  RECORD   [note: 'Ⅰ 기록']
  DELAY    [note: 'Ⅱ 지연']
  MEDITATE [note: 'Ⅲ 명상 대체']
  QUIT     [note: 'Ⅳ 금연 도전']
}

Enum meditation_mode {
  BREATHING [note: '호흡 명상']
  COUNTING  [note: '호흡세기 명상']
  DEEP_BREATH [note: '심호흡 〔v1.3〕']
  FREQUENCY [note: '주파수 명상']
}

Enum meditation_trigger {
  MANUAL         [note: '직접 시작']
  BEFORE_SMOKING [note: '흡연 전 명상 (Ⅲ)']
  PRE_ALERT      [note: '미리 숨 고르기 알림 (Ⅳ)']
  CRAVING_FLOW   [note: '흡연 흐름의 3분 더 〔v1.3〕']
  ONE_MORE       [note: '숨 한모금 한 번 더 〔v1.3〕']
}

Enum product_type {
  CIGARETTE [note: '일반 담배']
  HEATED    [note: '궐련형 전자담배']
  LIQUID    [note: '액상형 전자담배']
}

Enum input_method {
  BARCODE
  PHOTO
}

Enum media_type {
  PHOTO
  VIDEO
  AUDIO
}

Enum note_context {
  PURCHASE_REASON [note: '구매 이유']
  EFFECT_COMPARE  [note: '담배·명상 효과 차이']
}

Enum effect_polarity {
  CIG_BETTER        [note: '담배가 더 좋았음']
  MEDITATION_BETTER [note: '명상이 더 좋았음']
  NEUTRAL           [note: '차이 없음']
}

Enum smoking_outcome {
  SMOKED     [note: '피움']
  NOT_SMOKED [note: '피우지 않고 넣음']
}

Enum smoked_ratio {
  ONE_THIRD  [note: '1/3 피움']
  TWO_THIRDS [note: '2/3 피움']
  FULL       [note: '전부 피움']
}

Enum attempt_status {
  ONGOING  [note: '진행 중']
  RELAPSED [note: '다시 피움 (기간으로 기록)']
}

Enum report_period {
  DAILY
  DAYS_3_4
  WEEKLY
  BIWEEKLY
  MONTHLY
}

Enum companion_context {
  ALONE       [note: '혼자']
  WITH_OTHERS [note: '누군가와 함께']
  SKIPPED     [note: '건너뜀']
}

Enum companion_relation {
  COWORKER [note: '동료']
  FRIEND   [note: '친구']
  FAMILY   [note: '가족']
  PARTNER  [note: '연인·배우자']
  OTHER    [note: '기타']
}

// ===== 〔v1.3〕 추가 Enum =====
Enum entry_type {
  TAKEN_OUT     [note: '담배를 꺼냈어요']
  NOT_YET       [note: '아직 안 꺼냈어요']
  CENTER_BUTTON [note: '가운데 숨 한모금 (사진 없이 시작)']
}
Enum finish_type {
  DONE    [note: '다 피웠어요']
  STUBBED [note: '중간에 껐어요']
}
Enum login_provider {
  KAKAO
  NAVER
  APPLE
  GOOGLE
  EMAIL
}
Enum consent_type {
  AGE_19          [note: '만 19세 이상 (필수)']
  TERMS           [note: '서비스 이용약관 (필수)']
  PRIVACY         [note: '개인정보 수집·이용 (필수)']
  MEDIA_STORAGE   [note: '사진·영상 저장 (필수)']
  NOTIFICATION    [note: '알림 받기 (선택)']
}
Enum wave_mode {
  BINAURAL    [note: '바이노럴 — 소리는 출렁임 방식']
  ISOCHRONIC  [note: '아이소크로닉 — 소리는 출렁임 방식']
}
Enum noise_type {
  PINK
  BROWN
  NONE
}
Enum guide_mode {
  FULL  [note: '풀 가이드']
  LIGHT [note: '라이트']
  PURE  [note: '순수 주파수']
}
Enum stamp_kind {
  HELD_BACK  [note: '참 잘 참았습니다']
  WELL_DONE  [note: '참 잘 하셨습니다']
  STAGE_UP   [note: '단계가 올랐어요']
  STREAK     [note: '금연 도전 고비 날']
}

// ===== 공통 =====
Table users {
  id bigint [pk, increment]
  email varchar(255) [unique, not null]
  password_hash varchar(255) [null, note: '이메일 가입만, 소셜 로그인은 null 〔v1.3〕']
  nickname varchar(50) [not null]
  birth_year int [not null, note: '만 19세 이상 확인']
  is_demo boolean [not null, default: false, note: '〔v1.4〕 시연 계정 표시']
  created_at timestamp [not null, default: `now()`]
}

Table user_settings {
  id bigint [pk, increment]
  user_id bigint [unique, not null, ref: - users.id]
  current_stage stage_type [not null, default: 'RECORD']
  current_step smallint [not null, default: 1, note: '〔v1.4〕 세부 단계 ①~⑱']
  delay_min int [not null, default: 1, note: '대기 시간(분), 1분 단위']
  period_days int [null, note: '진행 기간(일), null = 설정 없음']
  period_started_at timestamp [null]
  meditation_min int [not null, default: 1, note: '흡연 전 명상: 1·3·5·7·8·10·15분']
  meditation_mode meditation_mode [not null, default: 'BREATHING']
  pattern_id bigint [null, ref: > breathing_patterns.id]
  frequency_preset_id bigint [null, ref: > frequency_presets.id]
  default_duration_sec int [not null, default: 300, note: '〔v1.3〕 내 기본 명상 시간']
  freq_sequence_id bigint [null, ref: > freq_sequences.id, note: '〔v1.3〕']
  bgm_track_id bigint [null, ref: > bgm_tracks.id, note: '〔v1.3〕 배경음악']
  bgm_breath_sync boolean [not null, default: true, note: '〔v1.3〕 호흡 템포에 맞춰 재생']
  voice_on boolean [not null, default: true, note: '〔v1.3〕 안내 음성']
  voice_speed decimal(3,1) [not null, default: 2, note: '〔v1.3〕 1.5·2·2.5배 느리게']
  location_consent boolean [not null, default: false]
  updated_at timestamp [not null, default: `now()`]
}

Table media_files {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  type media_type [not null]
  kind varchar(12) [null, note: '〔v1.4〕 PACK · SINGLE · BUTT · PURCHASE · RECEIVED (앨범 칩)']
  storage_key varchar(500) [not null, note: '비공개 저장소 경로 (users/{id}/...)']
  thumbnail_key varchar(500) [null, note: '썸네일 경로']
  mime_type varchar(50) [not null]
  size_bytes int [not null]
  width smallint [null]
  height smallint [null]
  duration_sec int [null, note: '영상 최대 15초']
  memo varchar(200) [null, note: '피드 카드 메모 (FR-M06)']
  deleted_at timestamp [null, note: '삭제 요청 시각 → 24시간 안에 저장소 원본 삭제']
  created_at timestamp [not null, default: `now()`]
}

Table push_subscriptions {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  endpoint varchar(1000) [not null]
  p256dh varchar(255) [not null]
  auth varchar(255) [not null]
  created_at timestamp [not null, default: `now()`]
}

// ===== Ⅰ. 기록 — 구매 =====
Table cigarette_products {
  id bigint [pk, increment]
  barcode varchar(20) [unique, not null]
  brand varchar(100) [not null]
  name varchar(100) [not null]
  product_type product_type [not null]
  standard_price int [not null, note: '기준 가격(원)']
  stick_length_mm int [null, note: '남은 길이 판정 보조값']
}

Table stores {
  id bigint [pk, increment]
  name varchar(100) [not null]
  address varchar(255)
  lat decimal(10,7) [not null]
  lng decimal(10,7) [not null]
  external_place_id varchar(100) [null, note: '지도 API 장소 ID']
}

Table purchases {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  product_id bigint [not null, ref: > cigarette_products.id]
  store_id bigint [null, ref: > stores.id]
  input_method input_method [not null]
  price int [not null, note: '실제 결제 가격(원), 수정 가능']
  quantity int [not null, default: 1, note: '갑 수']
  purchased_at timestamp [not null]
  lat decimal(10,7) [null]
  lng decimal(10,7) [null]
  photo_id bigint [null, ref: > media_files.id]
  reason_note_id bigint [null, ref: - voice_notes.id, note: '② 구매 이유 음성']
  mood varchar(30) [null, note: '〔v1.3〕 살 때 기분 · 분위기']
  mood_other varchar(100) [null, note: '〔v1.3〕 기타 직접 입력']
  client_id varchar(40) [unique, null, note: '〔v1.4〕 같은 요청 두 번 저장 방지']
  created_at timestamp [not null, default: `now()`]
}

// ===== 음성 기록과 분류 (Ⅰ 구매 이유 / Ⅲ 효과 차이) =====
Table voice_notes {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  context note_context [not null]
  audio_file_id bigint [not null, ref: > media_files.id]
  transcript text [note: '음성→글 변환 결과']
  created_at timestamp [not null, default: `now()`]
}

Table note_categories {
  id bigint [pk, increment]
  context note_context [not null]
  code varchar(50) [not null, note: 'STRESS, HABIT, DRINKING, BOREDOM, ETC / CIG_EFFECT_YES, CIG_EFFECT_NO ...']
  name varchar(100) [not null]
  polarity effect_polarity [null, note: '효과 차이 범주에만 사용']

  indexes {
    (context, code) [unique]
  }
}

Table voice_note_categories {
  voice_note_id bigint [not null, ref: > voice_notes.id]
  category_id bigint [not null, ref: > note_categories.id]
  confidence decimal(4,3) [note: '자동 분류 신뢰도']

  indexes {
    (voice_note_id, category_id) [pk]
  }
}

// ===== Ⅰ~Ⅳ 흡연 기록 (핵심) =====
Table smoking_events {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  stage stage_type [not null, note: '기록 당시 단계']
  taken_out_at timestamp [not null, note: '꺼낸 담배 촬영 시각']
  step smallint [null, note: '〔v1.4〕 기록 당시 세부 단계']
  place varchar(60) [null, note: '〔v1.4〕 장소(직접 입력)']
  lat decimal(10,7) [null]
  lng decimal(10,7) [null]
  entry_type entry_type [not null, default: 'TAKEN_OUT', note: '〔v1.3〕 홈 카드·가운데 버튼']
  pack_photo_id bigint [null, ref: > media_files.id, note: '〔v1.3〕 담뱃갑 사진']
  product_id bigint [null, ref: > cigarette_products.id, note: '〔v1.4〕 담뱃갑 사진으로 알아낸 제품']
  before_photo_id bigint [null, ref: > media_files.id, note: '③⑤⑩ 한 개비 사진 = 판정 기준 (〔v1.3〕 가운데 버튼 시작은 null)']
  wants_to_smoke boolean [null, note: '〔v1.3〕 피우고 싶으신가요?']
  deep_breath_done boolean [not null, default: false, note: '〔v1.3〕 심호흡 3번']
  extended boolean [null, note: '〔v1.3〕 3분 더 이어가기 선택']
  lit_at timestamp [null, note: '〔v1.3〕 불 붙인 시각']
  finish_type finish_type [null, note: '〔v1.3〕 다 피움 / 중간에 끔']
  after_mood varchar(30) [null, note: '〔v1.3〕 명상 뒤 지금 마음']
  mood varchar(30) [null, note: '〔v1.4〕 그때 마음']
  video_id bigint [null, ref: > media_files.id, note: '④ 피우는 모습 영상']
  delay_planned_sec int [null, note: '⑤ 안내 대기 시간 (Ⅱ)']
  delay_actual_sec int [null, note: '⑥⑦ 실제 기다린 시간']
  meditation_session_id bigint [null, ref: - meditation_sessions.id, note: '⑩ 흡연 전 명상 (Ⅲ·Ⅳ)']
  outcome smoking_outcome [null, note: '피움 / 피우지 않고 넣음 (⑥⑧⑫⑬)']
  after_photo_id bigint [null, ref: > media_files.id, note: '⑨ 남은 담배 사진']
  smoked_ratio smoked_ratio [null, note: '⑨ 자동 판정 결과']
  ratio_auto boolean [not null, default: true]
  quit_attempt_id bigint [null, ref: > quit_attempts.id, note: '⑯ 시도 중 흡연']
  effect_note_id bigint [null, ref: - voice_notes.id, note: '⑪ 효과 차이 음성']
  from_pre_alert boolean [not null, default: false, note: '⑰ 사전 명상 알림에서 시작']
  companion_context companion_context [null, note: '누구와: 혼자 / 함께 / 건너뜀']
  others_count smallint [not null, default: 0, note: '등록하지 않은 사람 수']
  client_id varchar(40) [unique, null, note: '〔v1.4〕 같은 요청 두 번 저장 방지']
  created_at timestamp [not null, default: `now()`]

  indexes {
    (user_id, taken_out_at)
    (user_id, outcome)
  }
}

// ===== 함께한 사람 =====
Table companions {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  nickname varchar(20) [not null, note: '별칭 (실명 대신 권장)']
  relation companion_relation [not null, default: 'OTHER']
  is_active boolean [not null, default: true, note: '삭제 시 false, 지난 기록은 유지']
  created_at timestamp [not null, default: `now()`]
}

Table smoking_event_companions {
  smoking_event_id bigint [not null, ref: > smoking_events.id]
  companion_id bigint [not null, ref: > companions.id]

  indexes {
    (smoking_event_id, companion_id) [pk]
  }
}

// ===== Ⅲ·Ⅳ 명상 =====
Table breathing_patterns {
  id bigint [pk, increment]
  code varchar(10) [unique, not null, note: '〔v1.3〕 T33 · T34 · T44 · T45 · T55 · T57 · T66 · T68 · DEEP']
  name varchar(50) [not null]
  inhale_sec int [not null]
  exhale_sec int [not null]
  inhale_ms int [not null, note: '〔v1.4〕 들숨(밀리초) — 2.5초처럼 소수 초']
  exhale_ms int [not null, note: '〔v1.4〕 날숨(밀리초)']
  hold_sec int [not null, default: 0, note: '확장용']
  hold_top_ms int [not null, default: 500, note: '〔v1.3〕 위에서 멈춤']
  hold_bottom_ms int [not null, default: 500, note: '〔v1.3〕 아래서 멈춤']
  unlock_stage stage_type [not null, default: 'RECORD', note: '〔v1.3〕 3·3·3·4는 RECORD, 나머지는 단계가 오르면']
  is_deep_breath boolean [not null, default: false, note: '〔v1.3〕 깊은 심호흡 3번 전용(2.5·1·5·1.5초)']
  sort_order int [not null]
}

Table frequency_presets {
  id bigint [pk, increment]
  user_id bigint [null, ref: > users.id, note: 'null = 기본 제공 프리셋']
  name varchar(50) [not null]
  frequency_hz decimal(8,2) [not null]
  volume int [not null, note: '0~100']
  background_sound varchar(50) [null]
  created_at timestamp [not null, default: `now()`]
}

Table meditation_sessions {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  trigger_type meditation_trigger [not null]
  mode meditation_mode [not null]
  pattern_id bigint [null, ref: > breathing_patterns.id]
  frequency_preset_id bigint [null, ref: > frequency_presets.id]
  freq_sequence_id bigint [null, ref: > freq_sequences.id, note: '〔v1.3〕']
  bgm_track_id bigint [null, ref: > bgm_tracks.id, note: '〔v1.3〕']
  smoking_event_id bigint [null, ref: > smoking_events.id, note: '〔v1.3〕 흡연 흐름에서 시작한 경우']
  after_mood varchar(30) [null, note: '〔v1.3〕 편안해요 · 그대로예요 · 더 피우고 싶어요']
  client_id varchar(40) [unique, null, note: '〔v1.4〕 같은 요청 두 번 저장 방지']
  planned_sec int [not null]
  actual_sec int [null]
  is_completed boolean [not null, default: false]
  breath_count int [null]
  counting_rounds int [null, note: '호흡세기 1~10 완료 바퀴 수']
  craving_before smallint [null, note: '0~10']
  craving_after smallint [null, note: '0~10']
  started_at timestamp [not null]
  ended_at timestamp [null]
}

// ===== Ⅳ. 금연 시도 =====
Table quit_attempts {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  attempt_no int [not null, note: '몇 번째 시도']
  started_at timestamp [not null]
  relapsed_at timestamp [null, note: '다시 피운 시각']
  duration_sec bigint [null, note: '다시 피우기까지 기간']
  status attempt_status [not null, default: 'ONGOING']

  indexes {
    (user_id, attempt_no) [unique]
  }
}

Table pre_meditation_alerts {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  time_of_day time [not null, note: '통계로 산출한 평소 흡연 시각']
  lead_min int [not null, note: '10 · 15 · 20 · 30 〔v1.3〕']
  meditation_min int [not null, default: 3, note: '3~5 기본, 7·8·10·15']
  enabled boolean [not null, default: true]
  computed_from date [not null, note: '통계 산출 시작일']
  computed_to date [not null, note: '통계 산출 종료일 (3~10일 범위)']
}

// ===== 집계 =====
Table reports {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  period_type report_period [not null]
  period_start timestamp [not null]
  period_end timestamp [not null]
  summary_json jsonb [not null, note: '흡연·구매·멈춤·중간에 끔·명상·이유·시간대·금연 시도 집계']
  sent_at timestamp [null]

  indexes {
    (user_id, period_type, period_start) [unique]
  }
}

// ===== 〔v1.3〕 가입 · 첫 설정 =====
Table user_identities {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  provider login_provider [not null]
  provider_uid varchar(191) [not null]
  created_at timestamp [not null, default: `now()`]
  indexes {
    (provider, provider_uid) [unique]
  }
}

Table consents {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  type consent_type [not null]
  agreed boolean [not null]
  agreed_at timestamp [not null, default: `now()`]
  version varchar(20) [not null, default: 'v1']
}

Table habit_profiles {
  id bigint [pk, increment]
  user_id bigint [unique, not null, ref: - users.id]
  daily_avg smallint [not null, note: '하루 평균 개비']
  product_type product_type [not null]
  usual_times varchar(200) [null, note: '아침 · 식사 뒤 · 쉬는 시간 · 술자리 · 운전 중 · 잠들기 전 (쉼표 구분)']
  intent varchar(30) [not null, note: '알아만 보기 · 줄이기 · 끊기']
  updated_at timestamp [not null, default: `now()`]
}

// ===== 〔v1.3〕 받음 기록 =====
Table received_cigarettes {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  giver_companion_id bigint [null, ref: > companions.id, note: '누구에게 (누적 횟수 계산)']
  giver_name varchar(20) [null, note: '등록하지 않은 사람']
  place varchar(100) [null]
  received_at timestamp [not null]
  mood varchar(30) [null]
  mood_other varchar(100) [null]
  purpose varchar(30) [null]
  purpose_other varchar(100) [null]
  photo_id bigint [null, ref: > media_files.id]
  client_id varchar(40) [unique, null, note: '〔v1.4〕 같은 요청 두 번 저장 방지']
  created_at timestamp [not null, default: `now()`]
}

// ===== 〔v1.3〕 배경음악 · 주파수 명상 =====
Table bgm_tracks {
  id bigint [pk, increment]
  user_id bigint [null, ref: > users.id, note: 'null = 기본 제공, 값 = 내 음악 불러오기']
  genre varchar(30) [not null, note: '클래식 · 피아노 · 자연 소리 · 앰비언트 · 현대 음악']
  title varchar(100) [not null]
  file_id bigint [not null, ref: > media_files.id]
  loop_sec int [null]
}

Table freq_sequences {
  id bigint [pk, increment]
  user_id bigint [null, ref: > users.id, note: 'null = 기본 곡선']
  title varchar(50) [not null]
  duration_sec int [not null]
  wave_mode wave_mode [not null, default: 'BINAURAL']
  carrier_hz smallint [not null, default: 160, note: '160 · 180 · 200 · 240 · 320 · 432']
  noise_type noise_type [not null, default: 'PINK']
  noise_volume decimal(3,2) [not null, default: 0.35]
  guide_mode guide_mode [not null, default: 'LIGHT']
  created_at timestamp [not null, default: `now()`]
}

Table freq_sequence_points {
  id bigint [pk, increment]
  sequence_id bigint [not null, ref: > freq_sequences.id]
  time_sec int [not null]
  beat_hz decimal(5,2) [not null, note: '출렁임 빠르기 1~48Hz · 30 이상 감마']
  phase_label varchar(50) [null, note: '예: 생각 가라앉히기']
  indexes {
    (sequence_id, time_sec) [unique]
  }
}

// ===== 〔v1.3〕 단계 · 금연 도전 · 도장 =====
Table user_stage_history {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  stage stage_type [not null]
  step smallint [not null, note: '세부 단계 1~18']
  is_auto boolean [not null, default: true, note: 'false = 사용자가 이전 단계로 돌아감']
  changed_at timestamp [not null, default: `now()`]
}

Table user_streaks {
  id bigint [pk, increment]
  user_id bigint [unique, not null, ref: - users.id]
  started_on date [not null]
  current_days int [not null, default: 0]
  best_days int [not null, default: 0]
  restart_count int [not null, default: 0, note: '본인만 봄']
  last_checked_on date [null, note: '오늘도 피우지 않았어요']
}

Table streak_milestones {
  id bigint [pk, increment]
  day int [unique, not null, note: '1·3·7·10·14·21·30·40·50·60·70·80·90·100·120·150·180·210, 이후 30일마다']
}

Table user_stamps {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  kind stamp_kind [not null]
  milestone_id bigint [null, ref: > streak_milestones.id]
  smoking_event_id bigint [null, ref: > smoking_events.id]
  stage stage_type [null]
  stamped_at timestamp [not null, default: `now()`]
}

Table ocr_scans {
  id bigint [pk, increment]
  user_id bigint [not null, ref: > users.id]
  kind varchar(10) [not null, note: 'PACK 담뱃갑 / RECEIPT 영수증']
  image_sha256 varchar(64) [not null, note: '같은 사진은 다시 읽지 않음']
  text_masked text [null, note: '개인정보를 가린 읽은 글자']
  result_json json [not null, note: '브랜드 · 가격 · 개수 정리 결과']
  product_id bigint [null, ref: > cigarette_products.id]
  smoking_event_id bigint [null, ref: > smoking_events.id]
  created_at timestamp [not null, default: `now()`]
  indexes {
    image_sha256
  }
  Note: '〔v1.4〕 사진 글자 읽기 결과 저장'
}
```

---

## 3. 관계 요약

```
users 1 ─ 1 user_settings
users 1 ─ N purchases ─ N:1 cigarette_products
                      ├ N:1 stores
                      └ 1:1 voice_notes (구매 이유)
users 1 ─ N smoking_events ─ N:1 media_files (꺼낼 때 사진, 영상, 남은 담배 사진)
                           ├ 1:1 meditation_sessions (흡연 전 명상)
                           ├ N:1 quit_attempts (시도 중 흡연)
                           └ 1:1 voice_notes (효과 차이)
voice_notes N ─ M note_categories (voice_note_categories)
users 1 ─ N meditation_sessions ─ N:1 breathing_patterns / frequency_presets
users 1 ─ N quit_attempts
users 1 ─ N pre_meditation_alerts
users 1 ─ N reports
users 1 ─ N push_subscriptions
users 1 ─ N user_identities / consents, 1 ─ 1 habit_profiles · user_streaks 〔v1.3〕
users 1 ─ N received_cigarettes ─ N:1 companions (누적 횟수) 〔v1.3〕
freq_sequences 1 ─ N freq_sequence_points, meditation_sessions N:1 freq_sequences · bgm_tracks 〔v1.3〕
users 1 ─ N user_stage_history / user_stamps ─ N:1 streak_milestones 〔v1.3〕
users 1 ─ N companions ─ N:M smoking_events (smoking_event_companions)
users 1 ─ N ocr_scans ─ N:1 cigarette_products, N:1 smoking_events 〔v1.4〕
smoking_events N ─ 1 cigarette_products (담뱃갑 사진으로 알아낸 제품) 〔v1.4〕
```

## 4. 세부 단계 ↔ 테이블 대응

| 세부 단계 | 기록되는 테이블·컬럼 |
|---|---|
| ① 구매 촬영 | purchases (product_id, price, purchased_at, lat/lng, store_id, photo_id, mood 〔v1.3〕) |
| ① 사진으로 브랜드·가격 〔v1.4〕 | ocr_scans (kind, image_sha256, result_json, product_id) |
| ① 받음 기록 〔v1.3〕 | received_cigarettes |
| ② 구매 이유 음성 | voice_notes (PURCHASE_REASON) + voice_note_categories, purchases.reason_note_id |
| ③ 꺼낸 담배 사진 | smoking_events (stage=RECORD, step 〔v1.4〕, entry_type, pack_photo_id, before_photo_id, product_id 〔v1.4〕, place 〔v1.4〕, taken_out_at) |
| 심호흡 3번 · 3분 더 〔v1.3〕 | smoking_events (wants_to_smoke, deep_breath_done, extended), meditation_sessions (CRAVING_FLOW) |
| ④ 피우는 영상 | smoking_events.video_id |
| 누구와 함께 (③⑤⑩⑯ 공통) | smoking_events (companion_context, others_count) + smoking_event_companions |
| ⑤⑥⑦ 대기 | smoking_events (stage=DELAY, delay_planned_sec, delay_actual_sec) |
| ⑧ 안 피우고 넣기 | smoking_events.outcome = NOT_SMOKED |
| ⑨ 남은 길이 | smoking_events (after_photo_id, smoked_ratio, ratio_auto) |
| ⑩ 명상 후 피우기 | meditation_sessions (BEFORE_SMOKING) + smoking_events.meditation_session_id |
| ⑪ 효과 차이 음성 | voice_notes (EFFECT_COMPARE) + smoking_events.effect_note_id |
| ⑫⑬ 명상 후 결과 | smoking_events.outcome (stage=MEDITATE) |
| ⑭ 흡연 간격 | smoking_events 집계 (taken_out_at 간격) |
| ⑮⑯ 금연 도전 | quit_attempts, user_streaks, smoking_events.quit_attempt_id |
| 도장 〔v1.3〕 | user_stamps (HELD_BACK · WELL_DONE · STAGE_UP · STREAK) |
| ⑰ 사전 명상 | pre_meditation_alerts, meditation_sessions (PRE_ALERT) |
| ⑱ 도장 · 성장 | user_streaks, user_stamps, streak_milestones, quit_attempts.duration_sec |
| 피드백 | reports, push_subscriptions |
| 내 기록 피드 | smoking_events·purchases·meditation_sessions를 시간순으로 모아 보여 줌 + media_files (thumbnail_key, memo) |
