# Store only linked Workspace identities

Session Board derives each Session's Primary Workspace from DSH and persists only Linked Workspace IDs. This preserves DSH's one-Workspace execution semantics, avoids competing ownership records, and lets deleted Workspaces be ignored without rewriting Session data.
