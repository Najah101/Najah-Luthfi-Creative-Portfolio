$lines = Get-Content -Path $args[0]
for ($i=0; $i -lt $lines.Length; $i++) {
    if ($lines[$i] -match '^pick ') {
        $lines[$i] = $lines[$i] -replace '^pick ', 'edit '
        break
    }
}
Set-Content -Path $args[0] -Value $lines
