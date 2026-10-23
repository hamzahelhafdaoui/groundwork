# API overview

Base URL: same origin. Session auth via Better Auth cookies (`/api/auth/*`).

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | no | DB + integration status |
| GET | `/api/feed?mode=following\|discover\|mutual_aid` | following: yes | Feeds |
| GET/POST | `/api/posts` | POST yes | Read/create posts & threads |
| POST | `/api/posts/:id/like` | yes | Toggle like |
| POST | `/api/posts/:id/repost` | yes | Repost / quote |
| GET | `/api/users/:handle` | optional | Profile + tabs |
| POST/DELETE | `/api/users/:handle/follow` | yes | Follow / unfollow |
| POST | `/api/users/:handle/block` | yes | Block |
| GET/POST | `/api/articles` | POST yes | List / save / publish |
| GET | `/api/articles/:id` | optional | Article (ACL enforced) |
| GET/POST | `/api/campaigns` | POST yes | Campaigns |
| GET | `/api/campaigns/:id` | optional | Campaign detail |
| GET/POST | `/api/videos` | POST yes | Videos |
| PUT | `/api/videos/:id/upload` | yes | Upload bytes |
| GET/POST | `/api/pdfs` | POST yes | Library |
| GET/POST | `/api/pdfs/:id` | POST yes | Detail + discussion |
| GET/POST | `/api/training` | POST yes | Rooms |
| POST | `/api/training/:id/token` | yes | LiveKit token |
| GET | `/api/messages/status` | optional | Matrix availability |
| GET/POST | `/api/notifications` | yes | Notifications |
| GET/POST | `/api/bookmarks` | yes | Bookmarks |
| POST/PATCH | `/api/discover/feedback` | yes | Why / show less / prefs |
| POST | `/api/reports` | yes | Reports |
| POST | `/api/media/upload` | yes | Image upload |
| GET | `/api/media/*` | ACL | Authorized media |

Protected media returns **403** for unauthorized callers — not only hidden UI.
