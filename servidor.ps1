param([int]$Port = 8123)
$root = (Get-Location).Path
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
try { $l.Start() } catch {
  Write-Host "Nao foi possivel iniciar na porta $Port. Ela pode estar em uso (o Meu Dia ja esta aberto?)."
  exit 1
}
$mime = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript'; '.css'='text/css'; '.json'='application/json'; '.png'='image/png'; '.svg'='image/svg+xml'; '.ico'='image/x-icon'; '.webmanifest'='application/manifest+json' }
while ($l.IsListening) {
  $c = $l.GetContext(); $rq = $c.Request; $rs = $c.Response
  $p = [System.Uri]::UnescapeDataString($rq.Url.AbsolutePath)
  if ($p -eq '/') { $p = '/Meu-Dia.html' }
  $full = [System.IO.Path]::GetFullPath((Join-Path $root ($p.TrimStart('/') -replace '/', '\')))
  if ($full.StartsWith($root) -and (Test-Path $full -PathType Leaf)) {
    $ext = [System.IO.Path]::GetExtension($full).ToLower()
    if ($mime.ContainsKey($ext)) { $rs.ContentType = $mime[$ext] } else { $rs.ContentType = 'application/octet-stream' }
    $b = [System.IO.File]::ReadAllBytes($full)
    $rs.ContentLength64 = $b.Length
    $rs.OutputStream.Write($b, 0, $b.Length)
  } else { $rs.StatusCode = 404 }
  $rs.Close()
}
