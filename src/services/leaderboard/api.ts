import { call, forgetSignIn } from './client';

export type BoardScope = 'global' | 'friends';
export type BoardPeriod = 'day' | 'week' | 'all';

export interface LeaderboardProfile {
  display_name: string;
  friend_code: string;
  is_public: boolean;
  joined_at: string;
}

export interface BoardEntry {
  rank: number;
  name: string;
  minutes: number;
  sessions: number;
  me: boolean;
}

export interface Board {
  scope: BoardScope;
  period: BoardPeriod;
  /** When the day or week ends. Null for all time. */
  ends_at: string | null;
  entries: BoardEntry[];
  total: number;
  me: {
    /** Null when the person isn't on this board. */
    rank: number | null;
    minutes: number;
    sessions: number;
    /** The total of the person one place above, which can equal this one. Null in first place or off the board. */
    next_minutes: number | null;
    is_public: boolean;
  };
}

export interface Friend {
  id: string;
  name: string;
  status: 'friend' | 'incoming' | 'outgoing';
}

export interface SessionResult {
  status: 'completed' | 'cancelled' | 'expired';
  counted_minutes: number;
  daily_limit_reached?: boolean;
}

export const PAGE_SIZE = 20;

export const getProfile = () => call<LeaderboardProfile | null>('get_my_profile');

export const join = (displayName: string, isPublic: boolean) =>
  call<LeaderboardProfile>('join_leaderboard', { p_display_name: displayName, p_is_public: isPublic });

export const updateProfile = (displayName: string, isPublic: boolean) =>
  call<LeaderboardProfile>('update_my_profile', { p_display_name: displayName, p_is_public: isPublic });

export async function deleteAccount(): Promise<void> {
  await call<null>('delete_my_account');
  await forgetSignIn();
}

export const startSession = (minutes: number) => call<string>('start_focus_session', { p_planned_minutes: minutes });
export const completeSession = (id: string) => call<SessionResult>('complete_focus_session', { p_session_id: id });
export const cancelSession = () => call<null>('cancel_focus_session');

export const getBoard = (scope: BoardScope, period: BoardPeriod, offset = 0) =>
  call<Board>('get_leaderboard', { p_scope: scope, p_period: period, p_limit: PAGE_SIZE, p_offset: offset });

export const listFriends = () => call<Friend[]>('list_friends');
export const sendFriendRequest = (code: string) =>
  call<{ status: 'friend' | 'outgoing'; name: string }>('send_friend_request', { p_code: code });
export const respondToFriend = (id: string, accept: boolean) =>
  call<null>('respond_friend_request', { p_friendship_id: id, p_accept: accept });
export const removeFriend = (id: string) => call<null>('remove_friend', { p_friendship_id: id });
