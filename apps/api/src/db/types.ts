import type { ColumnType, Generated } from 'kysely';
import type {
  AssetStatusType,
  LanguageType,
  RecordStateType,
  UserRoleType,
} from '@geo-assets/shared';

/** Column types matching migrations/0001_schema.sql. */
type GeneratedTimestamp = ColumnType<Date, Date | undefined, Date>;

export interface UsersTable {
  id: Generated<string>;
  name: string;
  username: string;
  password_hash: string;
  role: Generated<UserRoleType>;
  state: Generated<RecordStateType>;
  failed_login_count: Generated<number>;
  locked_until: Date | null;
  last_sign_in_at: Date | null;
  preferred_lang: Generated<LanguageType>;
  created_at: GeneratedTimestamp;
  created_by: string | null;
  updated_at: GeneratedTimestamp;
  updated_by: string | null;
}

export interface SessionsTable {
  token_hash: Buffer;
  user_id: string;
  csrf_token: string;
  created_at: GeneratedTimestamp;
  last_seen_at: GeneratedTimestamp;
  absolute_expires_at: Date;
}

export interface CategoriesTable {
  id: Generated<string>;
  name_ar: string;
  name_en: string;
  state: Generated<RecordStateType>;
  created_at: GeneratedTimestamp;
  created_by: string | null;
  updated_at: GeneratedTimestamp;
  updated_by: string | null;
}

export interface AssetsTable {
  id: Generated<string>;
  number: string;
  name: string;
  name_norm: string;
  category_id: string;
  status: AssetStatusType;
  /** PostGIS geography: read and write it through ST_* functions, never as a raw value. */
  location: unknown;
  notes: string | null;
  image_key: string | null;
  thumb_key: string | null;
  registered_at: GeneratedTimestamp;
  version: Generated<number>;
  created_at: GeneratedTimestamp;
  created_by: string;
  updated_at: GeneratedTimestamp;
  updated_by: string;
  archived_at: Date | null;
  archived_by: string | null;
}

export interface UploadsTable {
  id: Generated<string>;
  object_key: string;
  thumb_key: string;
  mime: 'image/jpeg' | 'image/png';
  bytes: number;
  width: number;
  height: number;
  uploaded_by: string;
  asset_id: string | null;
  created_at: GeneratedTimestamp;
  expires_at: GeneratedTimestamp;
}

export interface ImageObjectsTable {
  key: string;
  content_type: string;
  body: Buffer;
  created_at: GeneratedTimestamp;
}

/** Failed sign-ins for names without an account; see migration 0005. */
export interface UnknownLoginsTable {
  username_hash: string;
  failures: number;
  locked_until: Date | null;
  updated_at: Date;
}

export interface SettingsTable {
  key: string;
  value: unknown;
  updated_at: GeneratedTimestamp;
  updated_by: string | null;
}

export interface Database {
  users: UsersTable;
  sessions: SessionsTable;
  categories: CategoriesTable;
  assets: AssetsTable;
  /** Active assets only; every normal read goes through this view. */
  assets_visible: AssetsTable;
  asset_number_sequence: { id: number; last_value: number };
  uploads: UploadsTable;
  image_objects: ImageObjectsTable;
  settings: SettingsTable;
  unknown_logins: UnknownLoginsTable;
}
