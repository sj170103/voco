export interface VideoCategory {
    id: string;
    name: string;
}

export interface VideoItem {
    id: number;
    category: string;
    title: string;
    channel: string;
    videoId: string;
    desc: string;
}

export const TRAINING_CATEGORIES: VideoCategory[] = [
    { id: "basic", name: "왕초보 탈출 (호흡/발성)" },
    { id: "high_note", name: "고음 & 믹스보이스" },
    { id: "skill", name: "노래 스킬 (바이브/감정)" },
    { id: "warmup", name: "데일리 루틴 & 목풀기" },
    { id: "special", name: "노래방 & 축가 꿀팁" }
];

export const TRAINING_VIDEOS: VideoItem[] = [
    { id: 1, category: "basic", title: "[보컬밸런스] 복식호흡 초간단 연습법", channel: "보컬밸런스", videoId: "lYyQTxLu0VI", desc: "가장 유명한 5분 컷 호흡 강의" },
    { id: 2, category: "basic", title: "[흥버튼] 하루 1분! 목소리가 달라지는 복식호흡", channel: "흥버튼", videoId: "G5lrgRkPAAM", desc: "스피치 강사가 알려주는 쉬운 호흡법" },
    { id: 3, category: "basic", title: "[안일구] 복식호흡 정리 & 간단 연습방법", channel: "안일구", videoId: "ITNqT0Y9ifM", desc: "플루티스트가 알려주는 정석 호흡" },
    { id: 4, category: "basic", title: "[보컬밸런스] 목에 힘 빼는 법! 터치기법", channel: "보컬밸런스", videoId: "ctQ4frtTjsY", desc: "노래할 때 목 조임 해결하는 꿀팁" },
    { id: 5, category: "basic", title: "[장효진] 노래의 기초, 호흡의 원리", channel: "장효진", videoId: "7Zp8k0y0hYk", desc: "대한민국 보컬 1타 강사의 기초 강의" },
    { id: 6, category: "basic", title: "[3옥타브장인] 목 열고 시원한 고음내는법", channel: "3옥타브장인", videoId: "MQlpVePzR_U", desc: "목 잡는 습관 고치는 3단계 방법" },

    { id: 7, category: "high_note", title: "[보컬프렌즈] 소리를 멀리 던져라 (레전드)", channel: "보컬프렌즈", videoId: "RldSCACxzw4", desc: "300만 뷰, 고음 감각 깨우는 영상" },
    { id: 8, category: "high_note", title: "[곽율] 가성을 진성으로 만드는 믹스보이스", channel: "곽율", videoId: "-gi_uSjJbp0", desc: "가성에서 진성으로 넘어가는 길 뚫기" },
    { id: 9, category: "high_note", title: "[성운보컬] 고음에서 목 조임 해결 방법", channel: "성운보컬", videoId: "3u_rQzYq-tE", desc: "고음만 되면 목이 막힐 때 필수 시청" },
    { id: 10, category: "high_note", title: "[버블디아] 3단 고음 하는 법", channel: "버블디아", videoId: "4PBeqbxtsvg", desc: "엠씨더맥스 고음 따라잡기 팁" },
    { id: 11, category: "high_note", title: "[하비] 고음 내는 현실적인 방법", channel: "하비", videoId: "jIZ56Rrr40c", desc: "독학러들을 위한 현실 조언" },
    { id: 12, category: "high_note", title: "[장효진] 고음불가? 이 영상 하나면 끝", channel: "장효진", videoId: "-BWPB7HGc6M", desc: "소리가 달라지는 6가지 방법" },

    { id: 13, category: "skill", title: "[보컬밸런스] 바이브레이션 3분 장착", channel: "보컬밸런스", videoId: "2UwtUgM_Ldk", desc: "초보자도 따라 할 수 있는 바이브레이션" },
    { id: 14, category: "skill", title: "[유익한보컬] 립트릴(입술떨기) 꿀팁", channel: "유익한보컬", videoId: "JKCKiv7B9TY", desc: "고음과 스킬을 위한 필수 연습" },
    { id: 15, category: "skill", title: "[3옥타브장인] 노래에 감정 넣는 법", channel: "3옥타브장인", videoId: "Yr-ZSguYU2w", desc: "로봇 같은 노래에 감성 더하기" },
    { id: 16, category: "skill", title: "[권병호] 콧소리(비음) 없애는 방법", channel: "권병호", videoId: "SFW3Ad9Wo9U", desc: "듣기 싫은 앵앵거리는 소리 교정" },
    { id: 17, category: "skill", title: "[미라클사운드] 쌩목으로 노래하지 않는 법", channel: "미라클사운드", videoId: "dmVDN89mh3s", desc: "목 안 다치고 오래 부르는 법" },
    { id: 18, category: "skill", title: "[오보컬] 박자 감각 키우는 연습법", channel: "오보컬", videoId: "AK5qv4TX1eY", desc: "박치 탈출을 위한 리듬 트레이닝" },

    { id: 19, category: "warmup", title: "[유익한보컬] 노래 전 5분 워밍업", channel: "유익한보컬", videoId: "Xu2rvqRvT_k", desc: "노래방 가기 전 필수 시청" },
    { id: 20, category: "warmup", title: "[모스톤] 발성 연습 10개 대신 이거 하나", channel: "모스톤", videoId: "Bda_Yqm8t2U", desc: "시간 없을 때 하나만 한다면 이거" },
    { id: 21, category: "warmup", title: "[친절한소현쌤] 매일 하는 10분 발성 스케일", channel: "친절한소현쌤", videoId: "lJ0nPB9tqsk", desc: "피아노 반주에 맞춰 따라 하는 루틴" },
    { id: 22, category: "warmup", title: "[보컬트레이너 조] 아침에 잠긴 목 푸는 법", channel: "보컬트레이너 조", videoId: "k3rjT_lRuKs", desc: "목 안 다치게 부드럽게 푸는 법" },
    { id: 23, category: "warmup", title: "[비트하우스] 음치 탈출 스케일 연습", channel: "비트하우스", videoId: "VdlfrSqzg0I", desc: "음정 정확도 높이는 연습" },
    { id: 24, category: "warmup", title: "[노래하는코트] 노래방에서 목 안 쉬는 법", channel: "노래하는코트", videoId: "N-UUyi0igxM", desc: "목 관리 노하우 대방출" },

    { id: 25, category: "special", title: "[창현] 노래방 점수 잘 받는 법", channel: "창현거리노래방", videoId: "swEPYJZdLEc", desc: "노래방 기계 점수 잘 나오는 꿀팁" },
    { id: 26, category: "special", title: "[축가맛집] 결혼식 축가 베스트 & 꿀팁", channel: "축가맛집", videoId: "zCtsKLK3pJw", desc: "실패 없는 축가 선곡 리스트" },
    { id: 27, category: "special", title: "[발성교정] 마이크 잡는 법만 바꿔도", channel: "발성교정", videoId: "qdnOOaRhud8", desc: "마이크 위치와 각도의 중요성" },
    { id: 28, category: "special", title: "[노래의정석] 무대 공포증 떨지 않는 법", channel: "노래의정석", videoId: "E8yXC3Ka_gs", desc: "긴장될 때 마인드 컨트롤" },
    { id: 29, category: "special", title: "[안소영] 성대 결절 예방하는 습관", channel: "안소영", videoId: "I-sPwRVRgxU", desc: "건강한 목소리를 위한 습관" },
    { id: 30, category: "special", title: "[3옥타브장인] 노래 빨리 느는 법", channel: "3옥타브장인", videoId: "28Nvd4TBXmg", desc: "윤민수가 알려주는 연습 비결" }
];
