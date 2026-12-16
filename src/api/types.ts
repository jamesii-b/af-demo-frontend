export type Role = 'user' | 'admin';

export interface User {
  id: number;
  username: string;
  email: string;
  role: Role;
  created_at: string;
}

export interface Note {
  id: number;
  title: string;
  body: string;
  owner_id: number;
  created_at: string;
  updated_at: string;
}

export interface NoteList {
  items: Note[];
  total: number;
}

export interface NoteInput {
  title: string;
  body: string;
}

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
}

export interface LoginInput {
  username: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: 'bearer';
}

export interface Pagination {
  page: number;
  pageSize: number;
}

export interface ShareLink {
  url: string;
  expires_at: string;
}
