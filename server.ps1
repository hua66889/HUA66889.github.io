$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://*:8080/')
$listener.Start()
Write-Host 'Serving on http://*:8080/'
$root = Get-Location

while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response
    
    $path = Join-Path $root $request.Url.LocalPath.TrimStart('/')
    
    if ($path -eq $root) {
        $path = Join-Path $root 'index.html'
    }
    
    if (-not (Test-Path $path)) {
        $response.StatusCode = 404
        $response.Close()
        continue
    }
    
    try {
        $content = Get-Content -Path $path -Raw -Encoding UTF8
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($content)
        $response.ContentLength64 = $bytes.Length
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {
        $response.StatusCode = 500
        Write-Host 'Error serving ' $path ': ' $_
    } finally {
        $response.Close()
    }
}
