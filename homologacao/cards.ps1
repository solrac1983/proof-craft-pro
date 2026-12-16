$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$dest = Join-Path $PSScriptRoot 'fixtures'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
function New-TestCard([string]$Name, [string[]]$Answers, [bool]$Columns) {
    $width = if($Columns){1260}else{700}
    $height = if($Columns){900}else{215+96*$Answers.Count}
    $bitmap = [Drawing.Bitmap]::new($width,$height)
    $g = [Drawing.Graphics]::FromImage($bitmap)
    $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([Drawing.Color]::White)
    $pen = [Drawing.Pen]::new([Drawing.Color]::Black,3)
    $font = [Drawing.Font]::new('Arial',18,[Drawing.FontStyle]::Bold)
    $small = [Drawing.Font]::new('Arial',11)
    $black = [Drawing.Brushes]::Black
    $white = [Drawing.Brushes]::White
    foreach($x in @(18,($width-40))){foreach($y in @(18,($height-40))){$g.FillRectangle($black,$x,$y,22,22)}}
    $g.DrawString('SMARTTEST   /   CARTÃO DE RESPOSTAS',$font,$black,70,38)
    $g.DrawString('HOMOLOGAÇÃO     •     DADOS FICTÍCIOS',$small,$black,72,83)
    if($Columns){
      $g.DrawString('Nº MATRÍCULA',$small,$black,85,137)
      for($j=0;$j -lt 10;$j++){
        $g.DrawString([string]$j,$small,$black,64,(181+35*$j))
        for($k=0;$k -lt 2;$k++){
          $g.DrawEllipse($pen,(98+62*$k),(177+35*$j),25,25)
          if($j -eq $k){$g.FillEllipse($black,(98+62*$k),(177+35*$j),25,25)}
        }
      }
      $g.DrawString('INSTRUÇÕES',$font,$black,355,195)
      $g.DrawString('Marque uma única alternativa por questão.',$small,$black,355,262)
      $g.DrawString('Preencha o círculo por completo. Não rasure.',$small,$black,355,307)
      $g.DrawLine($pen,630,550,630,790)
    }
    for($i=0;$i -lt $Answers.Count;$i++){
      $left = if($Columns){62+600*$i}else{71}
      $top = if($Columns){550}else{125}
      $y = if($Columns){$top+123}else{$top+69+96*$i}
      if($Columns -or !$i){
        $g.FillRectangle($black,$left,$top,540,45)
        $title = if(!$Columns){'QUESTÕES'}elseif($i){'PORTUGUÊS'}else{'MATEMÁTICA'}
        $g.DrawString($title,$font,$white,($left+145),($top+7))
      }
      $g.DrawString(('{0:00}' -f ($i+1)),$font,$black,($left+12),($y+12))
      for($j=0;$j -lt 5;$j++){
        $x=$left+77+$j*97
        $letter=[string]'ABCDE'[$j]
        if($Columns){$g.DrawString($letter,$font,$black,($x+16),($top+71))}
        $g.DrawEllipse($pen,$x,$y,53,53)
        if($Answers[$i].Contains($letter)){$g.FillEllipse($black,$x,$y,53,53)}
        else{$g.DrawString($letter,$font,$black,($x+15),($y+12))}
      }
    }
    $bitmap.Save((Join-Path $dest ($Name+'.jpg')),[Drawing.Imaging.ImageFormat]::Jpeg)
    $font.Dispose();$small.Dispose();$pen.Dispose();$g.Dispose();$bitmap.Dispose()
}
New-TestCard 'duas-colunas' @('A','D') $true
New-TestCard 'vertical' @('C','A','E','B','D') $false
New-TestCard 'revisao' @('D','BC','','E','A') $false

