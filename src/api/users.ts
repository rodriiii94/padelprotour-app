import { apiFetch } from './client';
import type { Paginated, PlayerProfile, PublicUserSummary } from './types';

export function getPlayerProfile(id: number): Promise<PlayerProfile> {
  return apiFetch<PlayerProfile>(`/users/${id}`);
}

export function followUser(id: number): Promise<void> {
  return apiFetch<void>(`/users/${id}/follow`, { method: 'POST' });
}

export function unfollowUser(id: number): Promise<void> {
  return apiFetch<void>(`/users/${id}/follow`, { method: 'DELETE' });
}

export function blockUser(id: number): Promise<void> {
  return apiFetch<void>(`/users/${id}/block`, { method: 'POST' });
}

export function unblockUser(id: number): Promise<void> {
  return apiFetch<void>(`/users/${id}/block`, { method: 'DELETE' });
}

export function reportUser(id: number): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/users/${id}/report`, { method: 'POST' });
}

export function listFollowers(id: number, page = 1): Promise<Paginated<PublicUserSummary>> {
  return apiFetch<Paginated<PublicUserSummary>>(`/users/${id}/followers?page=${page}`);
}

export function listFollowing(id: number, page = 1): Promise<Paginated<PublicUserSummary>> {
  return apiFetch<Paginated<PublicUserSummary>>(`/users/${id}/following?page=${page}`);
}
