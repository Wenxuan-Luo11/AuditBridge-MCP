# Private source preparation

Updated 2026-12-15. The owner now authorizes GitHub source publication after acceptance, superseding the earlier hold. The source package remains a reviewable allowlist; publication and CI success must be verified separately. Current scope and evidence are in DELIVERY_STATUS.md and release-evidence.json.

## Package

Run from the application root with PowerShell 7:

```powershell
pwsh -File scripts/prepare-review-bundle.ps1 -OutputDirectory <outside-repo-deliverables> -WorkDirectory <outside-repo-staging>
```

The allowlist includes code, schema, tests, locked dependencies, fixture/evaluation inputs, documentation and frozen charge diagnostic artifacts. It excludes credentials, installed dependencies, Git history, local database content, screenshots, recordings, raw PDFs, private source caches and generated root reports. It scans selected files for configured provider credentials and private-key material, then reads every archive entry back and verifies SHA-256. A match count of zero is a bounded check, not an exhaustive security audit.

The script reads runtime verification identity from release-evidence.json rather than hardcoding an obsolete image. The manifest separately records this runtime provenance and every packaged source hash. Documentation/test-only cleanup does not mean the current running image contains the revised documentation.

Verify the extracted package can install/build and that a fresh empty-source application has useful recovery navigation. The source bundle intentionally does not populate private source snapshots. MFDA originals can be fetched with `npm run demo:real`; Camden import needs the separately held reviewed JSON and original PDF directory, using the documented importer. No paid inference is needed.

## Before any future publication

1. Finish the whole-app visual redesign and run its affected checks; refresh screenshots/video.
2. Select repository owner, name, visibility and project-code license. No current project license has been assigned. Dependency licenses are separate; an unlicensed private review is not an open-source release.
3. Review third-party evidence excerpts and attribution for the intended distribution; public availability does not establish unrestricted redistribution rights. Original PDFs remain excluded.
4. Review the exact allowlisted package; do not run `git add .` over the historical workspace. Publication instructions have now been given; create the reviewed source commit/repository and execute cloud CI. A workflow file is not a successful cloud run.
5. Public hosting is a separate architecture/credential decision. Local shared demo keys and loopback binding do not constitute production authentication.

Independent business validation remains deferred and must be disclosed. It is not a reason to block the current private design handoff or to fabricate business-accuracy claims.


## Executed initial publication

The owner-authorized public source is now at https://github.com/Wenxuan-Luo11/AuditBridge-MCP. Exactly 122 allowlisted source/assets files were staged with matching reviewed hashes; credentials, database content, original PDFs and caches were excluded. Unauthenticated source access was verified. Cloud run https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/runs/49419038823 passed on code commit 61f8f0ee4c5766d9ac3801b8a8598c10941aadd5, with a retained evaluation artifact. No open-source project license was assigned and no app hosting was performed. Earlier future-publication checklist items describe subsequent releases, not a remaining hold on this completed source publication.
