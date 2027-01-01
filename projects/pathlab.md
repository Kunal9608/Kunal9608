# PathLab OS

[Back to Kunal’s portfolio](https://github.com/Kunal9608) · Laboratory information system · Private source

A receptionist submits a registration, the connection drops, and the browser receives no confirmation. The lab needs to know whether the registration went through before someone creates a second record.

## Retrying a registration

I used IndexedDB to queue pending registrations in the browser. Each registration keeps its own idempotency key across retries. The FastAPI service uses that key to recognise a request it has already handled.

```mermaid
flowchart TD
    A[Queue a registration in IndexedDB] --> B[Submit with its original key]
    B --> C{Already processed?}
    C -->|Yes| D[Return the existing result]
    C -->|No| E[Create the registration in PostgreSQL]
    D --> F{Confirmation received?}
    E --> F
    F -->|Yes| G[Clear the pending entry]
    F -->|No| H[Keep the entry for retry]
    H --> B
```

A new registration gets a fresh key. A retry reuses the previous key, even if the first request succeeded on the server and only the response was lost.

## Preparing a lab report

A report can include several tests, each with its own parameters. Loading those parameters one test at a time caused an N+1 query problem. I changed the SQLAlchemy read path to fetch the related data together. I also moved PDF generation outside the patient record lock so rendering does not hold up other work on that record.

## What I worked on

| Area | Implementation |
| --- | --- |
| Clinical workflows | Role-based FastAPI endpoints for registration, test orders, billing and reports |
| Persistence | PostgreSQL and SQLAlchemy for records, IndexedDB for pending browser submissions |
| Operations | Redis, Docker and PDF generation |

## Checks for this design

- Repeat a submission with the same key after a lost response and check that only one registration exists.
- Submit two distinct registrations with similar details and check that both are retained.
- Compare database query counts for small and large reports to catch a return of per-test queries.

This overview uses a hypothetical workflow. It contains no patient records or internal deployment details.
