// ==UserScript==
// @name         Hololive 語音懸浮批量下載器 (Userscript)
// @namespace    hololive-shop-batch
// @version      3.1.1-userscript
// @description  Batch download Hololive shop voices — library WAV ZIP + detail MP3/WAV
// @author       ben2613
// @match        *://shop.hololivepro.com/*
// @match        *://*.hololivepro.com/*
// @grant        GM_xmlhttpRequest
// @connect      shop.hololivepro.com
// @connect      *.hololivepro.com
// @connect      cloudfront.net
// @connect      *
// @require      https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js
// @run-at       document-idle
// @license      MIT
// ==/UserScript==
/** Cross-origin binary fetch for Tampermonkey (replaces extension background.js). */
(function () {
  function gmBinary(url) {
    return new Promise((resolve, reject) => {
      const shop = /hololivepro\.com/i.test(url);
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        responseType: 'arraybuffer',
        withCredentials: shop,
        onload(resp) {
          if (resp.status < 200 || resp.status >= 300) {
            reject(new Error(`HTTP ${resp.status}`));
            return;
          }
          const buf = resp.response;
          if (!buf || !buf.byteLength) {
            reject(new Error('empty response'));
            return;
          }
          resolve(buf);
        },
        onerror: () => reject(new Error('GM_xmlhttpRequest failed')),
        ontimeout: () => reject(new Error('GM_xmlhttpRequest timeout')),
      });
    });
  }

  globalThis.HoloGmFetch = { binary: gmBinary };
})();globalThis.HOLO_TALENT_STRUCTURE = {"source":"https://shop.hololivepro.com/pages/talent","generatedAt":"2026-11-21T13:40:51.039Z","rootGroups":["ホロライブ","ホロスターズ","HOLOSTARS English","COVER","卒業"],"embeddedJson":{"QuicklookTalentDict":{"count":203,"fields":["name_ja","name_en","handle","image","theme_color"],"id":"QuicklookTalentDict","note":"flat list; no group/generation"},"hierarchy":"DOM member_item gr/ge classes + gene_lists labels (not in QuicklookTalentDict)"},"tree":{"COVER":{"holoAN":[{"collection":"/collections/izukimichiru","handle":"izukimichiru","image":"//shop.hololivepro.com/cdn/shop/collections/Izuki_Michiru_icon_942a29a4-4f07-442b-b553-66791472efa2.png?v=1762507427&width=120","name_en":"Izuki Michiru","name_ja":"井月みちる","theme_color":"#cb4b85"},{"collection":"/collections/hanazonosayaka","handle":"hanazonosayaka","image":"//shop.hololivepro.com/cdn/shop/collections/Hanazono_Sayaka_icon_ce807ac0-3959-46f0-a2f2-5a961c20cc60.png?v=1762746501&width=120","name_en":"Hanazono Sayaka","name_ja":"花園さやか","theme_color":"#f3d086"},{"collection":"/collections/kazeshiroyuki","handle":"kazeshiroyuki","image":"//shop.hololivepro.com/cdn/shop/collections/TL_KazeshiroYuki.png?v=1767325542&width=120","name_en":"Kazeshiro Yuki","name_ja":"風白ゆき","theme_color":"#92c3e8"}]},"HOLOSTARS English":{"ARMIS":[{"collection":"/collections/jurardtrexford","handle":"jurardtrexford","image":"//shop.hololivepro.com/cdn/shop/collections/5009_b735e142-f0c3-4e68-89fa-9b1cf74e03f7.png?v=1744284352&width=120","name_en":"Jurard T Rexford","name_ja":"ジュラルド・ティー・レクスフォード","theme_color":"#383635"},{"collection":"/collections/goldbullet","handle":"goldbullet","image":"//shop.hololivepro.com/cdn/shop/collections/10_5c488203-d469-4409-ac9f-4b3b7bf9c9f9.png?v=1744284379&width=120","name_en":"Goldbullet","name_ja":"ゴールドブレット","theme_color":"#0a6463"},{"collection":"/collections/octavio","handle":"octavio","image":"//shop.hololivepro.com/cdn/shop/collections/11_eac197d7-34d9-4461-a234-78642eb9e384.png?v=1744284410&width=120","name_en":"Octavio","name_ja":"オクタビオ","theme_color":"#1c449a"},{"collection":"/collections/crimzonruze","handle":"crimzonruze","image":"//shop.hololivepro.com/cdn/shop/collections/12_956b122d-a53e-4752-8c3a-f153fae15569.png?v=1744284443&width=120","name_en":"Crimzon Ruze","name_ja":"クリムゾン・ルーズ","theme_color":"#e60012"}],"TEMPUS":[{"collection":"/collections/regisaltare","handle":"regisaltare","image":"//shop.hololivepro.com/cdn/shop/collections/1_a84d4d5d-a5c7-4dbc-8c52-2b3a15caf794.png?v=1720498697&width=120","name_en":"Regis Altare","name_ja":"リージス・アルテア","theme_color":"#54acdc"},{"collection":"/collections/axelsyrios","handle":"axelsyrios","image":"//shop.hololivepro.com/cdn/shop/collections/3_9a2f64fe-1c4e-40aa-a8e9-6aa3dac2cb5a.png?v=1720498665&width=120","name_en":"Axel Syrios","name_ja":"アクセル・シリオス","theme_color":"#ff9603"},{"collection":"/collections/gavisbettel","handle":"gavisbettel","image":"//shop.hololivepro.com/cdn/shop/collections/5005_1176df71-daca-4f69-a760-ae4d4fdf25cd.png?v=1720498700&width=120","name_en":"Gavis Bettel","name_ja":"ガビス・ベッテル","theme_color":"#eb3da2"},{"collection":"/collections/machinaxflayon","handle":"machinaxflayon","image":"//shop.hololivepro.com/cdn/shop/collections/6__X_727809cb-703c-4fa9-b481-d230d14261ce.png?v=1783486802&width=120","name_en":"Machina X Flayon","name_ja":"マキナ・X・フレオン","theme_color":"#dd3f34"},{"collection":"/collections/banzoinhakka","handle":"banzoinhakka","image":"//shop.hololivepro.com/cdn/shop/collections/7_15f09294-da05-4805-8255-0cb9207b6058.png?v=1720498670&width=120","name_en":"Banzoin Hakka","name_ja":"万象院ハッカ","theme_color":"#c99bf6"},{"collection":"/collections/josuijishinri","handle":"josuijishinri","image":"//shop.hololivepro.com/cdn/shop/collections/8_292497bb-9ee3-472f-87f1-229ceb940f84.png?v=1720498669&width=120","name_en":"Josuiji Shinri","name_ja":"定水寺シンリ","theme_color":"#b44d32"}]},"ホロスターズ":{"1期生":[{"collection":"/collections/kanadeizuru","handle":"kanadeizuru","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783693247_4b7a7d94-157c-48a8-895b-366da5af51aa.jpg?v=1744357405&width=120","name_en":"Kanade Izuru","name_ja":"奏手イヅル","theme_color":"#122268"},{"collection":"/collections/hanasakimiyabi","handle":"hanasakimiyabi","image":"//shop.hololivepro.com/cdn/shop/collections/180245_190730_a49e037a-7d3c-459b-bf30-911f9bd26bb4.png?v=1720498617&width=120","name_en":"Hanasaki Miyabi","name_ja":"【配信活動終了】花咲みやび","theme_color":"#ff2f3f"},{"collection":"/collections/arurandeisu","handle":"arurandeisu","image":"//shop.hololivepro.com/cdn/shop/collections/TL_Arurandeisu.png?v=1777631371&width=120","name_en":"Arurandeisu","name_ja":"【配信活動終了】アルランディス","theme_color":"#2f6f4f"},{"collection":"/collections/rikka","handle":"rikka","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783731196_731fd615-d5f0-4c6c-a017-cd24d5f0a939.jpg?v=1720498620&width=120","name_en":"Rikka","name_ja":"【配信活動終了】律可","theme_color":"#eab3b8"}],"2期生":[{"collection":"/collections/astelleda","handle":"astelleda","image":"//shop.hololivepro.com/cdn/shop/collections/TL_Astel_Leda.png?v=1763710853&width=120","name_en":"Astel Leda","name_ja":"アステル・レダ","theme_color":"#0047ab"},{"collection":"/collections/kishidotemma","handle":"kishidotemma","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783745235_476ecc0a-25e6-45fe-8ef6-7061060f8814.jpg?v=1720498621&width=120","name_en":"Kishido Temma","name_ja":"【配信活動終了】岸堂天真","theme_color":"#fff799"},{"collection":"/collections/yukokuroberu","handle":"yukokuroberu","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783753215_bf82030f-dce3-479d-b820-69ea62cfafd2.jpg?v=1720498623&width=120","name_en":"Yukoku Roberu","name_ja":"夕刻ロベル","theme_color":"#eb6e00"}],"3期生":[{"collection":"/collections/kageyamashien","handle":"kageyamashien","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783760994_6c8c0353-6c75-4e74-8095-c81ef16e78d8.jpg?v=1720498623&width=120","name_en":"Kageyama Shien","name_ja":"【配信活動終了】影山シエン","theme_color":"#7a559b"},{"collection":"/collections/aragamioga","handle":"aragamioga","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783765680_3e6e73be-693c-4c9a-b8c4-9b5e9f6209cb.jpg?v=1720498626&width=120","name_en":"Aragami Oga","name_ja":"荒咬オウガ","theme_color":"#93ec2d"}],"UPROAR!!":[{"collection":"/collections/yatogamifuma","handle":"yatogamifuma","image":"//shop.hololivepro.com/cdn/shop/collections/10_54234523-3718-404f-8063-c9ae74719d43.png?v=1747020326&width=120","name_en":"Yatogami Fuma","name_ja":"夜十神封魔","theme_color":"#fabf13"},{"collection":"/collections/utsugiuyu","handle":"utsugiuyu","image":"//shop.hololivepro.com/cdn/shop/collections/11_bc16042a-d2c6-48b8-9835-7a36eaa92ae5.png?v=1720498660&width=120","name_en":"Utsugi Uyu","name_ja":"羽継烏有","theme_color":"#f7ede3"},{"collection":"/collections/minaserio","handle":"minaserio","image":"//shop.hololivepro.com/cdn/shop/collections/13_d854550e-fae2-49f2-b014-50b0c2f18988.png?v=1781075149&width=120","name_en":"Minase Rio","name_ja":"【配信活動終了】水無世燐央","theme_color":"#a4a8d4"}]},"ホロライブ":{"0期生":[{"collection":"/collections/tokinosora","handle":"tokinosora","image":"//shop.hololivepro.com/cdn/shop/collections/766395_704791_68301bcd-cd45-47d9-80e9-72204131b227.png?v=1788783614&width=120","name_en":"Tokino Sora","name_ja":"ときのそら","theme_color":"#6872f1"},{"collection":"/collections/robocosan","handle":"robocosan","image":"//shop.hololivepro.com/cdn/shop/collections/05dfrxBd_400x400_opgdih_5845062d-6490-4854-bcb1-727a98f0b188.png?v=1720498604&width=120","name_en":"Robocosan","name_ja":"ロボ子さん","theme_color":"#ee82ee"},{"collection":"/collections/azki","handle":"azki","image":"//shop.hololivepro.com/cdn/shop/collections/azki_thumb_7fcfc66c-0149-4adf-bac1-d3f62b18b1c3.png?v=1720498672&width=120","name_en":"AZKi","name_ja":"AZKi","theme_color":"#e22b6d"},{"collection":"/collections/sakuramiko","handle":"sakuramiko","image":"//shop.hololivepro.com/cdn/shop/collections/942505_354389_cbd80c85-9518-4482-b95a-f72989d20d61.png?v=1720498604&width=120","name_en":"Sakura Miko","name_ja":"さくらみこ","theme_color":"#fe9297"},{"collection":"/collections/hoshimachisuisei","handle":"hoshimachisuisei","image":"//shop.hololivepro.com/cdn/shop/collections/hoshimachi_suisei_thumb_png_3fe0f51c-8895-4e1b-9f19-4595c7ebb12f.png?v=1754036898&width=120","name_en":"Hoshimachi Suisei","name_ja":"星街すいせい","theme_color":"#6cb1ed"}],"1期生":[{"collection":"/collections/akirosenthal","handle":"akirosenthal","image":"//shop.hololivepro.com/cdn/shop/collections/aki_rosenthal_thumb_a813d48f-a29e-4750-8384-f63cba96589d.png?v=1764752843&width=120","name_en":"Aki Rosenthal","name_ja":"アキ・ローゼンタール","theme_color":"#bdff52"},{"collection":"/collections/akaihaato","handle":"akaihaato","image":"//shop.hololivepro.com/cdn/shop/collections/akai_haato_thumb_f6e8b9ea-ea0e-4f82-b84a-07028ef33905.png?v=1756879719&width=120","name_en":"Akai Haato","name_ja":"赤井はあと","theme_color":"#e73657"},{"collection":"/collections/shirakamifubuki","handle":"shirakamifubuki","image":"//shop.hololivepro.com/cdn/shop/collections/shirakami_fubuki_thumb_27ff3c6f-72cf-42b9-a68b-6e0317238ef3.png?v=1720498675&width=120","name_en":"Shirakami Fubuki","name_ja":"白上フブキ","theme_color":"#a1dffd"},{"collection":"/collections/natsuiromatsuri","handle":"natsuiromatsuri","image":"//shop.hololivepro.com/cdn/shop/collections/natsuiro_matsuri_thumb_72c0c48c-6060-45a7-900b-6ce2c6d321b1.png?v=1743127096&width=120","name_en":"Natsuiro Matsuri","name_ja":"夏色まつり","theme_color":"#f0c060"}],"2期生":[{"collection":"/collections/nakiriayame","handle":"nakiriayame","image":"//shop.hololivepro.com/cdn/shop/collections/nakiri_ayame_thumb_920f4b8d-610d-4fc9-a877-928ebacdca38.png?v=1729576272&width=120","name_en":"Nakiri Ayame","name_ja":"百鬼あやめ","theme_color":"#c7284f"},{"collection":"/collections/yuzukichoco","handle":"yuzukichoco","image":"//shop.hololivepro.com/cdn/shop/collections/yuzuki_choco_thumb_f843e8e5-c2e8-4efd-91be-8f9d9ed9ad82.png?v=1776851412&width=120","name_en":"Yuzuki Choco","name_ja":"癒月ちょこ","theme_color":"#dc415c"},{"collection":"/collections/oozorasubaru","handle":"oozorasubaru","image":"//shop.hololivepro.com/cdn/shop/collections/TL_Oozora_Subaru.png?v=1775026838&width=120","name_en":"Oozora Subaru","name_ja":"大空スバル","theme_color":"#e8ed79"}],"3期生":[{"collection":"/collections/usadapekora","handle":"usadapekora","image":"//shop.hololivepro.com/cdn/shop/collections/usada_pekora_thumb_8673447f-a69c-4faa-ad0f-c10652a85d8c.png?v=1733804068&width=120","name_en":"Usada Pekora","name_ja":"兎田ぺこら","theme_color":"#8dbdf5"},{"collection":"/collections/shiranuiflare","handle":"shiranuiflare","image":"//shop.hololivepro.com/cdn/shop/collections/shiranui_flare_thumb_2a6c104e-d19a-4c5e-a816-2875f29de096.png?v=1762325960&width=120","name_en":"Shiranui Flare","name_ja":"不知火フレア","theme_color":"#fc5e24"},{"collection":"/collections/shiroganenoel","handle":"shiroganenoel","image":"//shop.hololivepro.com/cdn/shop/collections/shirogane_noel_thumb_4ffcf9d8-f598-4a2a-820a-992277e69e69.png?v=1771399121&width=120","name_en":"Shirogane Noel","name_ja":"白銀ノエル","theme_color":"#d2dcdc"},{"collection":"/collections/houshoumarine","handle":"houshoumarine","image":"//shop.hololivepro.com/cdn/shop/collections/houshou_marine_thumb_5d010f94-aab3-433d-9366-5fd16bc6c729.png?v=1743127063&width=120","name_en":"Houshou Marine","name_ja":"宝鐘マリン","theme_color":"#d40032"}],"4期生":[{"collection":"/collections/tsunomakiwatame","handle":"tsunomakiwatame","image":"//shop.hololivepro.com/cdn/shop/collections/tsunomaki_watame_thumb_8ebdb730-8e7e-463f-98e9-9ae696c4575f.png?v=1720498614&width=120","name_en":"Tsunomaki Watame","name_ja":"角巻わため","theme_color":"#fcf5c1"},{"collection":"/collections/tokoyamitowa","handle":"tokoyamitowa","image":"//shop.hololivepro.com/cdn/shop/collections/tokoyami_towa_thumb_6d13a662-6c4a-4856-a082-2e0946640f9f.png?v=1789013906&width=120","name_en":"Tokoyami Towa","name_ja":"常闇トワ","theme_color":"#ee2aa8"},{"collection":"/collections/himemoriluna","handle":"himemoriluna","image":"//shop.hololivepro.com/cdn/shop/collections/himemori_luna_thumb_8e66bbd0-4e40-4b9b-acd2-6238e7b160c1.png?v=1760410608&width=120","name_en":"Himemori Luna","name_ja":"姫森ルーナ","theme_color":"#faa3d5"}],"5期生":[{"collection":"/collections/yukihanalamy","handle":"yukihanalamy","image":"//shop.hololivepro.com/cdn/shop/collections/yukihana_lamy_thumb_5dc9ca5a-46fc-436c-a335-d79937b16057.png?v=1745395315&width=120","name_en":"Yukihana Lamy","name_ja":"雪花ラミィ","theme_color":"#47a3f4"},{"collection":"/collections/momosuzunene","handle":"momosuzunene","image":"//shop.hololivepro.com/cdn/shop/collections/momosuzu_nene_thumb_a1c92915-81c4-4a03-9e9a-4ed4d1deffeb.png?v=1720498614&width=120","name_en":"Momosuzu Nene","name_ja":"桃鈴ねね","theme_color":"#f78e2a"},{"collection":"/collections/shishirobotan","handle":"shishirobotan","image":"//shop.hololivepro.com/cdn/shop/collections/shishiro_botan_thumb_f96fcb61-a29f-449d-b62f-0d513fe088e5.png?v=1720498693&width=120","name_en":"Shishiro Botan","name_ja":"獅白ぼたん","theme_color":"#665f6d"},{"collection":"/collections/omarupolka","handle":"omarupolka","image":"//shop.hololivepro.com/cdn/shop/collections/omaru_polka_thumb_123f3592-3675-4cac-a2f7-cf5c0766fe26.png?v=1781075203&width=120","name_en":"Omaru Polka","name_ja":"尾丸ポルカ","theme_color":"#e8306e"}],"AREA15":[{"collection":"/collections/ayundarisu","handle":"ayundarisu","image":"//shop.hololivepro.com/cdn/shop/collections/Ayunda_Risu_6f647716-c2a1-42dd-a268-56a660ce1836.png?v=1776851343&width=120","name_en":"Ayunda Risu","name_ja":"アユンダ・リス","theme_color":"#f6bbbb"},{"collection":"/collections/moonahoshinova","handle":"moonahoshinova","image":"//shop.hololivepro.com/cdn/shop/collections/Moona_Hoshinova_dcbf0aa1-6382-4519-9ce6-b1351452737a.png?v=1720498620&width=120","name_en":"Moona Hoshinova","name_ja":"ムーナ・ホシノヴァ","theme_color":"#b19ddc"},{"collection":"/collections/airaniiofifteen","handle":"airaniiofifteen","image":"//shop.hololivepro.com/cdn/shop/collections/Airani_Iofifteen_6bd35fc2-7628-4864-8440-d45b3d2af9ae.png?v=1793782113&width=120","name_en":"Airani Iofifteen","name_ja":"アイラニ・イオフィフティーン","theme_color":"#b3ee55"}],"Advent":[{"collection":"/collections/shiorinovella","handle":"shiorinovella","image":"//shop.hololivepro.com/cdn/shop/collections/4013_e3d4f31f-a483-4011-b1fd-6cc297bfd2d4.png?v=1725328974&width=120","name_en":"Shiori Novella","name_ja":"シオリ・ノヴェラ","theme_color":"#b8a0cd"},{"collection":"/collections/kosekibijou","handle":"kosekibijou","image":"//shop.hololivepro.com/cdn/shop/collections/4014_ea82e64b-523a-43ab-b974-815c1ea77e3d.png?v=1725328947&width=120","name_en":"Koseki Bijou","name_ja":"古石ビジュー","theme_color":"#6e5bf4"},{"collection":"/collections/nerissaravencroft","handle":"nerissaravencroft","image":"//shop.hololivepro.com/cdn/shop/collections/4015_f05872ce-50ad-455c-a65b-f19667ffdf09.png?v=1725328921&width=120","name_en":"Nerissa Ravencroft","name_ja":"ネリッサ・レイヴンクロフト","theme_color":"#2233fb"},{"collection":"/collections/fuwawaabyssgard","handle":"fuwawaabyssgard","image":"//shop.hololivepro.com/cdn/shop/collections/4016_df5f6c57-4539-4075-8604-1bb007205e4c.png?v=1725328892&width=120","name_en":"Fuwawa Abyssgard","name_ja":"フワワ・アビスガード","theme_color":"#67b2ff"},{"collection":"/collections/mococoabyssgard","handle":"mococoabyssgard","image":"//shop.hololivepro.com/cdn/shop/collections/4017_11e92402-4650-4815-8008-219f17f77de9.png?v=1744284285&width=120","name_en":"Mococo Abyssgard","name_ja":"モココ・アビスガード","theme_color":"#f7a6ca"}],"FLOW GLOW":[{"collection":"/collections/isakiriona","handle":"isakiriona","image":"//shop.hololivepro.com/cdn/shop/collections/Isaki_Riona.png?v=1764238233&width=120","name_en":"Isaki Riona","name_ja":"響咲リオナ","theme_color":"#fe3480"},{"collection":"/collections/koganeiniko","handle":"koganeiniko","image":"//shop.hololivepro.com/cdn/shop/collections/Koganei_Niko.png?v=1764238312&width=120","name_en":"Koganei Niko","name_ja":"虎金妃笑虎","theme_color":"#f58017"},{"collection":"/collections/mizumiyasu","handle":"mizumiyasu","image":"//shop.hololivepro.com/cdn/shop/collections/Mizumiya_Su.png?v=1764238337&width=120","name_en":"Mizumiya Su","name_ja":"水宮枢","theme_color":"#71e5ff"},{"collection":"/collections/rindochihaya","handle":"rindochihaya","image":"//shop.hololivepro.com/cdn/shop/collections/Rindo_Chihaya.png?v=1764238360&width=120","name_en":"Rindo Chihaya","name_ja":"輪堂千速","theme_color":"#37baba"},{"collection":"/collections/kikiraravivi","handle":"kikiraravivi","image":"//shop.hololivepro.com/cdn/shop/collections/Kikirara_Vivi.png?v=1764238385&width=120","name_en":"Kikirara Vivi","name_ja":"綺々羅々ヴィヴィ","theme_color":"#ff90cc"}],"Justice":[{"collection":"/collections/elizabethrosebloodflame","handle":"elizabethrosebloodflame","image":"//shop.hololivepro.com/cdn/shop/collections/elizabeth_Rose_bloodflame_thumb_cd9861df-84ea-4153-90b8-d825e4f30aa1.png?v=1755572977&width=120","name_en":"Elizabeth Rose Bloodflame","name_ja":"エリザベス・ローズ・ブラッドフレイム","theme_color":"#c7383b"},{"collection":"/collections/gigimurin","handle":"gigimurin","image":"//shop.hololivepro.com/cdn/shop/collections/gigi_murin_thumb_f18124e0-0725-4124-83f0-f193e429aa72.png?v=1755573033&width=120","name_en":"Gigi Murin","name_ja":"ジジ・ムリン","theme_color":"#fdb440"},{"collection":"/collections/ceciliaimmergreen","handle":"ceciliaimmergreen","image":"//shop.hololivepro.com/cdn/shop/collections/cecilia_immergreen_thumb_a54974e8-6ba9-4250-af8c-7cc7da48b3c9.png?v=1755573011&width=120","name_en":"Cecilia Immergreen","name_ja":"セシリア・イマーグリーン","theme_color":"#119a5c"},{"collection":"/collections/raorapanthera","handle":"raorapanthera","image":"//shop.hololivepro.com/cdn/shop/collections/raora_panthera_thumb_bc028862-9a0f-44a1-a5b4-8071c7f95880.png?v=1755573057&width=120","name_en":"Raora Panthera","name_ja":"ラオーラ・パンテーラ","theme_color":"#f087a9"}],"Myth":[{"collection":"/collections/moricalliope","handle":"moricalliope","image":"//shop.hololivepro.com/cdn/shop/collections/603788_561144_8d1fcaa9-5127-48e9-886f-2b3f62850fc7.png?v=1743127158&width=120","name_en":"Mori Calliope","name_ja":"森カリオペ","theme_color":"#c90d40"},{"collection":"/collections/takanashikiara","handle":"takanashikiara","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783353321_a097c1c3-c661-4a89-bad2-94d1d2524c51.jpg?v=1720498623&width=120","name_en":"Takanashi Kiara","name_ja":"小鳥遊キアラ","theme_color":"#ff511c"},{"collection":"/collections/ninomaeinanis","handle":"ninomaeinanis","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783429557_264d8362-04f2-47b3-b99a-9e56ce327b1f.jpg?v=1720498628&width=120","name_en":"Ninomae Ina'nis","name_ja":"一伊那尓栖","theme_color":"#62567e"},{"collection":"/collections/watsonamelia","handle":"watsonamelia","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783546023_6c3ca2f9-9f50-43db-b5aa-71b7fdd8cffa.jpg?v=1720498629&width=120","name_en":"Watson Amelia","name_ja":"【配信活動終了】ワトソン・アメリア","theme_color":"#f8db92"}],"Promise":[{"collection":"/collections/irys","handle":"irys","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783630725_7255499e-ad96-4ec2-9f49-ca310d438a0c.jpg?v=1720498629&width=120","name_en":"IRyS","name_ja":"IRyS","theme_color":"#e10e5b"},{"collection":"/collections/ourokronii","handle":"ourokronii","image":"//shop.hololivepro.com/cdn/shop/collections/4010_681e6923-73fd-4fa0-96fe-75fdbff57e4f.png?v=1720498680&width=120","name_en":"Ouro Kronii","name_ja":"オーロ・クロニー","theme_color":"#20318b"},{"collection":"/collections/hakosbaelz","handle":"hakosbaelz","image":"//shop.hololivepro.com/cdn/shop/collections/4012_e14024e7-d55c-4307-8f98-c75ba151d7b9.png?v=1720498688&width=120","name_en":"Hakos Baelz","name_ja":"ハコス・ベールズ","theme_color":"#d72517"}],"ReGLOSS":[{"collection":"/collections/otonosekanade","handle":"otonosekanade","image":"//shop.hololivepro.com/cdn/shop/collections/Otonose_Kanade_b5f010d6-8701-4e6b-9717-e40b26933d37.png?v=1727947621&width=120","name_en":"Otonose Kanade","name_ja":"音乃瀬奏","theme_color":"#ffe7b5"},{"collection":"/collections/ichijouririka","handle":"ichijouririka","image":"//shop.hololivepro.com/cdn/shop/collections/Ichijou_Ririka_86ca8849-7fbc-4c58-a21b-85095343bec0.png?v=1787730713&width=120","name_en":"Ichijou Ririka","name_ja":"一条莉々華","theme_color":"#f47da9"},{"collection":"/collections/juufuuteiraden","handle":"juufuuteiraden","image":"//shop.hololivepro.com/cdn/shop/collections/Juufuutei_Raden_839a4700-1f1e-468e-ab67-0c31100f022a.png?v=1780651777&width=120","name_en":"Juufuutei Raden","name_ja":"儒烏風亭らでん","theme_color":"#3c7c71"},{"collection":"/collections/todorokihajime","handle":"todorokihajime","image":"//shop.hololivepro.com/cdn/shop/collections/Todoroki_Hajime_49bdc4d4-e0c0-4f8e-9e41-4dc45a5a4c69.png?v=1727947532&width=120","name_en":"Todoroki Hajime","name_ja":"轟はじめ","theme_color":"#b6b9ff"}],"holoh3ro":[{"collection":"/collections/vestiazeta","handle":"vestiazeta","image":"//shop.hololivepro.com/cdn/shop/collections/1_14d0b07f-979b-44c9-aee4-ef9ae1ab01ed.png?v=1787288503&width=120","name_en":"Vestia Zeta","name_ja":"ベスティア・ゼータ","theme_color":"#bab9c3"},{"collection":"/collections/kaelakovalskia","handle":"kaelakovalskia","image":"//shop.hololivepro.com/cdn/shop/collections/2_6f97452e-3ee5-4ecf-8f72-80ae8689b2da.png?v=1778664241&width=120","name_en":"Kaela Kovalskia","name_ja":"カエラ・コヴァルスキア","theme_color":"#ff3d3d"},{"collection":"/collections/kobokanaeru","handle":"kobokanaeru","image":"//shop.hololivepro.com/cdn/shop/collections/3009_ea866b3c-965c-4121-8591-82a24ca25782.png?v=1720498697&width=120","name_en":"Kobo Kanaeru","name_ja":"こぼ・かなえる","theme_color":"#393464"}],"holoro":[{"collection":"/collections/kureijiollie","handle":"kureijiollie","image":"//shop.hololivepro.com/cdn/shop/collections/Kureiji_Ollie_6c8c2ed4-717c-4337-9271-87f557c968ef.png?v=1720498626&width=120","name_en":"Kureiji Ollie","name_ja":"クレイジー・オリー","theme_color":"#d60e54"},{"collection":"/collections/anyamelfissa","handle":"anyamelfissa","image":"//shop.hololivepro.com/cdn/shop/collections/Anya_Melfissa_ed09386a-8140-49f1-9280-092bfe5b62c3.png?v=1720498624&width=120","name_en":"Anya Melfissa","name_ja":"アーニャ・メルフィッサ","theme_color":"#f2c95c"},{"collection":"/collections/pavoliareine","handle":"pavoliareine","image":"//shop.hololivepro.com/cdn/shop/collections/Pavolia_Reine_749b8600-01c1-452c-bd10-a1cc8c88be7a.png?v=1720498627&width=120","name_en":"Pavolia Reine","name_ja":"パヴォリア・レイネ","theme_color":"#0f52ba"}],"アソビ★まわり隊！":[{"collection":"/collections/achichimela","handle":"achichimela","image":"//shop.hololivepro.com/cdn/shop/collections/Achichi_Mela.png?v=1790307045&width=120","name_en":"Achichi Mela","name_ja":"熱千めら","theme_color":"#53b0ff"},{"collection":"/collections/sorashinasopia","handle":"sorashinasopia","image":"//shop.hololivepro.com/cdn/shop/collections/Sorashina_Sopia.png?v=1790233921&width=120","name_en":"Sorashina Sopia","name_ja":"宙科そぴあ","theme_color":"#7b85ff"},{"collection":"/collections/suzunatsuzuri","handle":"suzunatsuzuri","image":"//shop.hololivepro.com/cdn/shop/collections/Suzuna_Tsuzuri.png?v=1790233820&width=120","name_en":"Suzuna Tsuzuri","name_ja":"鈴鳴つづり","theme_color":"#bb1f25"},{"collection":"/collections/hyakutokyoko","handle":"hyakutokyoko","image":"//shop.hololivepro.com/cdn/shop/collections/Hyakuto_Kyoko.png?v=1790233380&width=120","name_en":"Hyakuto Kyoko","name_ja":"百灯キョーコ","theme_color":"#ff862e"}],"ホロライブゲーマーズ":[{"collection":"/collections/shirakamifubuki","handle":"shirakamifubuki","image":"//shop.hololivepro.com/cdn/shop/collections/shirakami_fubuki_thumb_27ff3c6f-72cf-42b9-a68b-6e0317238ef3.png?v=1720498675&width=120","name_en":"Shirakami Fubuki","name_ja":"白上フブキ","theme_color":"#a1dffd"},{"collection":"/collections/ookamimio","handle":"ookamimio","image":"//shop.hololivepro.com/cdn/shop/collections/ookami_mio_thumb_047e0b44-9b37-432d-aed1-3851f670732f.png?v=1789010909&width=120","name_en":"Ookami Mio","name_ja":"大神ミオ","theme_color":"#de2e2a"},{"collection":"/collections/nekomataokayu","handle":"nekomataokayu","image":"//shop.hololivepro.com/cdn/shop/collections/nekomata_okayu_thumb_ad879e43-2bc3-45bf-9371-79eb27efb772.png?v=1752043897&width=120","name_en":"Nekomata Okayu","name_ja":"猫又おかゆ","theme_color":"#d153ee"},{"collection":"/collections/inugamikorone","handle":"inugamikorone","image":"//shop.hololivepro.com/cdn/shop/collections/inugami_korone_thumb_c1e1b3f7-f07b-41eb-bdfc-d1e153db409f.png?v=1720498608&width=120","name_en":"Inugami Korone","name_ja":"戌神ころね","theme_color":"#ffd65b"}],"秘密結社holoX":[{"collection":"/collections/la-darknesss","handle":"la-darknesss","image":"//shop.hololivepro.com/cdn/shop/collections/5b12f4e519c37a3dca0103f7036bdaa9_02fd57eb-0768-45e5-b152-e107312ac02b.png?v=1720498693&width=120","name_en":"La+ Darknesss","name_ja":"ラプラス・ダークネス","theme_color":"#936cc6"},{"collection":"/collections/takanelui","handle":"takanelui","image":"//shop.hololivepro.com/cdn/shop/collections/0a3c15482976f15cc8c97c9aad27b45a_257ed630-a25c-4a25-aab5-9d3de95043b1.png?v=1787730847&width=120","name_en":"Takane Lui","name_ja":"鷹嶺ルイ","theme_color":"#831550"},{"collection":"/collections/hakuikoyori","handle":"hakuikoyori","image":"//shop.hololivepro.com/cdn/shop/collections/bc7d51d9580d2f96bf9bfe8250d44858_49c3d443-14b0-4ec6-9ad6-c3d9e6b333d3.png?v=1785313834&width=120","name_en":"Hakui Koyori","name_ja":"博衣こより","theme_color":"#ffacd3"},{"collection":"/collections/sakamatachloe","handle":"sakamatachloe","image":"//shop.hololivepro.com/cdn/shop/collections/083ddbb00e0ba3b0fdd5fd3ed6e41b05_8ead8b42-0e6f-4f5c-895e-20f67d084cc5.png?v=1736508974&width=120","name_en":"Sakamata Chloe","name_ja":"【配信活動終了】沙花叉クロヱ","theme_color":"#cf4c4a"},{"collection":"/collections/kazamairoha","handle":"kazamairoha","image":"//shop.hololivepro.com/cdn/shop/collections/94246cc34ccfd4ca1613c9ec7cc41675_5cd01a4c-1071-4190-9105-cc44db698a56.png?v=1720498639&width=120","name_en":"Kazama Iroha","name_ja":"風真いろは","theme_color":"#93dcd8"}]},"卒業":{"(All)":[{"collection":"/collections/minatoaqua","handle":"minatoaqua","image":"//shop.hololivepro.com/cdn/shop/collections/minato_aqua_thumb_41fceac0-073a-430d-8a23-93a5c66efa94.png?v=1724921762&width=120","name_en":"Minato Aqua","name_ja":"【卒業】湊あくあ","theme_color":"#fcb5da"},{"collection":"/collections/murasakishion","handle":"murasakishion","image":"//shop.hololivepro.com/cdn/shop/collections/3D_01_a94c02cb-503d-4f9e-9236-c8560d509168.png?v=1744339726&width=120","name_en":"Murasaki Shion","name_ja":"【卒業】紫咲シオン","theme_color":"#914baf"},{"collection":"/collections/amanekanata","handle":"amanekanata","image":"//shop.hololivepro.com/cdn/shop/collections/amane_kanata_thumb_6c4e3ca9-c060-41fa-9ed3-48df702597ca.png?v=1720498603&width=120","name_en":"Amane Kanata","name_ja":"【卒業】天音かなた","theme_color":"#8cd6e0"},{"collection":"/collections/kiryucoco","handle":"kiryucoco","image":"//shop.hololivepro.com/cdn/shop/collections/kiryu_coco_thumb_aeb5505d-78ad-41de-bda9-38017bab23ea.png?v=1720498613&width=120","name_en":"Kiryu Coco","name_ja":"【卒業】桐生ココ","theme_color":"#ff9632"},{"collection":"/collections/gawrgura","handle":"gawrgura","image":"//shop.hololivepro.com/cdn/shop/collections/messageImage_1626783497310_1cb9c84d-526b-4814-8deb-0daabd13cf8d.jpg?v=1720498630&width=120","name_en":"Gawr Gura","name_ja":"【卒業】がうる・ぐら","theme_color":"#5d81c7"},{"collection":"/collections/tsukumosana","handle":"tsukumosana","image":"//shop.hololivepro.com/cdn/shop/collections/sub4_1_c11b0e66-c985-4b1e-a8de-ee63e86dee76.png?v=1720498634&width=120","name_en":"Tsukumo Sana","name_ja":"【卒業】九十九佐命","theme_color":"#deb232"},{"collection":"/collections/ceresfauna","handle":"ceresfauna","image":"//shop.hololivepro.com/cdn/shop/collections/sub7_1_cd97b13c-a950-4d86-84da-c6c637f2ef65.png?v=1720498634&width=120","name_en":"Ceres Fauna","name_ja":"【卒業】セレス・ファウナ","theme_color":"#add198"},{"collection":"/collections/nanashimumei","handle":"nanashimumei","image":"//shop.hololivepro.com/cdn/shop/collections/sub6_1_5df6c8ec-c67b-4d73-8995-3571edc67bc3.png?v=1720498636&width=120","name_en":"Nanashi Mumei","name_ja":"【卒業】七詩ムメイ","theme_color":"#b99c90"},{"collection":"/collections/hiodoshiao","handle":"hiodoshiao","image":"//shop.hololivepro.com/cdn/shop/collections/Hiodoshi_Ao_82799200-a2b3-43d4-ba80-5e0f52201e5a.png?v=1727947496&width=120","name_en":"Hiodoshi Ao","name_ja":"【卒業】火威青","theme_color":"#1d3467"},{"collection":"/collections/kagamikira","handle":"kagamikira","image":"//shop.hololivepro.com/cdn/shop/collections/1002_9f25b075-1378-4cea-a8be-f29393777edd.png?v=1720498694&width=120","name_en":"Kagami Kira","name_ja":"【卒業】鏡見キラ","theme_color":"#00efef"},{"collection":"/collections/magnidezmond","handle":"magnidezmond","image":"//shop.hololivepro.com/cdn/shop/collections/2_36145d79-97c9-47d7-a47a-252de04326b9.png?v=1720498699&width=120","name_en":"Magni Dezmond","name_ja":"【卒業】マグニ・デズモンド","theme_color":"#463464"},{"collection":"/collections/noirvesper","handle":"noirvesper","image":"//shop.hololivepro.com/cdn/shop/collections/5004_vesper_9019e748-829e-42d0-9564-56795ff72b2f.png?v=1720498699&width=120","name_en":"Noir Vesper","name_ja":"【卒業】ノワール・ヴェスパー","theme_color":"#c8ccd0"},{"collection":"/collections/friend-a","handle":"friend-a","image":"//shop.hololivepro.com/cdn/shop/collections/0029__A_89950c41-0f0b-470b-97a1-ec8fb71e7016.png?v=1720498688&width=120","name_en":"A-chan / Friend A","name_ja":"【退職】友人Ａ（えーちゃん）","theme_color":"#373987"},{"collection":"/collections/harusakinodoka","handle":"harusakinodoka","image":"//shop.hololivepro.com/cdn/shop/collections/0040___Live2D__fix_df0dbc71-8909-4fa7-bd72-a72110b4d9c5.png?v=1762330565&width=120","name_en":"Harusaki Nodoka","name_ja":"【退職】春先のどか","theme_color":"#e3f1cd"}]}}};
/**
 * Parse order-item detail HTML (from fetch + credentials) for download metadata.
 * Phase 1: WAV is available without opening the action menu; MP3 is not in raw HTML.
 */
