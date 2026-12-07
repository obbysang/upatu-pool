$p = 'C:\Users\Dravel\Music\upatu-pool\apps\web\src\components\ui\syntra-hero.tsx'
$t = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)
$mdotBad = [string]::Concat([char]194, [char]183)
$mdashBad = [string]::Concat([char]226, [char]8364, [char]8221)
Write-Output ("mdot len=" + $mdotBad.Length + " codes=" + (($mdotBad.ToCharArray() | ForEach-Object { [int]$_ }) -join ','))
Write-Output ("mdash codes=" + (($mdashBad.ToCharArray() | ForEach-Object { [int]$_ }) -join ','))
Write-Output ("mdot count=" + ([regex]::Matches($t, [regex]::Escape($mdotBad))).Count)
Write-Output ("mdash count=" + ([regex]::Matches($t, [regex]::Escape($mdashBad))).Count)
$t = $t.Replace($mdotBad, [string][char]183)
$t = $t.Replace($mdashBad, [string][char]8212)
[IO.File]::WriteAllText($p, $t, (New-Object Text.UTF8Encoding($false)))
Write-Output 'done'
