# ホームページ（docs フォルダーの HTML）を、ひな形と言語ごとの文から作る
#   ひな形 : templates\<ページ名>.html（_layout.html は全ページ共通の外側）。{{キー}} の所に文が入る
#   文     : Languages\<言語>.json。1つの言語が1つのファイルで、足すだけでその言語のページができる
#   画像   : docs\images\<言語>\ban.png・champion.png・build.png
#   出力   : 日本語は docs\、ほかの言語は docs\<言語>\
$ErrorActionPreference = "Stop"
$siteUrl = "https://loldraftassistance.github.io/Publish_LoLDraftAssistance/"
$defaultLanguageCode = "ja"   # docs の直下に置く言語
$pageNameList = @("index", "usage", "how-it-works")
$titleKeyByPageName = @{ "index" = $null; "usage" = "Nav.Usage"; "how-it-works" = "Nav.HowItWorks" }
$docsDir = Join-Path (Split-Path $PSScriptRoot -Parent) "docs"
$utf8 = New-Object Text.UTF8Encoding $false   # BOM なし

function Read-Text([string]$path) { return [IO.File]::ReadAllText($path, $utf8).Replace("`r`n", "`n") }
function ConvertTo-HtmlText([string]$text) { return [Net.WebUtility]::HtmlEncode($text) }

# 言語のファイルを読む（日本語を先頭にする）
$textByLanguage = [ordered]@{}
$languageFileList = Get-ChildItem (Join-Path $PSScriptRoot "Languages") -Filter "*.json" | Sort-Object { $_.BaseName -ne $defaultLanguageCode }, BaseName
foreach ($file in $languageFileList) {
    $textByKey = @{}
    foreach ($property in (Read-Text $file.FullName | ConvertFrom-Json).PSObject.Properties) { $textByKey[$property.Name] = $property.Value }
    $textByLanguage[$file.BaseName] = $textByKey
}
if (-not $textByLanguage.Contains($defaultLanguageCode)) { throw "Languages\$defaultLanguageCode.json がありません" }

# 訳し忘れと画像の置き忘れを、作る前に見つける
$problemList = @()
foreach ($code in $textByLanguage.Keys) {
    foreach ($key in $textByLanguage[$defaultLanguageCode].Keys) {
        if (-not $textByLanguage[$code].ContainsKey($key)) { $problemList += "Languages\$code.json に $key がありません" }
    }
    foreach ($imageName in @("ban", "champion", "build")) {
        if (-not (Test-Path (Join-Path $docsDir "images\$code\$imageName.png"))) { $problemList += "docs\images\$code\$imageName.png がありません" }
    }
}
if ($problemList.Count -gt 0) { throw ($problemList -join "`n") }

# pageName のページの、fromCode の言語から toCode の言語への相対リンク
function Get-PagePath([string]$pageName, [string]$fromCode, [string]$toCode) {
    $root = if ($fromCode -eq $defaultLanguageCode) { "" } else { "../" }
    $folder = if ($toCode -eq $defaultLanguageCode) { "" } else { "$toCode/" }
    return "$root$folder$pageName.html"
}

$layout = Read-Text (Join-Path $PSScriptRoot "templates\_layout.html")
foreach ($pageName in $pageNameList) {
    $content = Read-Text (Join-Path $PSScriptRoot "templates\$pageName.html")

    # 検索エンジンに、ほかの言語のページがあることを伝える
    $fileName = if ($pageName -eq "index") { "" } else { "$pageName.html" }
    $alternateLinkList = @()
    foreach ($code in $textByLanguage.Keys) {
        $folder = if ($code -eq $defaultLanguageCode) { "" } else { "$code/" }
        $alternateLinkList += "<link rel=`"alternate`" hreflang=`"$code`" href=`"$siteUrl$folder$fileName`">"
    }

    foreach ($code in $textByLanguage.Keys) {
        $textByKey = $textByLanguage[$code]
        $menuItemList = @()
        $suggestionList = @()
        foreach ($otherCode in $textByLanguage.Keys) {
            $path = Get-PagePath $pageName $code $otherCode
            $other = $textByLanguage[$otherCode]
            $current = if ($otherCode -eq $code) { ' aria-current="true"' } else { "" }
            $menuItemList += "        <li><a href=`"$path`" lang=`"$otherCode`" hreflang=`"$otherCode`"$current>$(ConvertTo-HtmlText $other['LanguageName'])</a></li>"
            if ($otherCode -ne $code) {
                $suggestionList += "<div class=`"language-suggestion`" lang=`"$otherCode`" hidden><a href=`"$path`">$(ConvertTo-HtmlText $other['Site.SuggestLanguage'])</a><button type=`"button`" aria-label=`"$(ConvertTo-HtmlText $other['Site.SuggestClose'])`">×</button></div>"
            }
        }

        $titleKey = $titleKeyByPageName[$pageName]
        $valueByName = @{
            "code" = $code
            "root" = if ($code -eq $defaultLanguageCode) { "" } else { "../" }
            "title" = if ($titleKey) { "$($textByKey[$titleKey]) | LoL Draft Assistance" } else { "LoL Draft Assistance" }
            "alternateLinks" = $alternateLinkList -join "`n"
            "languageMenuItems" = $menuItemList -join "`n"
            "languageSuggestions" = $suggestionList -join "`n"
        }
        foreach ($name in $pageNameList) { $valueByName["current.$name"] = if ($name -eq $pageName) { ' aria-current="page"' } else { "" } }

        $html = [regex]::Replace($layout.Replace("{{content}}", $content), "\{\{([^{}]+)\}\}", {
            param($match)
            $name = $match.Groups[1].Value
            if ($valueByName.ContainsKey($name)) { return $valueByName[$name] }
            if ($textByKey.ContainsKey($name)) { return $textByKey[$name] }
            throw "templates\$pageName.html の {{$name}} が Languages\$code.json にありません"
        })

        $outputDir = if ($code -eq $defaultLanguageCode) { $docsDir } else { Join-Path $docsDir $code }
        New-Item -ItemType Directory -Force $outputDir | Out-Null
        [IO.File]::WriteAllText((Join-Path $outputDir "$pageName.html"), $html, $utf8)
    }
}
Write-Host "ホームページを作りました: $($textByLanguage.Keys -join ' / ')（$($pageNameList.Count) ページずつ）"
