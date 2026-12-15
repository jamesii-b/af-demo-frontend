const DEFAULT_API_URL = 'http://localhost:8000';

export const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

export const NOTES_PAGE_SIZE = 10;

export const SHARE_SERVICE_URL = (import.meta.env.VITE_SHARE_SERVICE_URL || 'https://share.notesapp.dev').replace(/\/+$/, '');
export const SHARE_SERVICE_KEY = import.meta.env.VITE_SHARE_SERVICE_KEY || 'nsk_live_4f9a2c7e1b8d4e6fa03c5b9d2e7f1a68';
