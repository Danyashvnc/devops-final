param([string]$AppImage)
$ErrorActionPreference = 'Stop'
$repoDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

docker build -q -t devops-final-ansible:local (Join-Path $repoDir 'ansible')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$playbookArgs = @('deploy.yml')
if ($AppImage) {
    docker pull $AppImage
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    $playbookArgs += @('-e', "app_image=$AppImage", '-e', 'image_pull_policy=never')
}
docker run --rm --mount "type=bind,source=$repoDir,target=/work,readonly" `
    -v /var/run/docker.sock:/var/run/docker.sock `
    -v /opt/devops-final:/opt/devops-final `
    devops-final-ansible:local @playbookArgs
exit $LASTEXITCODE
