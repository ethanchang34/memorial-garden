export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          time_zone: string;
          time_zone_changed_at: string | null;
          locale: string;
          is_admin: boolean;
          status: 'active' | 'suspended' | 'banned';
          created_at: string;
          notify_notes: boolean;
          notify_voice_memos: boolean;
          notify_flower_messages: boolean;
          notify_daily_summary: boolean;
        };
        Insert: never;
        Update: {
          display_name?: string;
          locale?: string;
          notify_notes?: boolean;
          notify_voice_memos?: boolean;
          notify_flower_messages?: boolean;
          notify_daily_summary?: boolean;
        };
        Relationships: [];
      };
      memorials: {
        Row: {
          id: string;
          slug: string;
          owner_id: string | null;
          full_name: string;
          born_date: string | null;
          born_precision: 'day' | 'month' | 'year' | 'circa' | null;
          died_date: string;
          died_precision: 'day' | 'month' | 'year' | 'circa';
          epitaph: string | null;
          life_story: string | null;
          kind: 'person' | 'pet';
          visibility: 'public';
          status: 'draft' | 'published' | 'hidden' | 'removed' | 'deleted';
          created_at: string;
          updated_at: string;
          published_at: string | null;
          last_cleaned_at: string | null;
          stone_photo_id: string | null;
          companion:
            | 'cat_calico'
            | 'cat_tabby'
            | 'cat_ginger'
            | 'cat_black'
            | 'cat_tuxedo'
            | 'cat_grey'
            | 'bird_sparrow'
            | 'bird_robin'
            | 'bird_bluebird'
            | 'dog_corgi'
            | 'dog_corgi_tricolor'
            | 'dog_golden'
            | 'dog_lab_yellow'
            | 'dog_lab_black'
            | 'dog_lab_chocolate'
            | 'dog_shepherd'
            | 'dog_beagle'
            | 'dog_dachshund'
            | 'dog_pug'
            | 'dog_husky'
            | 'dog_collie'
            | 'dog_mixed'
            | 'rabbit_brown'
            | 'rabbit_white'
            | 'rabbit_grey'
            | 'rabbit_black'
            | 'rabbit_dutch'
            | 'none';
          stone_shape: string;
          stone_carving: string;
          deleted_at: string | null;
        };
        Insert: {
          owner_id: string;
          full_name: string;
          born_date?: string | null;
          born_precision?: 'day' | 'month' | 'year' | 'circa' | null;
          died_date: string;
          died_precision: 'day' | 'month' | 'year' | 'circa';
          epitaph?: string | null;
          kind?: 'person' | 'pet';
        };
        Update: {
          full_name?: string;
          born_date?: string | null;
          born_precision?: 'day' | 'month' | 'year' | 'circa' | null;
          died_date?: string;
          died_precision?: 'day' | 'month' | 'year' | 'circa';
          epitaph?: string | null;
          life_story?: string | null;
          companion?:
            | 'cat_calico'
            | 'cat_tabby'
            | 'cat_ginger'
            | 'cat_black'
            | 'cat_tuxedo'
            | 'cat_grey'
            | 'bird_sparrow'
            | 'bird_robin'
            | 'bird_bluebird'
            | 'dog_corgi'
            | 'dog_corgi_tricolor'
            | 'dog_golden'
            | 'dog_lab_yellow'
            | 'dog_lab_black'
            | 'dog_lab_chocolate'
            | 'dog_shepherd'
            | 'dog_beagle'
            | 'dog_dachshund'
            | 'dog_pug'
            | 'dog_husky'
            | 'dog_collie'
            | 'dog_mixed'
            | 'rabbit_brown'
            | 'rabbit_white'
            | 'rabbit_grey'
            | 'rabbit_black'
            | 'rabbit_dutch'
            | 'none';
          stone_shape?: string;
          stone_carving?: string;
        };
        Relationships: [];
      };
      notes: {
        Row: {
          id: string;
          memorial_id: string;
          author_id: string;
          body: string;
          status: 'visible' | 'hidden_by_owner' | 'removed';
          created_at: string;
          edited_at: string | null;
        };
        Insert: {
          memorial_id: string;
          author_id: string;
          body: string;
        };
        Update: {
          body?: string;
        };
        Relationships: [];
      };
      voice_memos: {
        Row: {
          id: string;
          memorial_id: string;
          author_id: string;
          content_type: 'audio/webm' | 'audio/mp4';
          duration_ms: number;
          waveform: number[] | null;
          status: 'pending' | 'visible' | 'hidden_by_owner' | 'removed';
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      favorites: {
        Row: {
          user_id: string;
          memorial_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          memorial_id: string;
        };
        Update: never;
        Relationships: [];
      };
      memorial_photos: {
        Row: {
          id: string;
          memorial_id: string;
          caption: string | null;
          width: number;
          height: number;
          status: 'pending' | 'visible' | 'hidden' | 'removed';
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      set_time_zone: {
        Args: { requested_time_zone: string };
        Returns: string;
      };
      publish_memorial: {
        Args: { memorial_id: string };
        Returns: string;
      };
      set_memorial_resting: {
        Args: { memorial_id: string; resting: boolean };
        Returns: string;
      };
      delete_resting_garden: {
        Args: { memorial_id: string; confirm_name: string };
        Returns: string;
      };
      restore_deleted_garden: {
        Args: { memorial_id: string };
        Returns: string;
      };
      memorial_is_resting: {
        Args: { slug: string };
        Returns: boolean;
      };
      delete_draft: {
        Args: { memorial_id: string };
        Returns: undefined;
      };
      set_memo_hidden: {
        Args: { memo: string; hidden: boolean };
        Returns: undefined;
      };
      set_stone_photo: {
        Args: { target_memorial: string; photo: string | null };
        Returns: undefined;
      };
      set_photo_hidden: {
        Args: { photo: string; hidden: boolean };
        Returns: undefined;
      };
      admin_media_report_queue: {
        Args: Record<PropertyKey, never>;
        Returns: {
          target_type: 'photo' | 'voice_memo';
          target_id: string;
          status: string;
          caption: string | null;
          duration_ms: number | null;
          created_at: string;
          author_id: string | null;
          author_name: string | null;
          author_status: string | null;
          memorial_slug: string;
          memorial_name: string;
          report_count: number;
          reasons: string[];
          details: string[];
          first_reported_at: string;
        }[];
      };
      admin_resolve_media_reports: {
        Args: { kind: string; target: string; decision: string; reason: string };
        Returns: number;
      };
      admin_memorial_report_queue: {
        Args: Record<PropertyKey, never>;
        Returns: {
          memorial_id: string;
          memorial_slug: string;
          memorial_name: string;
          epitaph: string | null;
          status: string;
          created_at: string;
          owner_id: string | null;
          owner_name: string | null;
          owner_status: string | null;
          report_count: number;
          reasons: string[];
          details: string[];
          first_reported_at: string;
        }[];
      };
      admin_resolve_memorial_reports: {
        Args: { target: string; decision: string; reason: string };
        Returns: number;
      };
      admin_name_report_queue: {
        Args: Record<PropertyKey, never>;
        Returns: {
          profile_id: string;
          display_name: string;
          status: string;
          report_count: number;
          reasons: string[];
          details: string[];
          first_reported_at: string;
        }[];
      };
      admin_resolve_name_reports: {
        Args: { target: string; decision: string; reason: string };
        Returns: number;
      };
      admin_storage: {
        Args: Record<PropertyKey, never>;
        Returns: {
          used_bytes: number;
          cap_bytes: number;
          warn_bytes: number;
          photos: number;
          trash: number;
          memos: number;
        }[];
      };
      admin_set_storage_cap: {
        Args: { cap_gb: number; reason: string };
        Returns: undefined;
      };
      gardens_needing_love: {
        Args: { max_items?: number };
        Returns: Database['public']['Tables']['memorials']['Row'][];
      };
      my_favorites: {
        Args: Record<PropertyKey, never>;
        Returns: Database['public']['Tables']['memorials']['Row'][];
      };
      my_notifications: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          kind: 'note' | 'voice_memo' | 'flower_message' | 'daily_summary';
          memorial_slug: string;
          memorial_name: string;
          actor_name: string | null;
          counts: { candles: number; flowers: number; incense: number; cleanings: number } | null;
          created_at: string;
          read_at: string | null;
        }[];
      };
      mark_notifications_read: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      search_memorials: {
        Args: { query: string };
        Returns: Database['public']['Tables']['memorials']['Row'][];
      };
      submit_support_request: {
        Args: {
          email: string;
          category: string;
          subject: string;
          message: string;
          memorial_link?: string | null;
        };
        Returns: string;
      };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      public_display_names: {
        Args: { user_ids: string[] };
        Returns: { id: string; display_name: string }[];
      };
      candle_state: {
        Args: { target_memorial: string };
        Returns: { lit_count: number; lit_until: string | null; lit_today: boolean }[];
      };
      set_note_hidden: {
        Args: { note_id: string; hidden: boolean };
        Returns: string;
      };
      stone_state: {
        Args: { target_memorial: string };
        Returns: { dirty_since: string | null; cleaned_today: boolean }[];
      };
      clean_stone: {
        Args: { target_memorial: string };
        Returns: { dirty_since: string | null; cleaned_today: boolean }[];
      };
      light_candle: {
        Args: { target_memorial: string };
        Returns: { lit_count: number; lit_until: string | null; lit_today: boolean }[];
      };
      incense_state: {
        Args: { target_memorial: string };
        Returns: { lit_count: number; lit_until: string | null; lit_today: boolean }[];
      };
      light_incense: {
        Args: { target_memorial: string };
        Returns: { lit_count: number; lit_until: string | null; lit_today: boolean }[];
      };
      flower_state: {
        Args: { target_memorial: string };
        Returns: { flower_types: string[]; bloom_until: string | null; placed_today: boolean }[];
      };
      place_flower: {
        Args: { target_memorial: string; chosen_type: string; note?: string };
        Returns: { flower_types: string[]; bloom_until: string | null; placed_today: boolean }[];
      };
      admin_report_queue: {
        Args: Record<string, never>;
        Returns: {
          note_id: string;
          note_body: string;
          note_status: string;
          note_created_at: string;
          author_id: string | null;
          author_name: string | null;
          author_status: string | null;
          memorial_slug: string;
          memorial_name: string;
          report_count: number;
          reasons: string[];
          details: string[];
          first_reported_at: string;
        }[];
      };
      admin_resolve_note_reports: {
        Args: { target_note: string; decision: string; reason: string };
        Returns: number;
      };
      report_content: {
        Args: { target_type: string; target_id: string; reason: string; details?: string };
        Returns: string;
      };
      undo_flower: {
        Args: { target_memorial: string };
        Returns: { flower_types: string[]; bloom_until: string | null; placed_today: boolean }[];
      };
      flower_credits: {
        Args: { target_memorial: string };
        Returns: {
          stem: number;
          flower_id: string;
          flower_type: string;
          giver_name: string | null;
          placed_at: string;
          message: string | null;
          message_hidden: boolean;
          mine: boolean;
        }[];
      };
      set_flower_message_hidden: {
        Args: { target_flower: string; hidden: boolean };
        Returns: boolean;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
