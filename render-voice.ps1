$ErrorActionPreference='Stop'
$v=New-Object -ComObject SAPI.SpVoice
$lines=[regex]::Matches((Get-Content speech.js -Raw -Encoding utf8),"\['([^']+)','([^']+)'\]")
foreach($lang in 'ru','en'){
 $idx=if($lang -eq 'ru'){1}else{2}
 $name=if($lang -eq 'ru'){'Irina'}else{'Zira'}
 $v.Voice=$v.GetVoices()|Where-Object {$_.GetDescription() -match $name}|Select-Object -First 1
 $v.Rate=1
 $bank=@{}
 foreach($m in $lines){
  $line=$m.Groups[$idx].Value
  $say=$line.Replace('NEKO','Neko')
  if($lang -eq 'ru'){$say=$say.Replace('Neko','Нэко').Replace('Acid FM','Эсид эф эм').Replace('Acid OS','Эсид оу эс').Replace('acid','Эсид').Replace('help','хэлп').Replace('Script','скрипт').Replace('Web3','веб три')}
  $s=New-Object -ComObject SAPI.SpMemoryStream
  $s.Format.Type=18
  $v.AudioOutputStream=$s
  $null=$v.Speak("<pitch absmiddle='3'>$say</pitch>",8)
  $pcm=[byte[]]$s.GetData()
  if($pcm.Length -lt 1000){throw 'Empty audio'}
  $bank[$line]=[Convert]::ToBase64String($pcm)
 }
 [IO.File]::WriteAllText("$PWD\voice-$lang.js","window.nekoClips="+($bank|ConvertTo-Json -Compress))
 "$lang $($bank.Count) clips $($s.Format.Type)"
}
