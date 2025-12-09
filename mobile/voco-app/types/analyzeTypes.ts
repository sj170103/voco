export type PracticeTag = 'Pitch' | 'Breath' | 'Rhythm' | 'Expression';

export interface ChunkSummary {
  chunk_id: number;
  start_time: number;
  end_time: number;
  label: string;
  confidence: number;
  attention?: number[] | null;
  stats?: Record<string, number> | null;
  pitch_level?: string | null;
  volume_level?: string | null;
  tempo_level?: string | null;
  no_vocal_reason?: string;
  pitch_accuracy?: number; // 0.0 to 1.0 (Vocal f0 vs MR Chroma)
  rhythm_accuracy?: number; // 0.0 to 1.0 (Vocal Onset vs MR Beat)
}

export interface PracticeStep {
  title: string;
  description: string;
  duration_minutes?: number;
  tags: string[];
}

export interface AnalysisResult {
  grade: string;
  score: number;
  prob: number;
  feedback: string;
  dashboard_url?: string;
  chunk_summary: ChunkSummary[];
  tags?: string[];
  practice_routine?: PracticeStep[];
}
