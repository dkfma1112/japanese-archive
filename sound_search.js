/* 한국어 발음 검색 (일어·중어 공용). Index.html 안에 그대로 넣어 쓴다(Apps Script 화면에서도 돌아가게).
   저장된 읽기(일어 후리가나 [かな], 중어 병음 [pīn])와 사용자가 친 한글/로마자를 같은 "느슨한 발음 키"로 바꿔 비교한다.
   키 알파벳: 자음 K T P J S H N M R, 모음 a i u e o, 반모음 y w. 받침 ㄴ/ㅇ/ㅁ(ん, -n, -ng)은 모두 N. */
(function (root) {
  'use strict';
  // ---------- 한글 → 키 ----------
  var CHO = ['K','K','N','T','T','R','M','P','P','S','S','','J','J','J','K','T','P','H'];
  //         ㄱ  ㄲ  ㄴ  ㄷ  ㄸ  ㄹ  ㅁ  ㅂ  ㅃ  ㅅ  ㅆ  ㅇ  ㅈ  ㅉ  ㅊ  ㅋ  ㅌ  ㅍ  ㅎ
  var JUNG = ['a','e','ya','ye','o','e','yo','ye','o','wa','we','we','yo','u','wo','we','wi','yu','u','i','i'];
  //          ㅏ  ㅐ   ㅑ   ㅒ   ㅓ  ㅔ   ㅕ   ㅖ   ㅗ  ㅘ   ㅙ   ㅚ   ㅛ   ㅜ  ㅝ   ㅞ   ㅟ   ㅠ   ㅡ  ㅢ  ㅣ
  var JONG = ['', '', '', '', 'N', 'N', 'N', '', '', '', '', '', '', '', '', '', 'N', '', '', '', '', 'N', '', '', '', '', '', ''];
  //           -  ㄱ  ㄲ  ㄳ  ㄴ   ㄵ   ㄶ   ㄷ  ㄹ ㄺ ㄻ ㄼ ㄽ ㄾ ㄿ ㅀ  ㅁ   ㅂ ㅄ ㅅ ㅆ  ㅇ   ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ
  function hangulKey(s, lang) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i) - 0xAC00;
      if (c < 0 || c > 11171) { if (/[a-z]/i.test(s[i])) return null; continue; }
      var cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28), jong = c % 28;
      var k = CHO[cho];
      if (lang === 'ja' && cho === 10) k = 'J';            // ㅆ: 일어에서는 つ(쓰/츠/쯔)
      var vw = JUNG[jung]; if (lang === 'zh' && jung === 6) vw = jong === 21 && /[SJ]/.test(k) ? 'o' : 'ye';   // ㅕ: 중어 ian(뎬, 셴), 셩·졍=sheng·zheng
      if (lang === 'zh' && jong === 8) { out += k + vw + 'R'; continue; } // 얼(er)
      out += k + vw + JONG[jong];
    }
    return loosen(out, lang);
  }
  // ---------- 일어 가나 → 키 ----------
  var KANA = {
    'あ':'a','い':'i','う':'u','え':'e','お':'o','か':'Ka','き':'Ki','く':'Ku','け':'Ke','こ':'Ko',
    'さ':'Sa','し':'Si','す':'Su','せ':'Se','そ':'So','た':'Ta','ち':'Ji','つ':'Ju','て':'Te','と':'To',
    'な':'Na','に':'Ni','ぬ':'Nu','ね':'Ne','の':'No','は':'Ha','ひ':'Hi','ふ':'Hu','へ':'He','ほ':'Ho',
    'ま':'Ma','み':'Mi','む':'Mu','め':'Me','も':'Mo','や':'ya','ゆ':'yu','よ':'yo',
    'ら':'Ra','り':'Ri','る':'Ru','れ':'Re','ろ':'Ro','わ':'wa','ゐ':'i','ゑ':'e','を':'o','ん':'N',
    'が':'Ka','ぎ':'Ki','ぐ':'Ku','げ':'Ke','ご':'Ko','ざ':'Ja','じ':'Ji','ず':'Ju','ぜ':'Je','ぞ':'Jo',
    'だ':'Ta','ぢ':'Ji','づ':'Ju','で':'Te','ど':'To','ば':'Pa','び':'Pi','ぶ':'Pu','べ':'Pe','ぼ':'Po',
    'ぱ':'Pa','ぴ':'Pi','ぷ':'Pu','ぺ':'Pe','ぽ':'Po','ゔ':'Pu',
    'ぁ':'a','ぃ':'i','ぅ':'u','ぇ':'e','ぉ':'o','っ':'','ー':'','ゎ':'wa'
  };
  var SMALL = {'ゃ':'a','ゅ':'u','ょ':'o'};
  function kanaKey(s) {
    s = s.replace(/[\u30A1-\u30F6]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0x60); });
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (SMALL[ch]) {                                      // きゃ → Kya, しゃ → Sya
        out = out.replace(/i$/, '') + 'y' + SMALL[ch];
        continue;
      }
      if (KANA[ch] != null) out += KANA[ch];
    }
    return loosen(out, 'ja');
  }
  // 후리가나 붙은 표기 → 가나 읽기: 食[た]べる → たべる, 返済[へんさい] → へんさい
  function jaReading(text) {
    return String(text || '').replace(/[^\[\]\s]*?([\u3400-\u9FFF々〆ヶ]+)\[([^\]]*)\]/g, function (m, kanji, kana) {
      return m.slice(0, m.length - kanji.length - kana.length - 2) + kana;
    }).replace(/[\u3400-\u9FFF々〆ヶ]/g, '');
  }
  // ---------- 중어 병음 → 키 ----------
  var INI = {b:'P',p:'P',m:'M',f:'P',d:'T',t:'T',n:'N',l:'R',g:'K',k:'K',h:'H',j:'J',q:'J',x:'J',
             zh:'J',ch:'J',sh:'J',r:'R',z:'J',c:'J',s:'J',y:'',w:''};
  function pinyinKey(s) {
    s = String(s || '').toLowerCase().replace(/[üǖǘǚǜ]|u:/g, 'v').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var out = '', re = /(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?([aeiouv]+)(ng|n|r(?![aeiouv]))?/g, m;
    while ((m = re.exec(s))) {
      var ini = m[1] || '', fin = m[2], coda = m[3] || '';
      var v = fin;
      if (ini === 'y') v = ('y' + fin).replace(/^yi/, 'i').replace(/^yu/, 'v').replace(/^y/, 'i');
      if (ini === 'w') v = ('w' + fin).replace(/^wu/, 'u').replace(/^w/, 'u');
      if (/^[jqx]$/.test(ini)) v = v.replace(/^u/, 'v');      // ju, qu, xu = jü
      if (coda === 'n' && (v === 'ia' || v === 'ya' || (ini === 'y' && fin === 'a'))) v = v === 'a' ? 'ie' : v.replace(/a$/, 'e'); // ian·yan 은 '엔'(첸, 뎬, 옌)
      v = v.replace(/v/g, 'wi').replace(/iu$/, 'iou').replace(/ui$/, 'uei').replace(/^un$/, 'uen');
      v = v.replace(/^i(?=[aeo])/, 'y').replace(/^u(?=[aeo])/, 'w').replace(/^wie/, 'we');
      if (/^e(ng|n|r)?$/.test(v + coda) || v === 'e') v = 'o';              // e = 어/으 (en 언, eng 엉, er 얼)
      out += (INI[ini] != null ? INI[ini] : '') + v + (coda === 'ng' || coda === 'n' ? 'N' : coda === 'r' ? 'R' : '');
    }
    return loosen(out, 'zh');
  }
  // ---------- 공통: 표기 차이 묶기 ----------
  function loosen(k, lang) {
    if (lang === 'ja') {
      k = k.replace(/([SJ])u/g, '$1u')                       // 스/수, 즈/주 는 이미 u
        .replace(/ou/g, 'o').replace(/ei/g, 'e')             // 장음: 도우=도, 에이=에
        .replace(/([aiueo])\1+/g, '$1')                      // 수우=수, 오오=오
        .replace(/([SJ])y([auo])/g, '$1$2')                  // 샤=사, 쟈=자
        .replace(/([SJ])wi/g, '$1i')                          // 쉬=시
        .replace(/N+/g, 'N');
    } else {
      k = k.replace(/S/g, 'J')                               // zh/z/j, ch/c/q, sh/s/x 한 묶음
        .replace(/J(?:yu|u|wi)y?e/g, 'Jwe')                   // 쉐=쉬에=슈에 (xue, jue, que)
        .replace(/iy?e/g, 'ye')                              // 디엔=뎬, 치엔=쳰
        .replace(/Jy/g, 'J').replace(/Ji/g, 'Ju')            // 지=즈, 시=스, 샤=사
        .replace(/(wi|yu|u)ye/g, 'we').replace(/wie/g, 'we').replace(/yue/g, 'we').replace(/ywe/g, 'we').replace(/ie/g, 'ye')
        .replace(/ou/g, 'o').replace(/ei/g, 'e').replace(/uo/g, 'wo').replace(/ua/g, 'wa')
        .replace(/wi/g, 'o')                                 // ü: 취=추=츄, 뉘=누, 위=우
        .replace(/u/g, 'o').replace(/yo/g, 'o')              // 웅=옹, 우=오, 요=오 (초보가 헷갈리기 쉬움)
        .replace(/[aeo]R/g, 'R')                             // er: 얼=알=어ㄹ
        .replace(/([KTPJHNMR])ye/g, '$1e')                   // 뎬=덴, 몐=멘
        .replace(/([aieo])\1+/g, '$1').replace(/N+/g, 'N');
    }
    return k;
  }
  function itemKey(text, lang) {
    if (lang === 'ja') return kanaKey(jaReading(text));
    var py = []; String(text || '').replace(/\[([^\]]*)\]/g, function (m, p) { py.push(p); return m; });
    if (!py.length) return '';
    var joined = py.join(' '), k1 = pinyinKey(joined);
    if (!/(^|[^a-z])f|[aeiou]f/i.test(joined.normalize('NFD'))) return k1;
    var k2 = pinyinKey(joined.normalize('NFD').replace(/f/gi, 'h'));   // f 는 '푸'로도 '후'로도 적으니 둘 다
    return k2 === k1 ? k1 : [k1, k2];
  }
  function queryKey(q, lang) {
    q = String(q || '').trim();
    if (!q) return '';
    if (/[\uAC00-\uD7A3]/.test(q)) return hangulKey(q.replace(/\s+/g, ''), lang) || '';
    if (lang === 'zh' && /^[a-zA-Z\u00C0-\u024F\s']+$/.test(q)) return pinyinKey(q);
    if (lang === 'ja' && /^[\u3040-\u30FFー\s]+$/.test(q)) return kanaKey(q);
    return '';
  }
  // 0 = 발음 완전 일치, 1 = 앞부분 일치, 2 = 포함, -1 = 아님
  function soundRank(key, qk) {
    if (Array.isArray(key)) { var best = -1; key.forEach(function (k) { var r = soundRank(k, qk); if (r >= 0 && (best < 0 || r < best)) best = r; }); return best; }
    if (!key || !qk || qk.replace(/[aiueoyw]/g, '').length < 1 || qk.length < 2) return -1;
    var at = key.indexOf(qk);
    return key === qk ? 0 : at === 0 ? 1 : at > 0 && qk.length >= 4 ? 2 : -1;   // 한 글자짜리는 앞부분만
  }
  root.vocaSound = {itemKey: itemKey, queryKey: queryKey, soundRank: soundRank, _hangul: hangulKey, _kana: kanaKey, _pinyin: pinyinKey};
})(typeof window !== 'undefined' ? window : globalThis);
