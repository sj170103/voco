from typing import Dict, List
from .schemas import PracticeStep

TAG_ROUTINES: Dict[str, List[PracticeStep]] = {
    "Pitch": [
        PracticeStep(
            title="기준음 유지 연습",
            description="튜너 앱으로 기준음 하나 정하고, 5분 동안 그 음을 길게 유지합니다.",
            duration_minutes=5,
            tags=["Pitch"]
        ),
        PracticeStep(
            title="스케일 연습",
            description="도-미-솔-미-도 스케일을 천천히 정확한 음정으로 10회 반복하세요.",
            duration_minutes=5,
            tags=["Pitch"]
        ),
        PracticeStep(
            title="멜로디 매칭",
            description="좋아하는 노래의 한 소절을 피아노 앱으로 멜로디를 치며 음정을 맞춰보세요.",
            duration_minutes=10,
            tags=["Pitch"]
        )
    ],
    "Breath": [
        PracticeStep(
            title="4-4-8 호흡법",
            description="4초 들이마시기, 4초 멈추기, 8초 내쉬기를 5분 반복합니다.",
            duration_minutes=5,
            tags=["Breath"]
        ),
        PracticeStep(
            title="립 트릴",
            description="입술 떨기(Lip Trill)로 노래 한 곡을 끝까지 부르며 호흡을 일정하게 뱉으세요.",
            duration_minutes=5,
            tags=["Breath"]
        ),
        PracticeStep(
            title="복식 호흡",
            description="누워서 배 위에 책을 올리고, 숨을 쉴 때 책이 올라오는 것을 느끼며 복식호흡을 연습하세요.",
            duration_minutes=5,
            tags=["Breath"]
        )
    ],
    "Rhythm": [
        PracticeStep(
            title="리듬 치기",
            description="메트로놈을 켜고 박수를 치며 리듬만 먼저 익힌 뒤, 그 위에 멜로디를 얹어 부르는 연습을 10분간 해보세요.",
            duration_minutes=10,
            tags=["Rhythm"]
        ),
        PracticeStep(
            title="강약 조절",
            description="노래를 들으며 강박에 맞춰 발을 구르고, 약박에 맞춰 손뼉을 쳐보세요.",
            duration_minutes=5,
            tags=["Rhythm"]
        ),
        PracticeStep(
            title="랩 하듯 읽기",
            description="가사를 리듬에 맞춰 랩 하듯이 읽어보며 리듬감을 익히세요.",
            duration_minutes=5,
            tags=["Rhythm"]
        )
    ],
    "Expression": [
        PracticeStep(
            title="가사 낭독",
            description="가사를 소리 내어 읽은 뒤, 의미를 살려 말하듯이 멜로디 없이 표현해 보고, 그 느낌을 유지한 채로 노래합니다.",
            duration_minutes=5,
            tags=["Expression"]
        ),
        PracticeStep(
            title="거울 연습",
            description="거울을 보며 노래할 때의 표정을 확인하고, 가사 내용에 맞는 표정을 지어보세요.",
            duration_minutes=5,
            tags=["Expression"]
        ),
        PracticeStep(
            title="감정 이입",
            description="가사의 주인공이 되었다고 상상하고, 감정을 담아 대사하듯이 연습해보세요.",
            duration_minutes=5,
            tags=["Expression"]
        )
    ]
}

def build_practice_routine(tags: List[str], max_steps: int = 3) -> List[PracticeStep]:
    """
    Returns a list of practice routines based on the provided tags.
    Selects up to max_steps routines total, prioritizing the first few tags.
    """
    routines: List[PracticeStep] = []
    
    # Fallback if no tags
    if not tags:
        # Default mix
        if "Breath" in TAG_ROUTINES:
            routines.append(TAG_ROUTINES["Breath"][0])
        if "Pitch" in TAG_ROUTINES:
            routines.append(TAG_ROUTINES["Pitch"][0])
        return routines[:max_steps]

    # Collect routines from tags
    for tag in tags:
        # Case insensitive match attempt if needed, but assuming strict for now based on prompt
        # If tag comes from LLM, it might be lowercase. Let's normalize to Title Case for lookup
        normalized_tag = tag.capitalize()
        
        if normalized_tag in TAG_ROUTINES:
            # Add the first routine from this tag's list that isn't already included
            available = TAG_ROUTINES[normalized_tag]
            for r in available:
                if r not in routines:
                    routines.append(r)
                    break # Take one per tag iteration
            
            if len(routines) >= max_steps:
                break
    
    # Fill up if needed
    if len(routines) < max_steps and tags:
        primary_tag = tags[0].capitalize()
        if primary_tag in TAG_ROUTINES:
            available = TAG_ROUTINES[primary_tag]
            for r in available:
                if r not in routines:
                    routines.append(r)
                    if len(routines) >= max_steps:
                        break

    return routines[:max_steps]