(function () {
  const global = typeof globalThis !== 'undefined' ? globalThis : window;

  function parseOrderItemHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const productTitle = doc.querySelector('h4')?.textContent?.trim() || '';

    const files = [];
    for (const audio of doc.querySelectorAll('audio[data-file-id]')) {
      const fileId = audio.getAttribute('data-file-id');
      const orderId = audio.getAttribute('data-order-id');
      const itemId = audio.getAttribute('data-item-id');
      if (!fileId) continue;

      const wavUrl = audio.querySelector('source[type="audio/wav"]')?.src || '';
      const dlLinks = [
        ...doc.querySelectorAll(`a[href*="/apps/downloads/downloads/${fileId}"]`),
      ];
      const shopDownloadUrl = dlLinks[0]?.href || '';
      const trackTitle =
        audio.closest('div.track')?.querySelector('.track-name')?.textContent?.trim() ||
        dlLinks.find((a) => /\.wav/i.test(a.textContent))?.textContent?.trim().replace(/\.wav$/i, '') ||
        '';

      files.push({ fileId, orderId, itemId, trackTitle, wavUrl, shopDownloadUrl });
    }

    return {
      productTitle,
      files,
      mp3InHtml: /\.mp3/i.test(html),
      wavInHtml: /\.wav/i.test(html),
    };
  }

  async function fetchOrderItemPage(itemUrl) {
    const url = (itemUrl || '').split('#')[0].split('?')[0];
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    return { url, html, ...parseOrderItemHtml(html) };
  }

  /** Compare fetch-parse vs live DOM (opens first action-icon menu when present). */
  async function probeOrderItemDownloads(itemUrl) {
    const fetched = await fetchOrderItemPage(itemUrl);
    let liveMenuMp3 = '';
    let liveActionIcons = 0;
    if (location.pathname.includes('/order_items/')) {
      liveActionIcons = document.querySelectorAll('div.action-icon').length;
      const icon = document.querySelector('div.action-icon');
      if (icon) {
        icon.click();
        await new Promise((r) => setTimeout(r, 350));
        liveMenuMp3 =
          [...document.querySelectorAll('a')].find((a) => a.href?.includes('.mp3'))?.href || '';
      }
    }
    return {
      fetched: {
        productTitle: fetched.productTitle,
        fileCount: fetched.files.length,
        mp3InHtml: fetched.mp3InHtml,
        wavInHtml: fetched.wavInHtml,
        files: fetched.files.map((f) => ({
          fileId: f.fileId,
          trackTitle: f.trackTitle,
          hasWavUrl: !!f.wavUrl,
          hasShopDownloadUrl: !!f.shopDownloadUrl,
        })),
      },
      live: { actionIcons: liveActionIcons, menuMp3Found: !!liveMenuMp3 },
      conclusion:
        fetched.mp3InHtml || !liveMenuMp3
          ? fetched.mp3InHtml
            ? 'mp3_present_in_html'
            : 'mp3_likely_needs_menu_or_api'
          : 'mp3_only_after_menu',
    };
  }

  global.HoloOrderItemParse = { parseOrderItemHtml, fetchOrderItemPage, probeOrderItemDownloads };
})();(function () {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function safeName(str, fallback) {
    const s = (str || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/\s+/g, ' ').trim();
    return (s || fallback).slice(0, 100);
  }

  function pickDownloadUrl(file, format) {
    if (format === 'wav') return file.shopDownloadUrl || file.wavUrl || '';
    return '';
  }

  /** GM_xmlhttpRequest (userscript); page fetch only for same-origin shop HTML. */
  async function fetchBinary(url) {
    const shop = /hololivepro\.com/i.test(url);
    if (globalThis.HoloGmFetch?.binary) {
      return globalThis.HoloGmFetch.binary(url);
    }
    const res = await fetch(url, { credentials: shop ? 'include' : 'omit', redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = await res.arrayBuffer();
    if (!buf.byteLength) throw new Error('empty response');
    return buf;
  }

  async function streamZipToWritable(zip, writable, onProgress) {
    const writer = writable.getWriter();
    try {
      await new Promise((resolve, reject) => {
        const stream = zip.generateInternalStream({ type: 'uint8array', compression: 'STORE' });
        let chain = Promise.resolve();
        stream.on('error', reject);
        stream.on('data', (chunk) => {
          chain = chain.then(() => writer.write(chunk));
        });
        stream.on('end', () => {
          chain.then(resolve).catch(reject);
        });
        if (onProgress) onProgress({ pct: 98, text: 'ZIP をストリーム書き込み…' });
        stream.resume();
      });
      // writer.close() commits the file; do not call writable.close() while locked
      await writer.close();
    } catch (err) {
      try {
        await writer.abort(err);
      } catch (_e) {
        /* ignore */
      }
      throw err;
    }
  }

  async function buildFilteredZip(itemLinks, format, opts = {}) {
    const JSZip = globalThis.JSZip;
    if (!JSZip) throw new Error('JSZip not loaded');
    const fetchPage = globalThis.HoloOrderItemParse?.fetchOrderItemPage;
    if (!fetchPage) throw new Error('HoloOrderItemParse not loaded');

    const delayProduct = opts.delayProductMs ?? 1200;
    const delayFile = opts.delayFileMs ?? 600;
    const onProgress = opts.onProgress || (() => {});
    const productTotal = itemLinks.length;

    function reportProgress(pi, fileIndex, fileCount, text) {
      const share = 90 / Math.max(productTotal, 1);
      const inner = fileCount > 0 ? (fileIndex + 0.5) / fileCount : 0.2;
      const pct = Math.min(95, Math.round(5 + (pi + inner) * share));
      onProgress({ pct, text });
    }

    const zip = new JSZip();
    const stats = { products: 0, filesOk: 0, filesFail: 0 };

    onProgress({ pct: 2, text: `商品 0 / ${productTotal} 準備中…` });

    for (let pi = 0; pi < itemLinks.length; pi++) {
      const link = itemLinks[pi];
      const href = link.href.split('?')[0];
      const listTitle = link.dataset.holoTitle || link.textContent.trim();
      reportProgress(pi, 0, 1, `商品 ${pi + 1}/${productTotal}: ${listTitle.slice(0, 32)}…`);

      let page;
      try {
        page = await fetchPage(href);
      } catch (err) {
        console.warn('[holo-batch] page', href, err);
        stats.filesFail += 1;
        await sleep(delayProduct);
        continue;
      }

      const folder = safeName(page.productTitle || listTitle, `product_${pi + 1}`);
      stats.products += 1;
      const usedPaths = new Set();
      const files = page.files || [];
      let fi = 0;

      for (const file of files) {
        const url = pickDownloadUrl(file, format);
        if (!url) {
          stats.filesFail += 1;
          continue;
        }
        reportProgress(
          pi,
          fi,
          files.length,
          `商品 ${pi + 1}/${productTotal} · ファイル ${fi + 1}/${files.length || 1}`
        );
        try {
          const binary = await fetchBinary(url);
          let base = safeName(file.trackTitle, `file_${file.fileId}`);
          const ext = `.${format}`;
          if (!base.toLowerCase().endsWith(ext)) base += ext;
          let zipPath = `${folder}/${base}`.normalize('NFC');
          let n = 2;
          while (usedPaths.has(zipPath)) {
            zipPath = `${folder}/${safeName(file.trackTitle, `file_${file.fileId}`)}_${n}${ext}`.normalize(
              'NFC'
            );
            n += 1;
          }
          usedPaths.add(zipPath);
          zip.file(zipPath, binary, { binary: true });
          stats.filesOk += 1;
        } catch (err) {
          console.warn('[holo-batch] file', file.fileId, err);
          stats.filesFail += 1;
        }
        await sleep(delayFile);
        fi += 1;
      }
      await sleep(delayProduct);
    }

    if (stats.filesOk === 0) throw new Error('ダウンロードできたファイルがありません');

    if (opts.zipWritable) {
      await streamZipToWritable(zip, opts.zipWritable, onProgress);
      onProgress({ pct: 100, text: '保存完了' });
      return { stats, streamed: true };
    }

    onProgress({ pct: 97, text: 'ZIP を生成中…' });
    const blob = await zip.generateAsync(
      { type: 'blob', compression: 'STORE' },
      (meta) => {
        const pct = 97 + Math.round(meta.percent / 100) * 2;
        onProgress({ pct: Math.min(99, pct), text: `ZIP を生成中… ${Math.round(meta.percent)}%` });
      }
    );
    onProgress({ pct: 100, text: 'ダウンロード準備完了' });
    return { blob, stats };
  }

  function safeFileToken(str, maxLen = 36) {
    return (str || '')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, maxLen);
  }

  function buildZipFileName(format, filterInfo = {}) {
    const stamp = new Date().toISOString().slice(0, 10);
    const segments = ['hololive-library', format, stamp];
    const q = filterInfo.titleQuery?.trim();
    if (q) segments.push(`q-${safeFileToken(q, 28)}`);
    const talents = filterInfo.talentNames || [];
    if (talents.length) {
      const shown = talents.slice(0, 2).map((n) => safeFileToken(n, 24));
      let block = `talent-${shown.join('_')}`;
      if (talents.length > 2) block += `_+${talents.length - 2}`;
      segments.push(block);
    }
    if (!q && !talents.length && filterInfo.itemCount) {
      segments.push(`${filterInfo.itemCount}items`);
    }
    let name = `${segments.join('-')}.zip`;
    if (name.length > 200) name = `${name.slice(0, 196)}.zip`;
    return name;
  }

  function saveZipBlob(blob, format, filterInfo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = buildZipFileName(format, filterInfo);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 120_000);
  }

  async function runFromVisibleItems(format, getVisibleLinks, onProgress, filterInfo) {
    const items = getVisibleLinks();
    if (!items.length) throw new Error('表示中の商品がありません');

    if (format === 'mp3') {
      throw new Error('ライブラリ ZIP の MP3 は未対応です（CORS・署名 URL）。WAV を使うか、商品詳細ページの一括ボタンを使ってください。');
    }

    if (items.length > 10) {
      const ok = confirm(
        `表示中の商品は ${items.length} 件です（10 件超）。順次ダウンロードのため時間がかかり、サーバー負荷も大きくなります。\n続行しますか？`
      );
      if (!ok) return { cancelled: true };
    }

    const filterMeta = { ...filterInfo, itemCount: items.length };
    const buildOpts = { onProgress };
    const zipName = buildZipFileName(format, filterMeta);

    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: zipName,
          types: [{ description: 'ZIP archive', accept: { 'application/zip': ['.zip'] } }],
        });
        buildOpts.zipWritable = await handle.createWritable();
      } catch (err) {
        if (err?.name === 'AbortError') return { cancelled: true };
        console.warn('[holo-batch] showSaveFilePicker', err);
      }
    }

    const result = await buildFilteredZip(items, format, buildOpts);
    if (result.blob) saveZipBlob(result.blob, format, filterMeta);
    return { cancelled: false, stats: result.stats, streamed: !!result.streamed };
  }

  globalThis.HoloLibraryBatchZip = { runFromVisibleItems, buildFilteredZip };
})();(function () {
  if (!/^\/apps\/downloads\/orders\/\d+\/?$/.test(location.pathname)) return;

  injectStyles();

  const skyPilot = document.querySelector('.sky-pilot.rte, .sky-pilot');
  if (!skyPilot) return;

  const { filterAside, mainWrap } = wrapTwoColumn(skyPilot);
  widenLibraryPageShell();
  let filterHeightRaf = 0;
  function scheduleFilterPanelHeight() {
    cancelAnimationFrame(filterHeightRaf);
    filterHeightRaf = requestAnimationFrame(() => syncFilterPanelHeight(filterAside));
  }
  scheduleFilterPanelHeight();
  window.addEventListener('resize', scheduleFilterPanelHeight, { passive: true });
  window.addEventListener('scroll', scheduleFilterPanelHeight, { passive: true });
  const statusEl = filterAside.querySelector('#holo-lib-status');
  const searchInput = filterAside.querySelector('#holo-lib-search');
  const talentBox = filterAside.querySelector('#holo-lib-talent-list');
  const talentSearch = filterAside.querySelector('#holo-lib-talent-search');

  const ROOT_GROUP_ORDER = ['ホロライブ', 'ホロスターズ', 'HOLOSTARS English', 'COVER', '卒業'];
  let catalogTalentNames = [];

  (async () => {
    try {
      statusEl.textContent = '正在載入所有分頁…';
      await fetchAllPages(statusEl);
      indexListItems();
      const talentData = await loadTalentStructure();
      catalogTalentNames = buildCatalogTalentNames(talentData.tree);
      renderTalentCheckboxes(talentBox, talentData);
      markItemsTalentMatch();
      statusEl.textContent = `共 ${countItems()} 件（已合併全部分頁）`;
      applyFilters();
      if (location.hash === '#holo-dl-probe' && globalThis.HoloOrderItemParse) {
        const probeHref = document.querySelector('a.sky-pilot-list-item[href*="order_items"]')?.href;
        if (probeHref) {
          globalThis.HoloOrderItemParse.probeOrderItemDownloads(probeHref).then((report) => {
            console.log('[holo-dl-probe]', report);
            statusEl.textContent += ' · probe logged to console';
          });
        }
      }
    } catch (err) {
      statusEl.textContent = `載入失敗：${err.message}`;
      console.error('[holo-library]', err);
    } finally {
      clearNextLinkLoading();
    }
  })();

  const unmappedLink = filterAside.querySelector('#holo-lib-unmapped-link');
  let unmappedPopupDismissed = false;

  searchInput.addEventListener('input', applyFilters);
  talentSearch.addEventListener('input', () => filterTalentCheckboxRows(talentSearch.value));
  talentBox.addEventListener('change', () => {
    unmappedPopupDismissed = false;
    applyFilters();
  });
  unmappedLink.addEventListener('click', () => {
    unmappedPopupDismissed = false;
    updateUnmappedPopup(true, searchInput.value.trim().toLowerCase(), true);
  });

  const btnBatchWav = filterAside.querySelector('#holo-lib-dl-wav');
  const btnBatchMp3 = filterAside.querySelector('#holo-lib-dl-mp3');

  function visibleListItemLinks() {
    return [...document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')].filter(
      (a) => a.style.display !== 'none'
    );
  }

  function buildFilterDownloadInfo() {
    const titleQuery = searchInput.value.trim();
    const talentNames = [
      ...new Set(
        [...talentBox.querySelectorAll('input[type="checkbox"]:checked')]
          .map((cb) => cb.dataset.nameJa)
          .filter(Boolean)
      ),
    ];
    return { titleQuery, talentNames };
  }

  const progressBox = () => filterAside.querySelector('#holo-lib-progress');
  const progressFill = () => filterAside.querySelector('#holo-lib-progress-fill');
  const progressTrack = () => filterAside.querySelector('#holo-lib-progress-track');
  const progressPct = () => filterAside.querySelector('#holo-lib-progress-pct');
  const progressText = () => filterAside.querySelector('#holo-lib-progress-text');

  function setBatchProgress(info) {
    const box = progressBox();
    const fill = progressFill();
    const track = progressTrack();
    const pctEl = progressPct();
    const textEl = progressText();
    if (!box || !fill) return;

    if (typeof info === 'string') {
      box.hidden = false;
      textEl.textContent = info;
      return;
    }

    const pct = Math.max(0, Math.min(100, info.pct ?? 0));
    box.hidden = false;
    fill.style.width = `${pct}%`;
    if (track) track.setAttribute('aria-valuenow', String(pct));
    if (pctEl) pctEl.textContent = `${pct}% `;
    if (textEl) {
      const t = info.text || '';
      textEl.textContent = t.length > 48 ? `${t.slice(0, 48)}…` : t;
      textEl.title = t.length > 48 ? t : '';
    }
  }

  function hideBatchProgress() {
    const box = progressBox();
    const fill = progressFill();
    if (box) box.hidden = true;
    if (fill) fill.style.width = '0%';
  }

  async function runLibraryZipBatch(format) {
    if (!globalThis.HoloLibraryBatchZip) {
      statusEl.textContent = 'ZIP モジュールが読み込まれていません';
      return;
    }
    const batchButtons = [btnBatchWav, btnBatchMp3];
    batchButtons.forEach((b) => {
      b.disabled = true;
    });
    setBatchProgress({ pct: 0, text: '開始…' });
    try {
      const result = await globalThis.HoloLibraryBatchZip.runFromVisibleItems(
        format,
        visibleListItemLinks,
        setBatchProgress,
        buildFilterDownloadInfo()
      );
      if (result?.cancelled) {
        statusEl.textContent = 'キャンセルしました';
        hideBatchProgress();
        return;
      }
      if (result?.stats) {
        const s = result.stats;
        setBatchProgress({ pct: 100, text: `完了 · ${s.filesOk} ファイル / ${s.products} 商品` });
        statusEl.textContent = `ZIP 完了 · ${s.filesOk} ファイル / ${s.products} 商品` + (s.filesFail ? ` · 失敗 ${s.filesFail}` : '');
      }
    } catch (err) {
      statusEl.textContent = `ZIP 失敗: ${err.message}`;
      console.error('[holo-library-batch]', err);
      hideBatchProgress();
    } finally {
      batchButtons.forEach((b) => {
        b.disabled = false;
      });
    }
  }

  btnBatchWav.addEventListener('click', () => runLibraryZipBatch('wav'));
  btnBatchMp3.addEventListener('click', () => runLibraryZipBatch('mp3'));

  function injectStyles() {
    if (document.getElementById('holo-library-styles')) return;
    const style = document.createElement('style');
    style.id = 'holo-library-styles';
    style.textContent = `
      #container:has(#holo-library-layout),
      .Container:has(#holo-library-layout),
      .holo-library-shell-wide.Container,
      #container.holo-library-shell-wide,
      .account.holo-library-shell-wide,
      .holo-library-shell-wide {
        max-width: min(1320px, calc(100vw - 40px)) !important;
        width: 100% !important;
        margin-left: auto !important;
        margin-right: auto !important;
        box-sizing: border-box;
      }
      .holo-library-layout {
        display: flex;
        gap: 20px;
        align-items: flex-start;
        width: 100%;
        max-width: min(1320px, calc(100vw - 40px));
        margin: 0 auto;
        text-align: left;
        box-sizing: border-box;
      }
      #holo-library-filter {
        flex: 0 0 280px;
        width: 280px;
        min-width: 280px;
        max-width: 280px;
        position: sticky;
        top: 16px;
        display: flex;
        flex-direction: column;
        padding: 14px;
        background: #f8f9fa;
        border: 1px solid #dadce0;
        border-radius: 10px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 13px;
        box-sizing: border-box;
        overflow: hidden;
      }
      #holo-library-filter h3,
      #holo-library-filter > label.field-label,
      #holo-library-filter > input[type="text"],
      #holo-lib-unmapped-link,
      .holo-lib-batch,
      #holo-lib-status {
        flex-shrink: 0;
      }
      #holo-library-filter > * {
        min-width: 0;
        max-width: 100%;
      }
      #holo-library-filter h3 {
        margin: 0 0 10px;
        font-size: 14px;
      }
      #holo-library-filter label.field-label {
        display: block;
        margin: 10px 0 4px;
        color: #5f6368;
        font-size: 12px;
      }
      #holo-library-filter input[type="text"] {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 10px;
        border: 1px solid #dadce0;
        border-radius: 6px;
      }
      #holo-lib-talent-list {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        border: 1px solid #dadce0;
        border-radius: 6px;
        padding: 6px 8px;
        background: #fff;
      }
      #holo-lib-talent-list label.row {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 3px 0;
        cursor: pointer;
        font-size: 12px;
      }
      #holo-lib-talent-list .holo-talent-count {
        color: #5f6368;
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }
      #holo-lib-talent-list label.row.hidden { display: none; }
      #holo-lib-talent-list .holo-talent-root { margin-bottom: 10px; }
      #holo-lib-talent-list .holo-talent-root.hidden,
      #holo-lib-talent-list .holo-talent-sub.hidden { display: none; }
      #holo-lib-talent-list .holo-talent-root-title {
        font-weight: 600;
        font-size: 12px;
        color: #202124;
        margin: 6px 0 4px;
        padding-top: 4px;
        border-top: 1px solid #e8eaed;
      }
      #holo-lib-talent-list .holo-talent-root:first-child .holo-talent-root-title {
        border-top: none;
        padding-top: 0;
        margin-top: 0;
      }
      #holo-lib-talent-list .holo-talent-sub-title {
        font-size: 11px;
        color: #5f6368;
        margin: 4px 0 2px 4px;
      }
      #holo-library-main {
        flex: 1;
        min-width: 0;
      }
      #holo-library-main .sky-pilot,
      #holo-library-layout .sky-pilot {
        max-width: none !important;
        width: 100% !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
      }
      #holo-library-main .sky-pilot-files-list {
        width: 100%;
      }
      a.holo-next-loading {
        pointer-events: none;
        opacity: 0.85;
      }
      .holo-dl-spin {
        display: inline-block;
        animation: holo-spin 0.8s linear infinite;
      }
      @keyframes holo-spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      #holo-lib-status {
        flex-shrink: 0;
        margin-top: 10px;
        color: #5f6368;
        font-size: 11px;
        line-height: 1.4;
        overflow: hidden;
        text-overflow: ellipsis;
        word-break: break-word;
        max-width: 100%;
      }
      #holo-unmapped-overlay {
        display: none;
        position: fixed;
        top: 16px;
        right: 16px;
        z-index: 100000;
        pointer-events: none;
        box-sizing: border-box;
      }
      #holo-unmapped-dialog {
        pointer-events: auto;
        width: min(380px, calc(100vw - 32px));
        max-height: min(70vh, 520px);
        background: #fff;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        display: flex;
        flex-direction: column;
        font-family: system-ui, -apple-system, sans-serif;
        overflow: hidden;
      }
      #holo-unmapped-dialog header {
        padding: 14px 16px 10px;
        border-bottom: 1px solid #e8eaed;
        position: relative;
      }
      #holo-unmapped-dialog h4 {
        margin: 0 24px 6px 0;
        font-size: 14px;
        color: #202124;
      }
      #holo-unmapped-dialog .holo-unmapped-desc {
        margin: 0;
        font-size: 11px;
        color: #5f6368;
        line-height: 1.45;
      }
      #holo-unmapped-close {
        position: absolute;
        top: 10px;
        right: 10px;
        border: none;
        background: #f1f3f4;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
      }
      #holo-unmapped-clones {
        overflow-y: auto;
        padding: 12px 16px 16px;
        text-align: left;
      }
      #holo-unmapped-clones .holo-unmapped-clone {
        display: block !important;
        margin-bottom: 10px;
        padding: 10px;
        border: 1px solid #f9ab00;
        border-radius: 8px;
        background: #fef7e0;
        text-decoration: none;
        color: inherit;
      }
      #holo-unmapped-clones .sky-pilot-file-heading {
        font-size: 12px;
        font-weight: 500;
      }
      #holo-lib-unmapped-link {
        display: none;
        margin-top: 6px;
        padding: 0;
        border: none;
        background: none;
        color: #1a73e8;
        font-size: 11px;
        cursor: pointer;
        text-align: left;
        text-decoration: underline;
      }
      .holo-lib-batch {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid #dadce0;
        width: 100%;
        min-width: 0;
        overflow: hidden;
      }
      .holo-lib-batch button {
        display: block;
        width: 100%;
        margin-top: 6px;
        padding: 8px 10px;
        border: none;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 500;
        color: #fff;
        cursor: pointer;
      }
      .holo-lib-batch button:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      #holo-lib-dl-wav { background: #0f9d58; }
      #holo-lib-dl-wav:hover:not(:disabled) { background: #0b8043; }
      #holo-lib-dl-mp3 { background: #1a73e8; }
      #holo-lib-dl-mp3:hover:not(:disabled) { background: #1557b0; }
      #holo-lib-progress {
        margin-top: 8px;
        width: 100%;
        min-width: 0;
        max-width: 100%;
        overflow: hidden;
      }
      #holo-lib-progress[hidden] {
        display: none !important;
      }
      #holo-lib-progress-track {
        height: 8px;
        background: #e8eaed;
        border-radius: 4px;
        overflow: hidden;
      }
      #holo-lib-progress-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #0f9d58, #34a853);
        border-radius: 4px;
        transition: width 0.2s ease;
      }
      #holo-lib-progress-label {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 8px;
        margin-top: 5px;
        font-size: 10px;
        color: #5f6368;
        line-height: 1.35;
        width: 100%;
        min-width: 0;
        max-width: 100%;
      }
      #holo-lib-progress-pct {
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
        color: #188038;
        font-weight: 600;
      }
      #holo-lib-progress-text {
        flex: 1 1 0;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `;
    document.head.appendChild(style);
  }

  const FILTER_STICKY_TOP_PX = 16;
  const FILTER_VIEWPORT_BOTTOM_PAD_PX = 16;
  const FILTER_PANEL_MIN_HEIGHT_PX = 280;

  function syncFilterPanelHeight(aside) {
    if (!aside) return;
    const top = Math.max(aside.getBoundingClientRect().top, FILTER_STICKY_TOP_PX);
    const h = Math.max(
      FILTER_PANEL_MIN_HEIGHT_PX,
      window.innerHeight - top - FILTER_VIEWPORT_BOTTOM_PAD_PX
    );
    aside.style.height = `${h}px`;
    aside.style.maxHeight = `${h}px`;
  }

  function wrapTwoColumn(skyPilotEl) {
    const layout = document.createElement('div');
    layout.id = 'holo-library-layout';
    layout.className = 'holo-library-layout';

    const filterAside = document.createElement('aside');
    filterAside.id = 'holo-library-filter';
    filterAside.innerHTML = `
      <h3>ライブラリーフィルター</h3>
      <label class="field-label" for="holo-lib-search">タイトル検索</label>
      <input type="text" id="holo-lib-search" placeholder="商品名の一部" autocomplete="off" />
      <label class="field-label" for="holo-lib-talent-search">タレント（複数可・OR）</label>
      <input type="text" id="holo-lib-talent-search" placeholder="タレント名で絞り込み" autocomplete="off" />
      <div id="holo-lib-talent-list"></div>
      <button type="button" id="holo-lib-unmapped-link"></button>
      <div class="holo-lib-batch">
        <span class="field-label">表示中の商品を ZIP</span>
        <button type="button" id="holo-lib-dl-wav">順次ダウンロード（WAV）</button>
        <button type="button" id="holo-lib-dl-mp3" disabled title="ZIP の MP3 は未対応。詳細ページの一括 MP3 を使用">順次ダウンロード（MP3・未対応）</button>
        <div id="holo-lib-progress" hidden>
          <div id="holo-lib-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100">
            <div id="holo-lib-progress-fill"></div>
          </div>
          <div id="holo-lib-progress-label">
            <span id="holo-lib-progress-pct"></span>
            <span id="holo-lib-progress-text"></span>
          </div>
        </div>
      </div>
      <div id="holo-lib-status">準備中…</div>
    `;

    const mainWrap = document.createElement('div');
    mainWrap.id = 'holo-library-main';

    skyPilotEl.parentNode.insertBefore(layout, skyPilotEl);
    mainWrap.appendChild(skyPilotEl);
    layout.appendChild(filterAside);
    layout.appendChild(mainWrap);

    return { filterAside, mainWrap };
  }

  function widenLibraryPageShell() {
    const layout = document.getElementById('holo-library-layout');
    if (!layout) return;
    const shells = [
      layout.closest('#container'),
      layout.closest('.Container'),
      layout.closest('.account'),
    ].filter(Boolean);
    for (const el of shells) {
      el.classList.add('holo-library-shell-wide');
    }
  }

  function findNextPageLink(root = document) {
    const loading = root.querySelector('a.holo-next-loading');
    if (loading) return loading;
    for (const a of root.querySelectorAll('a')) {
      if (/次のページへ/.test(a.textContent)) return a;
    }
    return null;
  }

  function listContainer(root = document) {
    return root.querySelector('.sky-pilot-files-list');
  }

  function itemHref(a) {
    try {
      return new URL(a.getAttribute('href'), location.origin).pathname;
    } catch {
      return a.getAttribute('href');
    }
  }

  function existingHrefs(list) {
    return new Set(
      [...list.querySelectorAll('a.sky-pilot-list-item, a[href*="/order_items/"]')].map(itemHref)
    );
  }

  function setNextLinkLoading(link, loading) {
    if (!link) return;
    if (loading) {
      link.classList.add('holo-next-loading');
      if (!link.dataset.holoOrigHtml) link.dataset.holoOrigHtml = link.innerHTML;
      link.innerHTML = '<span class="holo-dl-spin">⟳</span> 読み込み中…';
      return;
    }
    clearNextLinkLoading();
  }

  function clearNextLinkLoading() {
    const link = findNextPageLink(document);
    if (!link) return;
    link.classList.remove('holo-next-loading');
    link.style.pointerEvents = '';
    if (link.dataset.holoOrigHtml) {
      link.innerHTML = link.dataset.holoOrigHtml;
      delete link.dataset.holoOrigHtml;
    }
  }

  function finishPaginationUi() {
    clearNextLinkLoading();
    hidePagination(document);
  }

  function hidePagination(root = document) {
    const next = root.querySelector('a.holo-next-loading') || findNextPageLink(root);
    if (next) {
      const block = next.closest('p, div, nav, .pagination') || next;
      block.style.display = 'none';
    }
    for (const a of root.querySelectorAll('a')) {
      if (/前のページ/.test(a.textContent)) {
        const block = a.closest('p, div, nav') || a;
        block.style.display = 'none';
      }
    }
  }

  function nextPageUrl(root = document) {
    const link = findNextPageLink(root);
    return link ? new URL(link.getAttribute('href'), location.origin).href : null;
  }

  async function fetchAllPages(statusEl) {
    const list = listContainer();
    if (!list) throw new Error('找不到 .sky-pilot-files-list');

    const hrefs = existingHrefs(list);
    let url = nextPageUrl(document);
    let page = 1;
    const footerNext = () => findNextPageLink(document);

    while (url) {
      page += 1;
      setNextLinkLoading(footerNext(), true);
      statusEl.textContent = `正在載入第 ${page} 頁…`;

      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');

      for (const a of doc.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
        const href = itemHref(a);
        if (hrefs.has(href)) continue;
        hrefs.add(href);
        list.appendChild(a.cloneNode(true));
      }

      url = nextPageUrl(doc);
    }

    finishPaginationUi();
  }

  function indexListItems() {
    for (const a of document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
      const title =
        a.querySelector('.sky-pilot-file-heading')?.textContent.trim() ||
        a.textContent.trim().replace(/\s+/g, ' ');
      a.dataset.holoTitle = title;
    }
  }

  // shortcut: shop titles (NFC ベ) vs JSON from DOM scrape (NFD ヘ+゙) — normalize before compare
  function normalizeForMatch(str) {
    return (str || '').normalize('NFKC');
  }

  const TALENT_MATCH_PREFIX_RE = /【(?:卒業|配信活動終了|退職)】/g;

  function stripForTalentMatch(str) {
    return normalizeForMatch(str).replace(TALENT_MATCH_PREFIX_RE, '');
  }

  function normalizedIncludes(haystack, needle) {
    if (!needle) return true;
    const h = stripForTalentMatch(haystack).toLowerCase();
    const n = stripForTalentMatch(needle).toLowerCase();
    return h.includes(n);
  }

  function buildCatalogTalentNames(tree) {
    const names = new Set();
    for (const subs of Object.values(tree || {})) {
      for (const list of Object.values(subs)) {
        for (const t of list) {
          if (t.name_ja) names.add(t.name_ja);
          if (t.name_en) names.add(t.name_en);
        }
      }
    }
    return [...names];
  }

  function titleHasCatalogTalent(title) {
    if (!title || !catalogTalentNames.length) return false;
    return catalogTalentNames.some((name) => normalizedIncludes(title, name));
  }

  function markItemsTalentMatch() {
    for (const a of document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
      const title = a.dataset.holoTitle || '';
      if (titleHasCatalogTalent(title)) {
        delete a.dataset.holoNoTalent;
      } else {
        a.dataset.holoNoTalent = '1';
      }
    }
  }

  function getUnmappedItems(textQuery) {
    const q = textQuery || '';
    const rawQ = searchInput.value.trim();
    return [...document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')].filter((a) => {
      if (a.dataset.holoNoTalent !== '1') return false;
      if (!q && !rawQ) return true;
      const title = a.dataset.holoTitle || '';
      return normalizedIncludes(title, q) || (rawQ && normalizedIncludes(title, rawQ));
    });
  }

  function ensureUnmappedPopup() {
    let overlay = document.getElementById('holo-unmapped-overlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'holo-unmapped-overlay';
    overlay.innerHTML = `
      <div id="holo-unmapped-dialog" role="complementary" aria-live="polite">
        <header>
          <button type="button" id="holo-unmapped-close" aria-label="閉じる">×</button>
          <h4>タレント名が含まれない商品</h4>
          <p class="holo-unmapped-desc">
            タイトルに <code>talent-structure.json</code> のいずれのタレント名も含まれないため、タレント絞り込みではヒットしません（ユニット名・セット名のみ等）。
            <strong class="holo-unmapped-count"></strong>
          </p>
        </header>
        <div id="holo-unmapped-clones"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector('#holo-unmapped-close').addEventListener('click', () => {
      unmappedPopupDismissed = true;
      overlay.style.display = 'none';
    });
    return overlay;
  }

  function updateUnmappedPopup(talentFilterOn, textQuery, forceOpen) {
    const unmapped = getUnmappedItems(textQuery);
    const link = filterAside.querySelector('#holo-lib-unmapped-link');

    if (!talentFilterOn || unmapped.length === 0) {
      link.style.display = 'none';
      const overlay = document.getElementById('holo-unmapped-overlay');
      if (overlay) overlay.style.display = 'none';
      return;
    }

    link.style.display = 'block';
    link.textContent = `タレント名なし ${unmapped.length} 件を表示`;

    const overlay = ensureUnmappedPopup();
    const container = overlay.querySelector('#holo-unmapped-clones');
    const countEl = overlay.querySelector('.holo-unmapped-count');
    countEl.textContent = ` ${unmapped.length} 件`;
    container.innerHTML = '';

    for (const a of unmapped) {
      const clone = a.cloneNode(true);
      clone.classList.add('holo-unmapped-clone');
      clone.style.display = '';
      container.appendChild(clone);
    }

    if (!unmappedPopupDismissed || forceOpen) {
      overlay.style.display = 'block';
      if (forceOpen) unmappedPopupDismissed = false;
    }
  }

  function countItems() {
    return document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item').length;
  }

  async function loadTalentStructure() {
    const data = globalThis.HOLO_TALENT_STRUCTURE;
    if (!data) return { rootGroups: ROOT_GROUP_ORDER, tree: {} };
    const order = data.rootGroups?.length ? data.rootGroups : ROOT_GROUP_ORDER;
    return { rootGroups: order, tree: data.tree || {} };
  }

  function renderTalentCheckboxes(container, { rootGroups, tree }) {
    container.innerHTML = '';
    for (const root of rootGroups) {
      const subs = tree[root];
      if (!subs) continue;

      const rootEl = document.createElement('div');
      rootEl.className = 'holo-talent-root';

      const rootTitle = document.createElement('div');
      rootTitle.className = 'holo-talent-root-title';
      rootTitle.textContent = root;
      rootEl.appendChild(rootTitle);

      for (const [subName, talents] of Object.entries(subs)) {
        if (!talents?.length) continue;

        const subEl = document.createElement('div');
        subEl.className = 'holo-talent-sub';

        const subTitle = document.createElement('div');
        subTitle.className = 'holo-talent-sub-title';
        subTitle.textContent = subName;
        subEl.appendChild(subTitle);

        for (const t of talents) {
          const label = document.createElement('label');
          label.className = 'row';
          label.dataset.talentLabel = `${t.name_ja} ${t.name_en || ''}`.toLowerCase();
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.value = t.handle;
          cb.dataset.nameJa = t.name_ja;
          cb.dataset.nameEn = t.name_en || '';
          const span = document.createElement('span');
          span.className = 'holo-talent-name';
          span.textContent = t.name_ja;
          const countSpan = document.createElement('span');
          countSpan.className = 'holo-talent-count';
          countSpan.textContent = '';
          label.appendChild(cb);
          label.appendChild(span);
          label.appendChild(countSpan);
          subEl.appendChild(label);
        }

        rootEl.appendChild(subEl);
      }

      if (rootEl.querySelector('.holo-talent-sub')) container.appendChild(rootEl);
    }
  }

  function filterTalentCheckboxRows(query) {
    const q = query.trim().toLowerCase();
    for (const label of talentBox.querySelectorAll('label.row')) {
      const hay = label.dataset.talentLabel || '';
      label.classList.toggle('hidden', q && !hay.includes(q));
    }
    for (const sub of talentBox.querySelectorAll('.holo-talent-sub')) {
      const anyVisible = [...sub.querySelectorAll('label.row')].some((l) => !l.classList.contains('hidden'));
      sub.classList.toggle('hidden', q && !anyVisible);
    }
    for (const root of talentBox.querySelectorAll('.holo-talent-root')) {
      const anyVisible = [...root.querySelectorAll('.holo-talent-sub')].some((s) => !s.classList.contains('hidden'));
      root.classList.toggle('hidden', q && !anyVisible);
    }
  }

  function selectedTalentNames() {
    return [...talentBox.querySelectorAll('input[type="checkbox"]:checked')].flatMap((cb) => {
      const names = [cb.dataset.nameJa, cb.dataset.nameEn].filter(Boolean);
      return names;
    });
  }

  function countProductsForTalent(names, titleQuery) {
    const needles = names.filter(Boolean);
    if (!needles.length) return 0;
    const q = titleQuery || '';
    let n = 0;
    for (const a of document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
      const title = a.dataset.holoTitle || '';
      if (q && !normalizedIncludes(title, q)) continue;
      if (needles.some((name) => normalizedIncludes(title, name))) n += 1;
    }
    return n;
  }

  function updateTalentProductCounts(titleQuery) {
    for (const label of talentBox.querySelectorAll('label.row')) {
      const cb = label.querySelector('input[type="checkbox"]');
      const countEl = label.querySelector('.holo-talent-count');
      if (!cb || !countEl) continue;
      const n = countProductsForTalent([cb.dataset.nameJa, cb.dataset.nameEn], titleQuery);
      countEl.textContent = `(${n})`;
    }
  }

  function applyFilters() {
    const q = searchInput.value.trim();
    const talentNames = selectedTalentNames();
    let visible = 0;

    for (const a of document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
      const title = a.dataset.holoTitle || '';
      const textOk = !q || normalizedIncludes(title, q);
      const talentOk =
        talentNames.length === 0 || talentNames.some((name) => normalizedIncludes(title, name));
      const show = textOk && talentOk;
      a.style.display = show ? '' : 'none';
      if (show) visible += 1;
    }

    const total = countItems();
    const unmappedTotal = getUnmappedItems('').length;
    statusEl.textContent =
      talentNames.length || q
        ? `顯示 ${visible} / ${total} 件`
        : `共 ${total} 件（已合併全部分頁）`;
    if (unmappedTotal > 0 && !talentNames.length) {
      statusEl.textContent += ` · タレント名なし ${unmappedTotal} 件`;
    }

    updateUnmappedPopup(talentNames.length > 0, q);
    updateTalentProductCounts(q);
  }
})();(function () {
  if (!/\/order_items\/\d+/.test(location.pathname)) return;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function isVisible(el) {
    return el && el.offsetParent !== null;
  }

  function menuOptionForFormat(root, formatKeyword) {
    const prefix = `${formatKeyword} ファイル`;
    const candidates = [...root.querySelectorAll('a, button, [role="menuitem"], li, span')].filter((el) => {
      if (!isVisible(el)) return false;
      const text = el.textContent.trim();
      if (!text.startsWith(prefix)) return false;
      const link = el.closest('a') || (el.tagName === 'A' ? el : el.querySelector('a[href]'));
      if (link?.href) return true;
      return el.children.length === 0;
    });
    return candidates[candidates.length - 1] || null;
  }

  async function dismissOpenMenus() {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(80);
  }

  function createFloatingPanel() {
    if (document.getElementById('holo-batch-dl-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'holo-batch-dl-panel';
    Object.assign(panel.style, {
      position: 'fixed',
      right: '20px',
      bottom: '30px',
      zIndex: '99999',
      backgroundColor: 'rgba(28, 30, 34, 0.95)',
      border: '1px solid #3c4043',
      borderRadius: '10px',
      padding: '12px',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)',
      display: 'none',
      flexDirection: 'column',
      gap: '8px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      minWidth: '150px'
    });

    const title = document.createElement('div');
    title.textContent = '語音批量下載';
    Object.assign(title.style, {
      color: '#e8eaed',
      fontSize: '12px',
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: '2px'
    });

    const btnMp3 = createButton('下載全部 MP3', '#1a73e8', '#1557b0');
    const btnWav = createButton('下載全部 WAV', '#0f9d58', '#0b8043');

    const statusText = document.createElement('div');
    statusText.id = 'holo-batch-dl-status';
    statusText.textContent = '準備就緒';
    Object.assign(statusText.style, {
      color: '#9aa0a6',
      fontSize: '11px',
      textAlign: 'center',
      marginTop: '2px'
    });

    btnMp3.addEventListener('click', () => runBatchDownload('MP3', statusText, [btnMp3, btnWav]));
    btnWav.addEventListener('click', () => runBatchDownload('WAV', statusText, [btnMp3, btnWav]));

    panel.appendChild(title);
    panel.appendChild(btnMp3);
    panel.appendChild(btnWav);
    panel.appendChild(statusText);
    document.body.appendChild(panel);
  }

  function createButton(text, bgColor, hoverColor) {
    const btn = document.createElement('button');
    btn.textContent = text;
    Object.assign(btn.style, {
      backgroundColor: bgColor,
      color: '#ffffff',
      border: 'none',
      borderRadius: '6px',
      padding: '8px 12px',
      fontSize: '13px',
      fontWeight: '500',
      cursor: 'pointer',
      transition: 'background-color 0.15s'
    });
    btn.addEventListener('mouseenter', () => (btn.style.backgroundColor = hoverColor));
    btn.addEventListener('mouseleave', () => (btn.style.backgroundColor = bgColor));
    return btn;
  }

  async function runBatchDownload(formatKeyword, statusEl, buttons) {
    const icons = Array.from(document.querySelectorAll('div.action-icon')).filter(
      (el) => el.offsetParent !== null
    );

    if (icons.length === 0) {
      statusEl.textContent = '找不到下載圖示';
      return;
    }

    buttons.forEach((b) => {
      b.disabled = true;
      b.style.opacity = '0.6';
      b.style.cursor = 'not-allowed';
    });

    let successCount = 0;

    for (let i = 0; i < icons.length; i++) {
      statusEl.textContent = `下載中：${i + 1} / ${icons.length}`;
      const icon = icons[i];
      const trackRoot = icon.closest('div.track') || icon.parentElement || document.body;

      await dismissOpenMenus();
      icon.scrollIntoView({ behavior: 'auto', block: 'center' });
      await sleep(150);

      icon.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
      icon.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
      icon.click();

      let targetOption = null;
      for (let attempt = 0; attempt < 30; attempt++) {
        await sleep(80);
        targetOption = menuOptionForFormat(trackRoot, formatKeyword);
        if (!targetOption) targetOption = menuOptionForFormat(document, formatKeyword);
        if (targetOption) break;
      }

      if (targetOption) {
        const link = targetOption.closest('a[href]') || targetOption.querySelector?.('a[href]');
        const clickable = link || targetOption.closest('li, [role="menuitem"], a, button') || targetOption;
        clickable.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
        clickable.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
        clickable.click();
        successCount++;
      }

      await dismissOpenMenus();
      await sleep(1800);
    }

    statusEl.textContent = `完成！(${successCount}/${icons.length})`;
    buttons.forEach((b) => {
      b.disabled = false;
      b.style.opacity = '1';
      b.style.cursor = 'pointer';
    });
  }

  createFloatingPanel();
  setInterval(() => {
    const panel = document.getElementById('holo-batch-dl-panel');
    if (!panel) return;
    const hasIcons = document.querySelectorAll('div.action-icon').length > 0;
    panel.style.display = hasIcons ? 'flex' : 'none';
  }, 1000);
})();