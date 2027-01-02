# 字型來源與授權

全部是可以商用、可以隨 App 一起散布的開源字型。檔案只留下用得到的字（和劇本區的明體同一組，繁體常用字約六千個），字形沒有改過。CSS 裡用自己的名稱（Meeror …），避開原字型的保留名稱。授權全文：SIL OFL 1.1 在 `OFL.txt`，Apache 2.0 在 `APACHE-2.0.txt`。

`serif-` 開頭的三份是劇本區原本就有的明體，授權見 `OFL.txt`。下面是介面風格（`js/engine/looks.js`）用的：

| 檔案 | 用在 | 原字型 | 著作權 | 授權 |
|---|---|---|---|---|
| kai-0…6 | 墨卷、信箋 | LXGW WenKai TC | Copyright 2024 The LXGW WenKai Project Authors (https://github.com/lxgw/LxgwWenkaiTC) | SIL OFL 1.1 |
| round-0…6 | 探路、拼布 | Huninn | Copyright 2025 The Huninn Project Authors (https://github.com/justfont/Huninn) | SIL OFL 1.1 |
| tech-0…6 | 光屏的標題 | WDXL Lubrifont TC | Copyright 2025 The WDXL Lubrifont Project Authors (https://github.com/NightFurySL2001/WD-XL-font) | SIL OFL 1.1 |
| heavy-0…6 | 警報的標題與選項 | Noto Sans TC Black | (c) 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source' | SIL OFL 1.1 |
| hud | 光屏的英文與數字 | Chakra Petch SemiBold | Copyright 2018 The Chakra Petch Project Authors (https://github.com/m4rc1e/Chakra-Petch.git) | SIL OFL 1.1 |
| type | 卷宗的英文與數字 | Special Elite | Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. | Apache 2.0 |

`looks.txt` 是介面風格的中文字型怎麼切：一行一份，第一份是程式裡的字和最常用的字，越後面越少用。瀏覽器只下載畫面上出現的那幾份（一份約 90 到 680 KB）。四種字型共用這張表，重新切的時候要一起換。
