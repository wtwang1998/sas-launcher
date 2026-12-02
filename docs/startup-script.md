# The project's startup file

A project can point at its own autoexec file. SAS runs it on every launch, before any code you
type, which is where the things every session needs belong: reset globals, the raw, analysis and
TFL folders, the macro library. Configure them once in the project instead of retyping them in
each session.

The file joins the site's autoexec chain with `-APPEND AUTOEXEC`, so an installation-wide or
company `autoexec.sas` still runs first. A missing file refuses the launch rather than opening a
session with half its paths undefined.

## Finding the file from inside the script

Turn on **Tell the session where the startup file is** and the script can read
`&SASLAUNCHER_STARTUP_FILE`. SAS resets `SAS_EXECFILEPATH` while a windowed session starts, and a
non-ASCII path cannot travel through an environment variable in a UTF-8 session, so the launcher
runs a small prelude before the project's file and hands the path over as a macro variable instead.

A script that reads only `%sysget(SAS_EXECFILEPATH)` is refused at launch rather than started with
empty paths. The project form opens with the reason beside that field.

## Migrating a script that looks for `SAS_EXECFILEPATH`

An initialization script written against `%sysget(SAS_EXECFILEPATH)` is flagged in the form as soon
as the file is selected, before anything is launched or saved. **Migrate the startup script** beside
that field rewrites the known assignment into a `%symexist` check, keeps the original next to it as
`<name>.bak` and turns the option on. Nothing else in the file is touched.

A script whose reference sits somewhere the rewrite does not handle is refused rather than
half-edited. A `<name>.bak` that is already there stops the migration instead of being overwritten,
because it may be the hand-written original.

### Which case is it

Search the script for `SAS_EXECFILEPATH`, `_SASPROGRAMFILE` and `getoption(sysin)`:

| In the startup script | What to do |
| --- | --- |
| `%let <name> = %sysget(SAS_EXECFILEPATH);` | press **Migrate the startup script** |
| `&_SASPROGRAMFILE`, `%sysfunc(getoption(sysin))`, a path from another file | edit by hand, see below |
| a hard-coded path, or no path at all | nothing; the script does not locate itself |

The migration covers one idiom: a `%let` assignment whose right side is exactly
`%sysget(SAS_EXECFILEPATH)`. Any other route is left alone, whether `&_SASPROGRAMFILE`,
`%sysfunc(getoption(sysin))` or a path read from another file.

Each of them becomes the same block, which is also what the button writes.
`&SASLAUNCHER_STARTUP_FILE` holds the startup file's own path, the value `SAS_EXECFILEPATH` carries
for a program submitted in a session:

```sas
%if %symexist(SASLAUNCHER_STARTUP_FILE) %then %do;
    %let <name> = &SASLAUNCHER_STARTUP_FILE;
%end;
%else %do;
    %let <name> = %sysget(SAS_EXECFILEPATH);  /* the original fallback */
%end;
```

## Scope

Windows SAS 9.4 Foundation, started here. The script joins the autoexec chain of the windowed
session, so the same option does nothing for Enterprise Guide, SAS Studio, SAS Grid, or SAS on
Linux and Unix.

Nothing about a folder layout is assumed. The path is absolute, the file name is whatever the
project points at, and the rewrite never decodes the file, so a GBK script comes back as GBK. A
script that derives the project root from that path keeps its own idea of how deep the tree is;
the migration does not touch that arithmetic.
