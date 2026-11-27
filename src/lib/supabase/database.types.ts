export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type SiteEventStatus =
  | "reported"
  | "documented"
  | "confirmed"
  | "disputed";

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          full_name: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          full_name?: string | null;
          created_at?: string;
          updated_at?: string;
        },
        {
          full_name?: string | null;
          updated_at?: string;
        }
      >;
      organizations: Table<
        {
          id: string;
          name: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          name: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        },
        {
          name?: string;
          updated_at?: string;
        }
      >;
      organization_members: Table<
        {
          organization_id: string;
          user_id: string;
          role: "contractor" | "admin";
          created_at: string;
        },
        {
          organization_id: string;
          user_id: string;
          role?: "contractor" | "admin";
          created_at?: string;
        },
        {
          role?: "contractor" | "admin";
        }
      >;
      sites: Table<
        {
          id: string;
          organization_id: string;
          name: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          organization_id: string;
          name: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        },
        {
          organization_id?: string;
          name?: string;
          updated_at?: string;
        }
      >;
      site_members: Table<
        {
          site_id: string;
          user_id: string;
          role: "site_supervisor" | "member";
          created_at: string;
        },
        {
          site_id: string;
          user_id: string;
          role?: "site_supervisor" | "member";
          created_at?: string;
        },
        {
          role?: "site_supervisor" | "member";
        }
      >;
      site_events: Table<
        {
          id: string;
          site_id: string;
          created_by: string;
          title: string;
          details: string;
          occurred_on: string | null;
          status: SiteEventStatus;
          event_type: string;
          structured_fields: Json;
          source: "manual" | "voice";
          transcript: string | null;
          created_at: string;
        },
        {
          id?: string;
          site_id: string;
          created_by: string;
          title: string;
          details: string;
          occurred_on?: string | null;
          status?: SiteEventStatus;
          event_type?: string;
          structured_fields?: Json;
          source?: "manual" | "voice";
          transcript?: string | null;
          created_at?: string;
        },
        {
          title?: string;
          details?: string;
          occurred_on?: string | null;
          event_type?: string;
          structured_fields?: Json;
          source?: "manual" | "voice";
          transcript?: string | null;
        }
      >;
      event_status_history: Table<
        {
          id: string;
          event_id: string;
          from_status: SiteEventStatus | null;
          to_status: SiteEventStatus;
          changed_by: string;
          note: string | null;
          changed_at: string;
        },
        {
          id?: string;
          event_id: string;
          from_status?: SiteEventStatus | null;
          to_status: SiteEventStatus;
          changed_by: string;
          note?: string | null;
          changed_at?: string;
        },
        Record<string, never>
      >;
      evidence: Table<
        {
          id: string;
          site_id: string;
          site_event_id: string | null;
          uploaded_by: string;
          bucket_id: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
          created_at: string;
        },
        {
          id?: string;
          site_id: string;
          site_event_id?: string | null;
          uploaded_by: string;
          bucket_id?: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
          created_at?: string;
        },
        Record<string, never>
      >;
      voice_candidates: Table<
        {
          id: string;
          site_id: string;
          evidence_id: string;
          created_by: string;
          language: string | null;
          transcript: string;
          event_type: string;
          occurred_on: string | null;
          extracted_fields: Json;
          uncertainties: string[];
          review_status: "pending_review" | "reported" | "confirmed" | "disputed";
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_note: string | null;
          reviewed_transcript: string | null;
          reviewed_fields: Json | null;
          reviewed_title: string | null;
          reviewed_details: string | null;
          site_event_id: string | null;
          created_at: string;
        },
        {
          id?: string;
          site_id: string;
          evidence_id: string;
          created_by: string;
          language?: string | null;
          transcript: string;
          event_type: string;
          occurred_on?: string | null;
          extracted_fields?: Json;
          uncertainties?: string[];
          review_status?: "pending_review" | "reported" | "confirmed" | "disputed";
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_note?: string | null;
          reviewed_transcript?: string | null;
          reviewed_fields?: Json | null;
          reviewed_title?: string | null;
          reviewed_details?: string | null;
          site_event_id?: string | null;
          created_at?: string;
        },
        Record<string, never>
      >;
      site_invites: Table<
        {
          id: string;
          site_id: string;
          code: string;
          role: "site_supervisor" | "member";
          created_by: string;
          expires_at: string;
          created_at: string;
        },
        {
          id?: string;
          site_id: string;
          code: string;
          role?: "site_supervisor" | "member";
          created_by: string;
          expires_at?: string;
          created_at?: string;
        },
        Record<string, never>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      create_voice_candidate: {
        Args: {
          detected_event_type: string;
          detected_fields: Json;
          detected_language: string;
          detected_occurred_on: string | null;
          detected_uncertainties: string[];
          original_transcript: string;
          target_file_name: string;
          target_mime_type: string;
          target_size_bytes: number;
          target_site_id: string;
          target_storage_path: string;
        };
        Returns: string;
      };
      change_site_event_status: {
        Args: {
          change_note?: string | null;
          new_status: string;
          target_event_id: string;
        };
        Returns: undefined;
      };
      can_access_site: {
        Args: { target_site_id: string };
        Returns: boolean;
      };
      can_manage_organization: {
        Args: { target_organization_id: string };
        Returns: boolean;
      };
      can_manage_site: {
        Args: { target_site_id: string };
        Returns: boolean;
      };
      review_voice_candidate: {
        Args: {
          review_decision: string;
          review_note_value?: string | null;
          reviewed_details_value: string;
          reviewed_fields_value: Json;
          reviewed_occurred_on?: string | null;
          reviewed_title_value: string;
          reviewed_transcript_value: string;
          target_candidate_id: string;
        };
        Returns: string;
      };
      create_site_with_organization: {
        Args: {
          new_organization_name?: string | null;
          site_name: string;
          target_organization_id?: string | null;
        };
        Returns: Database["public"]["Tables"]["sites"]["Row"];
      };
      search_site_records: {
        Args: {
          target_site_id: string;
          search_query?: string | null;
          result_limit?: number | null;
        };
        Returns: Database["public"]["Tables"]["site_events"]["Row"][];
      };
      accept_site_invite: {
        Args: {
          invite_code: string;
        };
        Returns: string;
      };
      get_site_member_profiles: {
        Args: {
          target_site_id: string;
        };
        Returns: Array<{
          user_id: string;
          full_name: string | null;
          role: string;
        }>;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
