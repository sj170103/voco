export interface ChunkSummary {
  chunk_id: number;
  start_time: number;
  end_time: number;
  label: string;
  confidence: number;
  attention?: number[] | null;
  stats?: Record<string, number> | null;
}

export interface AnalysisResult {
  grade: string;
  score: number;
  prob: number;
  feedback: string;
  dashboard_url?: string;
  chunk_summary: ChunkSummary[];
}
