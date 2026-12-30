param([switch]$DownloadModel)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$harness = Join-Path $root '.runtime/harness'
$revision = 'c0a82c0daec68be692b8feb52cf0c1d5a4240a30'
$hf = '547ea7e236a6021ff027eab8e393f1bc38b6de81'
$model = 'Spark-X2.6-1.7B-Q4_K_M.gguf'
$expectedModel = '7abd9859c10924be3c583945456fa9b25d0569484876105a7b7376f7938fffb7'
$expectedRuntime = 'ffee0456cdedf496a567ec07362069dc31032588b11d207207915b26d38159cf'
function Get-CheckedAsset([string]$Url,[string]$Dest,[string]$Hash) {
  if (-not (Test-Path -LiteralPath $Dest)) {
    curl.exe --fail --silent --show-error --location --retry 2 -o "$Dest.part" $Url
    if ($LASTEXITCODE -ne 0) {throw 'Download failed'}
    if ((Get-FileHash -LiteralPath "$Dest.part" -Algorithm SHA256).Hash -ne $Hash) {throw 'Asset checksum failed'}
    Move-Item -LiteralPath "$Dest.part" -Destination $Dest
  }
  if ((Get-FileHash -LiteralPath $Dest -Algorithm SHA256).Hash -ne $Hash) {throw "Unexpected hash at $Dest"}
}
if ($env:OS -ne 'Windows_NT') {throw 'This bootstrap is for Windows x64'}
Push-Location -LiteralPath $root
try{
  New-Item -ItemType Directory -Force -Path '.runtime' | Out-Null
  if (-not (Test-Path -LiteralPath $harness)) {
    git clone --no-checkout --filter=blob:none 'https://github.com/XHToken/spark-ace-harness.git' $harness
    if($LASTEXITCODE -ne 0){throw 'Could not clone SparkACEHarness'}
    git -C $harness checkout --detach $revision
    if($LASTEXITCODE -ne 0){throw 'Could not check out the pinned commit'}
  }
  if((git -C $harness rev-parse HEAD) -ne $revision){throw 'Use a clean copy at the pinned SparkACEHarness revision'}
  if(-not (Test-Path -LiteralPath '.runtime/py/Scripts/python.exe')){
    uv venv .runtime/py --python 3.12
    if ($LASTEXITCODE -ne 0) {throw 'Could not create venv'}
  }
  uv pip install --python .runtime/py/Scripts/python.exe jsonschema==4.26.0
  if ($LASTEXITCODE -ne 0) {throw 'Could not install jsonschema'}
  Get-CheckedAsset 'https://github.com/XHToken/spark-ace-harness/releases/download/runtime-v1/sparkaceharness-runtime-win32-x64.zip' '.runtime/engine.zip' $expectedRuntime
  node .runtime/harness/scripts/fetch-local-model.mjs --archive .runtime/engine.zip
  if ($LASTEXITCODE -ne 0) {throw 'Could not install runtime'}
  if ($DownloadModel -or (Test-Path -LiteralPath ".runtime/$model")){
    Get-CheckedAsset ("https://huggingface.co/XHToken/Spark-X2.6-1.7B-GGUF/resolve/$hf/" + $model + '?download=true') ".runtime/$model" $expectedModel
    Write-Output 'Ready. Run node duidai/serve.mjs from the repository root.'
  } else {
    Write-Output 'Runtime ready. To fetch the official GGUF (1,768,720,512 bytes), run .\setup.ps1 -DownloadModel'
  }
}finally{
  Pop-Location
}
