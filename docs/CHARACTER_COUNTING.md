# Short-post character counting

Default limit: **280** (env `POST_CHAR_LIMIT`).

## Rules

1. Count **Unicode grapheme clusters** (user-perceived characters), not UTF-16 code units or code points alone.
2. `http://` and `https://` URLs count as a fixed **23** graphemes regardless of length.
3. Leading/trailing whitespace is trimmed before counting; internal whitespace counts.
4. Mentions (`@handle`) and hashtags (`#tag`) count as their grapheme length.

Implementation: `src/lib/utils/text.ts` (`countPostCharacters`).
