// Database types aligned with the checked-in supabase/schema.sql.
import type { Track } from "@/hooks/usePlayback";

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: [];
};

type StoredAlbum = { id: string; title: string; artist: string; albumArt: string };

export interface Database {
  public: {
    Tables: {
      liked_songs: Table<
        { id: string; user_id: string; track_id: string; track_data: Track; created_at: string | null },
        { id?: string; user_id: string; track_id: string; track_data: Track; created_at?: string | null }
      >;
      saved_albums: Table<
        { id: string; user_id: string; album_id: string; album_data: StoredAlbum; saved_at: string | null },
        { id?: string; user_id: string; album_id: string; album_data: StoredAlbum; saved_at?: string | null }
      >;
      playlists: Table<
        { id: string; user_id: string; name: string; description: string | null; cover_art: string | null;
          created_at: string | null; updated_at: string | null },
        { id: string; user_id: string; name: string; description?: string | null; cover_art?: string | null;
          created_at?: string | null; updated_at?: string | null }
      >;
      playlist_tracks: Table<
        { id: string; playlist_id: string; track_id: string; track_data: Track; position: number;
          added_at: string | null },
        { id?: string; playlist_id: string; track_id: string; track_data: Track; position?: number;
          added_at?: string | null }
      >;
      recently_played: Table<
        { id: string; user_id: string; track_id: string; track_data: Track; played_at: string | null },
        { id?: string; user_id: string; track_id: string; track_data: Track; played_at?: string | null }
      >;
      user_profiles: Table<
        { id: string; avatar_url: string | null; display_name: string | null; top_artists: Json;
          top_genres: Json; mood_history: string | null; daily_mix: Json; daily_mix_date: string | null;
          artist_weights: Json; genre_weights: Json; events: Json; updated_at: string | null },
        { id: string; avatar_url?: string | null; display_name?: string | null; top_artists?: Json;
          top_genres?: Json; mood_history?: string | null; daily_mix?: Json; daily_mix_date?: string | null;
          artist_weights?: Json; genre_weights?: Json; events?: Json; updated_at?: string | null }
      >;
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
  };
}
