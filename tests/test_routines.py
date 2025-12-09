import sys
import os

# Add backend/src to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend/src')))

from voco.routines import build_practice_routine, TAG_ROUTINES

def test_build_practice_routine():
    print("Testing build_practice_routine...")
    
    # Test 1: Single tag
    tags = ["Pitch"]
    routine = build_practice_routine(tags)
    print(f"Tags: {tags}")
    print(f"Routine: {[r.title for r in routine]}")
    assert len(routine) <= 3
    assert routine[0].title in [r.title for r in TAG_ROUTINES["Pitch"]]
    
    # Test 2: Multiple tags
    tags = ["Breath", "Rhythm"]
    routine = build_practice_routine(tags)
    print(f"Tags: {tags}")
    print(f"Routine: {[r.title for r in routine]}")
    assert len(routine) <= 3
    # Check if we got at least one from Breath and one from Rhythm (if available)
    titles = [r.title for r in routine]
    breath_titles = [r.title for r in TAG_ROUTINES["Breath"]]
    rhythm_titles = [r.title for r in TAG_ROUTINES["Rhythm"]]
    
    assert any(t in breath_titles for t in titles)
    assert any(t in rhythm_titles for t in titles)
    
    # Test 3: No tags (Fallback)
    tags = []
    routine = build_practice_routine(tags)
    print(f"Tags: {tags}")
    print(f"Routine: {[r.title for r in routine]}")
    assert len(routine) > 0
    
    print("All tests passed!")

if __name__ == "__main__":
    test_build_practice_routine()
