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
    };
    Views: Record<string, never>;
    Functions: {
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
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
