# Deletion behavior

| Store | Behavior |
|---|---|
| PostgreSQL primary | Soft-delete timestamps, then hard-delete job |
| Search indexes | Remove on hard-delete (when search service attached) |
| Object storage | Async delete of owned objects |
| Backups | Age out on backup retention schedule — not instant |
| Client downloads | Cannot be erased by the service |
| Matrix | Account deactivation/removal via homeserver APIs; ciphertext may remain until homeserver retention |
| Redis queues | Job data ephemeral |

The product does not promise deletion outcomes the architecture cannot deliver.
