param(
  [string]$Root = ".",
  [string]$Repo = "https://github.com/ricardobelchior1984-code/olyvia.git",
  [string[]]$Targets = @("src", "supabase")
)

$ErrorActionPreference = "Stop"

$resolvedRoot = (Resolve-Path -LiteralPath $Root).Path
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$tmpRoot = Join-Path $resolvedRoot ".tmp"
$cloneDir = Join-Path $tmpRoot "olyvia-clone-$stamp"
$backupDir = Join-Path $tmpRoot "backup-before-olyvia-clone-$stamp"

$validTargets = @("src", "supabase")
$normalizedTargets = @()
foreach ($target in $Targets) {
  $t = $target.Trim().ToLowerInvariant()
  if (-not $validTargets.Contains($t)) { throw "Invalid target '$target'. Valid targets: src, supabase." }
  if (-not $normalizedTargets.Contains($t)) { $normalizedTargets += $t }
}
if ($normalizedTargets.Count -eq 0) { throw "No targets selected." }

New-Item -ItemType Directory -Force -Path $tmpRoot | Out-Null
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

Write-Host "Cloning $Repo ..."
git clone --depth 1 $Repo $cloneDir
if ($LASTEXITCODE -ne 0) { throw "git clone failed with exit code $LASTEXITCODE" }

$commit = git -C $cloneDir rev-parse --short HEAD

foreach ($target in $normalizedTargets) {
  $source = Join-Path $cloneDir $target
  $dest = Join-Path $resolvedRoot $target

  if (-not (Test-Path -LiteralPath $source)) { throw "Cloned repository does not contain '$target'." }

  $resolvedDest = if (Test-Path -LiteralPath $dest) { (Resolve-Path -LiteralPath $dest).Path } else { $dest }
  if (-not $resolvedDest.ToLowerInvariant().StartsWith($resolvedRoot.ToLowerInvariant())) {
    throw "Target resolves outside workspace: $resolvedDest"
  }

  if (Test-Path -LiteralPath $dest) {
    Write-Host "Backing up $target ..."
    Copy-Item -LiteralPath $dest -Destination (Join-Path $backupDir $target) -Recurse -Force
  }

  Write-Host "Mirroring $target ..."
  robocopy $source $dest /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -gt 7) { throw "robocopy failed for '$target' with exit code $LASTEXITCODE" }
}

Remove-Item -LiteralPath $cloneDir -Recurse -Force

[pscustomobject]@{
  commit  = $commit
  targets = ($normalizedTargets -join ",")
  backup  = $backupDir
} | ConvertTo-Json
