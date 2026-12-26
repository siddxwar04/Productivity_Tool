const MESSAGES: Record<string, string> = {
  OFFLINE: "Couldn't reach the leaderboard. Check your connection, then try again.",
  UNAVAILABLE: "The leaderboard isn't switched on yet.",
  NOT_JOINED: "You haven't joined the leaderboard on this device.",
  NAME_LENGTH: 'Use a name between 2 and 20 characters.',
  NAME_CHARACTERS: "A name can't contain @, /, \\, :, < or >.",
  CODE_NOT_FOUND: 'Nobody has that code. Check it with your friend.',
  CODE_IS_YOURS: "That's your own code.",
  ALREADY_FRIENDS: "You're already friends.",
  ALREADY_SENT: "You've already asked. They haven't answered yet.",
  TOO_MANY_REQUESTS: 'You have 20 requests waiting. Take one back before sending more.',
  TOO_MANY_FRIENDS: 'You can have up to 100 friends.',
  NO_REQUEST: 'That request is no longer there.',
  NO_FRIEND: 'That friend is no longer on your list.',
};

/** Says what went wrong in words a person can act on. */
export function explain(error: unknown): string {
  const code = error instanceof Error ? error.message : '';
  return MESSAGES[code] ?? MESSAGES.OFFLINE;
}
