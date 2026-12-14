param(
  [Parameter(Mandatory=$true)][string]$OutputDirectory,
  [Parameter(Mandatory=$true)][string]$WorkDirectory
)
$ErrorActionPreference = 'Stop'
$repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$outputRoot = [IO.Path]::GetFullPath($OutputDirectory)
$workRoot = [IO.Path]::GetFullPath($WorkDirectory)
$runId = 'auditbridge-review-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
$stage = Join-Path $workRoot $runId
if (Test-Path -LiteralPath $stage) { throw 'Review staging path already exists.' }
[IO.Directory]::CreateDirectory($stage) | Out-Null
[IO.Directory]::CreateDirectory($outputRoot) | Out-Null

$rootFiles = @('.dockerignore','.gitignore','.env.example','Dockerfile','compose.yml','package.json','package-lock.json',
  'tsconfig.json','playwright.config.ts','index.html','README.md','REUSE.md','ROADMAP.md','PM_REVIEW.md',
  'PROGRESS.md','VERIFICATION.md','PORTFOLIO_WALKTHROUGH.md','LOCAL_ACCEPTANCE.md','RELEASE_PREPARATION.md',
  'charge-diagnostic-manifest.json','charge-diagnostic-result.json',
  'PRD.md','DELIVERY_STATUS.md','ISSUE_LEDGER.md','ASTRA_HANDOFF.md','release-evidence.json',
  'docs/images/portfolio.png','docs/images/synthetic-review.png','RELEASE_ACCEPTANCE.md')
$selected = @($rootFiles | ForEach-Object { Get-Item -LiteralPath (Join-Path $repo $_) })
foreach ($directory in @('src','db','test','e2e','evals','.github','scripts')) {
  $selected += @(Get-ChildItem -LiteralPath (Join-Path $repo $directory) -Recurse -File |
    Where-Object { $_.Extension -in @('.ts','.tsx','.css','.sql','.md','.json','.yml','.yaml','.ps1') })
}
$selected = @($selected | Sort-Object FullName -Unique)
$providerSecrets = @()
$configPath = Join-Path $repo 'api.env'
if (Test-Path -LiteralPath $configPath) {
  $configText = [IO.File]::ReadAllText($configPath)
  foreach ($match in [regex]::Matches($configText,'(?m)^\s*(?:MODEL_API_KEY|EMBEDDING_API_KEY)\s*=\s*(.+)$')) {
    $value = $match.Groups[1].Value.Trim().Trim('"').Trim("'")
    if ($value.Length -ge 12) { $providerSecrets += $value }
  }
}
$runtimeEvidence = Get-Content -LiteralPath (Join-Path $repo 'release-evidence.json') -Raw | ConvertFrom-Json
if ($runtimeEvidence.runtimeImage -notmatch '^sha256:[a-f0-9]{64}$') { throw 'Invalid runtime evidence identity.' }
$entries = @()
foreach ($file in $selected) {
  if (($file.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw 'Symlink/reparse-point input is not allowed.' }
  if (-not $file.FullName.StartsWith($repo + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Selected source escaped the application directory.'
  }
  $relative = $file.FullName.Substring($repo.Length + 1).Replace('\','/')
  if ($relative -ne '.env.example' -and ($relative -match '(^|/)(api\.env|\.env)(/|$)|\.pdf$|\.webm$' -or ($relative -match '\.png$' -and $relative -notin @('docs/images/portfolio.png','docs/images/synthetic-review.png','RELEASE_ACCEPTANCE.md')))) {
    throw 'A disallowed private/raw asset was selected.'
  }
  $text = if ($file.Extension -eq ".png") { "" } else { [IO.File]::ReadAllText($file.FullName) }
  foreach ($secret in $providerSecrets) {
    if ($text.Contains($secret)) { throw ('Configured provider credential found in selected file: ' + $relative) }
  }
  if ($text -match '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----') { throw ('Private-key material found: ' + $relative) }
  $destination = Join-Path $stage $relative
  [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($destination)) | Out-Null
  Copy-Item -LiteralPath $file.FullName -Destination $destination
  $entries += [pscustomobject]@{ path=$relative; bytes=$file.Length; sha256=(Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant() }
}
$manifest = [ordered]@{
  kind='private-source-review-bundle'; createdAt=[DateTime]::UtcNow.ToString('o');
  publicationStatus=$runtimeEvidence.publicationStatus; projectCodeLicense='not_granted';
  runtimeEvidenceImage=$runtimeEvidence.runtimeImage;
  runtimeChecks=$runtimeEvidence.runtimeChecks; sourceChecks=$runtimeEvidence.sourceChecks;
  originalDocumentsIncluded=$false; credentialsIncluded=$false; files=$entries
}
$manifestPath = Join-Path $stage 'REVIEW_BUNDLE_MANIFEST.json'
$manifest | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $manifestPath -Encoding utf8
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zipPath = Join-Path $outputRoot ($runId + '.zip')
if (Test-Path -LiteralPath $zipPath) { throw 'Archive path already exists.' }
[IO.Compression.ZipFile]::CreateFromDirectory($stage,$zipPath)
$archive = [IO.Compression.ZipFile]::OpenRead($zipPath)
try {
  $expected = @{}
  foreach ($entry in $entries) { $expected[$entry.path] = $entry.sha256 }
  $expected['REVIEW_BUNDLE_MANIFEST.json'] = (Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($archive.Entries.Count -ne $expected.Count) { throw 'Archive file count mismatch.' }
  $seen = @{}
  foreach ($item in $archive.Entries) {
    $name = $item.FullName.Replace('\','/')
    if ($seen.ContainsKey($name) -or -not $expected.ContainsKey($name)) { throw 'Unexpected or duplicate archive entry.' }
    $seen[$name] = $true
    $stream = $item.Open()
    $sha = [Security.Cryptography.SHA256]::Create()
    try { $actual = ([BitConverter]::ToString($sha.ComputeHash($stream))).Replace('-','').ToLowerInvariant() }
    finally { $stream.Dispose(); $sha.Dispose() }
    if ($actual -ne $expected[$name]) { throw ('Archive content hash mismatch: ' + $name) }
  }
} finally { $archive.Dispose() }
$report = [ordered]@{
  archive=$zipPath; sha256=(Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant();
  sourceFiles=$entries.Count; verifiedArchiveEntries=$expected.Count;
  credentialMatches=0; originalDocumentsIncluded=$false; published=$false;
  runtimeChecksReused=$true; providerCalls=0
}
$report | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $outputRoot ($runId + '.json')) -Encoding utf8
$report | ConvertTo-Json -Compress
