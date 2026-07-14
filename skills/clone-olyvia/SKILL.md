---
name: clone-olyvia
description: Clone and mirror the Olyvia repository into the current workspace. Use when the user writes /clone,
asks to clone Olyvia, or asks to replace src and/or supabase from ricardobelchior1984-code/olyvia.git. Supports
default clone of both src and supabase, or scoped requests such as /clone supabase, /clone src, and extra
follow-up checks after cloning.
---

# Clone Olyvia

## Default Behavior

When the user writes /clone with no extra scope, replace these workspace folders from
https://github.com/ricardobelchior1984-code/olyvia.git:

- src
- supabase

When the user scopes the request, only replace the requested folders:

- /clone supabase -> supabase only
- /clone src -> src only
- /clone src supabase -> both

If the user adds extra instructions after /clone, perform the clone first, then handle the extra request.

## Required Workflow

1. Create a timestamped backup of every target folder before replacing it.
2. Clone the Olyvia repository into .tmp/.
3. Mirror each requested folder from the clone into the current workspace.
4. Remove the temporary clone.
5. Report:
   - source commit hash;
   - folders replaced;
   - backup path;
   - whether any validation was run.

Never replace folders outside the current workspace. Never run destructive git commands such as git reset --hard.

## Preferred Script

Use the bundled script when possible:

powershell
powershell -ExecutionPolicy Bypass -File .claude/skills/clone-olyvia/scripts/clone-olyvia.ps1 -Root . -Targets
src,supabase

Examples:

powershell -ExecutionPolicy Bypass -File .claude/skills/clone-olyvia/scripts/clone-olyvia.ps1 -Root . -Targets
supabase
powershell -ExecutionPolicy Bypass -File .claude/skills/clone-olyvia/scripts/clone-olyvia.ps1 -Root . -Targets src

If the script cannot run, perform the same steps manually with git clone, timestamped backup, and robocopy /MIR.

Execution

Invoke the script, capture the JSON output, and report:

Clone complete
  Commit : <hash>
  Folders: <targets>
  Backup : <path>
  Validated: no

If the script exits non-zero, report the error and stop.
