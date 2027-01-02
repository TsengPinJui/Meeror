# 字型來源與授權

全部是可以商用、可以隨 App 一起散布的開源字型。檔案只留下用得到的字，字形沒有改過。內文的字型留約六千個繁體常用字（和劇本區的明體同一組），標題的字型留最常用的兩千五到四千四百個。CSS 裡用自己的名稱（Meeror …），避開原字型的保留名稱。授權全文：SIL OFL 1.1 在 `OFL.txt`，Apache 2.0 在 `APACHE-2.0.txt`。

`serif-` 開頭的三份是劇本區原本就有的明體，授權見 `OFL.txt`。下面是介面風格（`js/engine/looks.js`）用的：

| 檔案 | 用在 | 原字型 | 著作權 | 授權 |
|---|---|---|---|---|
| kai-0…6 | 墨卷的內文 | LXGW WenKai TC | Copyright 2024 The LXGW WenKai Project Authors (https://github.com/lxgw/LxgwWenkaiTC) | SIL OFL 1.1 |
| round-0…6 | 探路、拼布的內文 | Huninn | Copyright 2025 The Huninn Project Authors (https://github.com/justfont/Huninn) | SIL OFL 1.1 |
| tech-0…6 | 光屏的標題 | WDXL Lubrifont TC | Copyright 2025 The WDXL Lubrifont Project Authors (https://github.com/NightFurySL2001/WD-XL-font) | SIL OFL 1.1 |
| heavy-0…6 | 警報的問題與選項、賽場的問題 | Noto Sans TC Black | (c) 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source' | SIL OFL 1.1 |
| hand-0…5 | 信箋（內文與標題） | Iansui 芫荽 | Copyright 2025 The Iansui Project Authors (https://github.com/ButTaiwan/iansui) | SIL OFL 1.1 |
| brush-0…3 | 墨卷的標題 | Yuji Boku | Copyright 2021 The Yuji Project Authors (https://github.com/Kinutafontfactory/Yuji) | SIL OFL 1.1 |
| press-0…5 | 票根的標題 | Noto Serif TC Black | (c) 2017-2024 Adobe (http://www.adobe.com/). | SIL OFL 1.1 |
| mega-0…4 | 警報的標題 | Dela Gothic One | Copyright 2020 The Dela Gothic Project Authors (https://github.com/syakuzen/DelaGothic) | SIL OFL 1.1 |
| puff-0…5 | 拼布的標題 | Chiron GoRound TC Black | Copyright 2025 The Chiron GoRound TC Project Authors (https://github.com/chiron-fonts/chiron-go-round-tc) | SIL OFL 1.1 |
| sign-0…5 | 探路的標題 | LXGW Marker Gothic | Copyright 2024 The LXGW Marker Gothic Project Authors (https://github.com/lxgw/LxgwMarkerGothic) | SIL OFL 1.1 |
| jag-0…4 | 裂影的標題 | Reggae One | Copyright 2020 The Reggae Project Authors (https://github.com/fontworks-fonts/Reggae/), all rights reserved. | SIL OFL 1.1 |
| noir-0…5 | 卷宗的標題 | Shippori Antique | Copyright 2020 The Shippori Antique Project Authors (https://github.com/fontdasu/ShipporiAntique) | SIL OFL 1.1 |
| show-0…4 | 賽場的標題 | Potta One | Copyright 2020 The Potta Project Authors (https://github.com/go108go/Potta), all rights reserved. | SIL OFL 1.1 |
| led | 賽場的倒數數字 | Doto Black | Copyright 2024-2024 The Doto Project Authors (https://github.com/oliverlalan/Doto) | SIL OFL 1.1 |
| hud | 光屏的英文與數字 | Chakra Petch SemiBold | Copyright 2018 The Chakra Petch Project Authors (https://github.com/m4rc1e/Chakra-Petch.git) | SIL OFL 1.1 |
| type | 卷宗的英文與數字 | Special Elite | Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. | Apache 2.0 |

`looks.txt` 是中文字型怎麼切：一行一份，第一份是程式裡的字和最常用的字，越後面越少用。瀏覽器只下載畫面上出現的那幾份（一份約 60 到 680 KB）。每一種字型共用這張表，重新切的時候要一起換。

`titles.txt` 是標題的字型：一行一種，寫代號、做了前幾份、這幾份裡缺哪些字。書名有缺的字或更少見的字時，整個書名改用那種風格的內文字型，不會一個書名混兩種字。
