import { create } from 'zustand';

/** Kept out of the saved profile: writing there after a failed load would erase it. */
export const useProfileLoadStore = create<{ failed: boolean }>(() => ({ failed: false }));
