$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$sshTarget = 'kevin_gonzalez@2.25.174.243'
$remote = '/home/kevin_gonzalez/public'

Write-Host "Generando build para /kevin_gonzalez/..."
Push-Location $root
try {
    $env:VITE_BASE = '/kevin_gonzalez/'
    npm run build
} finally {
    Pop-Location
}

$dist = Join-Path $root 'dist'
if (-not (Test-Path $dist)) {
    throw "No se encontro la carpeta dist. El build fallo."
}

Write-Host "Subiendo archivos al VPS..."
Get-ChildItem -Force $dist | ForEach-Object {
    Write-Host "  -> $($_.Name)"
    & scp -r $_.FullName "${sshTarget}:${remote}/"
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo al subir $($_.Name) (scp exit $LASTEXITCODE)"
    }
}

Write-Host "Ajustando permisos en el servidor..."
& ssh $sshTarget "mkdir -p ${remote}/panel ${remote}/nueva ${remote}/assets && find ${remote} -type d -exec chmod 755 {} \; && find ${remote} -type f -exec chmod 644 {} \;"
if ($LASTEXITCODE -ne 0) {
    throw "Fallo al ajustar permisos (ssh exit $LASTEXITCODE)"
}

Write-Host ""
Write-Host "Despliegue completado." -ForegroundColor Green
Write-Host "Farmacia: http://2.25.174.243/kevin_gonzalez/#/" -ForegroundColor Cyan
