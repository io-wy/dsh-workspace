# Session Board

Session Board organizes DSH conversations by lifecycle and project scope without changing how DSH executes them.

## Language

**Session**:
A DSH conversation whose execution context belongs to exactly one **Primary Workspace**.
_Avoid_: Task, card

**Primary Workspace**:
The single DSH-native Workspace that owns a **Session** and supplies its default execution directory.
_Avoid_: Main project, default link

**Linked Workspace**:
An additional project-scope association maintained by Session Board for discovery and filtering; it never changes a **Session** execution directory.
_Avoid_: Secondary owner, extra cwd

**Workspace Scope**:
The union of a **Session**'s **Primary Workspace** and valid **Linked Workspaces** used by board search and filtering.
_Avoid_: Execution scope
