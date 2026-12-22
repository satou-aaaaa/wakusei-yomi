// 惑星よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、国立天文台 暦計算室「惑星現象」(faq/phenomena.html)・暦Wiki「最大離角」に書いてあることだけ（2026-12-11 に読んだ。要点は共有フォルダ games/wakusei-research.md）。
// 次の衝の日付などの予報は古くなるので出さない。どの惑星が内惑星か・外惑星かは出さない（読んだページに書いていないため）。太陽系くらべ・月の形よみ・流星群よみとは重ねない。
// 1問は、手がかり（位置・見え方・動き）から惑星現象の名前（6つ）を選ぶ（留以外は正解したら2段目「地球から見て、太陽に対してどこ？」）か、決まりの問いに答える。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    fa: ["国立天文台 暦計算室「惑星現象」", "https://eco.mtk.nao.ac.jp/koyomi/faq/phenomena.html"],
    sai: ["国立天文台 暦Wiki「最大離角」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/CFC7C0B12FBAC7C2E7CEA5B3D1.html"],
  };

  // 1段目の答えになる惑星現象（番号：0内合 1外合 2衝 3東方最大離角 4西方最大離角 5留）
  const TERMS = ["内合", "外合", "衝", "東方最大離角", "西方最大離角", "留"];
  // まぎらわしい相手（むずかしいは必ず選び肢に入れる）
  const PAIR = { 0: 1, 1: 0, 2: 1, 3: 4, 4: 3, 5: 2 };
  // 2段目の答え（1段目の答えから決まる。留は太陽との位置で決まる現象ではないので2段目なし）
  const GRPOF = { 0: "s0", 1: "s0", 2: "s3", 3: "s1", 4: "s2", 5: null };

  // 2段目「地球から見て、太陽に対してどこ？」の5つ。名前と sub に1段目の答えの言葉を書かない
  const GROUPS = {
    s0: { name: "太陽と同じ方向", sub: "太陽に重なって見える向き" },
    s1: { name: "太陽の東側", sub: "夕方、西の空に見える側" },
    s2: { name: "太陽の西側", sub: "明け方、東の空に見える側" },
    s3: { name: "太陽の反対側", sub: "太陽と向きが180°ちがう" },
    s4: { name: "太陽と直角", sub: "太陽と向きが90°・270°ちがう" },
  };
  const GRP_WHY = {
    s0: "太陽と惑星の地心視黄経が等しくなるとき、地球から見て惑星は太陽と同じ方向に来ます。",
    s1: "内惑星が太陽の東側にあるとき、太陽が沈んだ後の夕方、西の空に見えます。",
    s2: "内惑星が太陽の西側にあるとき、太陽が昇る前の明け方、東の空に見えます。",
    s3: "太陽と外惑星の地心視黄経の差が180°になるとき、地球から見て惑星は太陽と反対側に来ます。",
    s4: "太陽と外惑星の地心視黄経の差が90°・270°になる瞬間は、矩といいます。",
  };
  const GSRC = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, ["fa"]]));
  const GK = Object.keys(GROUPS);

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  // part:freshTag:begin（shared-workflows の template/parts/data/freshTag.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function freshTag(tag, from) { const m = /\|(\d{4}-\d\d-\d\d):/.exec(String(tag || "")); return !m || m[1] >= from; }
  // part:freshTag:end
  // 数の選び肢は、2026-12-24 以降の日と練習だけ「正解より小さい選び肢の数」をどれも同じ割合にする（正解がいつも大きさの真ん中、をなくす。過去の日の問題は変えない）
  let FRESH = false;
  const numOf = (o) => { const ms = String(o).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?万?/g); return ms && ms.length === 1 ? parseFloat(ms[0]) * (ms[0].endsWith("万") ? 1e4 : 1) : NaN; };
  function wrongOf(R, ans, ws, n) {
    const u = [...new Set(ws)].filter((x) => x !== ans), byNum = new Map(u.map((x) => [numOf(x), x]));
    if (!FRESH || typeof ans !== "string" || !Number.isFinite(numOf(ans)) || byNum.has(NaN) || byNum.size !== u.length || byNum.size < n || byNum.has(numOf(ans))) return pickN(R, ws, n);
    return wrongByRank(R, numOf(ans), [...byNum.keys()], n).map((v) => byNum.get(v));
  }
  const MEDIA = { ichi: "太陽との位置", mie: "見え方", ugoki: "見かけの動き", kime: "決まり" };

  // 言葉の選び肢：やさしいは3つ、ふつう・むずかしいは4つ。むずかしいはまぎらわしい相手 p を必ず入れる
  function distract(R, a, lv, p) {
    const all = TERMS.map((_, i) => i).filter((i) => i !== a);
    if (lv === 0) return pickN(R, all, 2);
    if (lv === 2) return [p, ...pickN(R, all.filter((i) => i !== p), 2)];
    return pickN(R, all, 3);
  }
  // 惑星現象の名前を選ぶ問題。QS[a]：答えが a のときの問いの言い方（2つ以上）。as：出す答えの番号
  function nameQ(col, as, QS) {
    return (R, lv) => {
      const a = as[ri(R, 0, as.length - 1)], si = ri(R, 0, QS[a].length - 1), ds = distract(R, a, lv, PAIR[a]), q = QS[a][si];
      return { type: "act", media: MEDIA[col], q, opts: shuffle(R, [a, ...ds]).map((i) => TERMS[i]), ans: TERMS[a], grp: GRPOF[a] && !q.includes(GROUPS[GRPOF[a]].name) ? GRPOF[a] : null, rev: false, v: `${a}.${si}:${ds.join(".")}` };
    };
  }
  // 決まりの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  // more：数の選び肢で、正解が大きさの真ん中ばかりにならないよう足した候補（2026-12-24 以降の日と練習だけ使う。過去の日の問題は変えない）
  function fact(sit, ans, ws, more = []) {
    return (R, lv) => {
      const all = FRESH ? ws.concat(more) : ws, si = ri(R, 0, sit.length - 1), ds = wrongOf(R, ans, all, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA.kime, q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => all.indexOf(d)).join(".")}` };
    };
  }
  // A：惑星現象の名前を答える問題。F：決まりの問題
  const A = (id, lv, col, name, look, key, why, src, make) => ({ id, lv, a: 0, ans: null, grp: null, col, name, look, key, why, src, make });
  const F = (id, lv, name, look, key, why, src, make) => ({ id, lv, a: -1, ans: null, grp: null, col: "kime", name, look, key, why, src, make });
  const NA = "国立天文台 暦計算室では、";

  const KINDS = [
    // ---- やさしい ----
    A("ichi", 0, "ichi", "太陽との位置", "地球から見て、惑星が太陽のどちらに来るかを考えます。", "同じ方向なら合（近くを通れば内合・遠くを通れば外合）、反対側なら衝です。",
      NA + "合は、地球から見て惑星が太陽と同じ方向に来るときで、太陽より近くを通る内合と、遠くを通る外合があるとしています。衝は、外惑星が太陽と反対側に来るときです。", ["fa"],
      nameQ("ichi", [0, 1, 2], {
        0: ["惑星が太陽と同じ方向に来て、太陽より近くを通るときは？", "地球から見て、惑星が太陽と同じ方向で、太陽より近くを通る位置は？"],
        1: ["惑星が太陽と同じ方向に来て、太陽より遠くを通るときは？", "地球から見て、惑星が太陽と同じ方向で、太陽より遠くを通る位置は？"],
        2: ["地球から見て、外惑星が太陽と反対側に来るときは？", "外惑星が、地球から見て太陽の反対側にあるときは？"],
      })),
    A("mie", 0, "mie", "見え方", "夕方か明け方か、いつ見えるかを手がかりにします。", "夕方、西の空に見えるのは太陽の東側、明け方、東の空に見えるのは太陽の西側です。外惑星が一晩中見えるのは衝のころです。",
      NA + "東方最大離角のころは夕方西の空に、西方最大離角のころは明け方東の空にあり、衝のころは真夜中ごろに南中してほぼ一晩中見えるとしています。", ["fa", "sai"],
      nameQ("mie", [2, 3, 4], {
        2: ["真夜中ごろに南中し、ほぼ一晩中見える外惑星の位置は？", "外惑星が一晩中見えて、真夜中ごろに南中するのは、どの位置のとき？"],
        3: ["内惑星が太陽からもっとも離れて、夕方、西の空に見えるときは？", "日が沈んだ後の夕方、西の空に見える内惑星の、太陽からもっとも離れたときは？"],
        4: ["内惑星が太陽からもっとも離れて、明け方、東の空に見えるときは？", "日が昇る前の明け方、東の空に見える内惑星の、太陽からもっとも離れたときは？"],
      })),
    A("ugoki", 0, "ugoki", "見かけの動き", "空での動く向きに注目します。", "順行と逆行が入れ替わる瞬間です。",
      NA + "留は、惑星の地心視赤経の時間変化が0となる瞬間で、順行と逆行が入れ替わるとしています。", ["fa"],
      nameQ("ugoki", [5], { 5: ["惑星の見かけの動きが、順行から逆行へ（または逆行から順行へ）入れ替わる瞬間は？", "惑星の順行と逆行が入れ替わるときは？", "惑星の見かけの動きの向きが入れ替わる瞬間は？"] })),
    // ---- ふつう ----
    A("hidari", 1, "ichi", "太陽の東と西", "太陽から見て東か西かで、見える時間帯も変わります。", "東側は夕方の西の空、西側は明け方の東の空です。",
      NA + "地球から見て内惑星が太陽の東側にあるときを東方最大離角、西側にあるときを西方最大離角とするとしています。", ["fa"],
      nameQ("ichi", [3, 4], {
        3: ["地球から見て、内惑星が太陽の東側にもっとも離れるときは？", "内惑星が太陽の東側にあって、太陽から見かけの角距離が最大になるときは？"],
        4: ["地球から見て、内惑星が太陽の西側にもっとも離れるときは？", "内惑星が太陽の西側にあって、太陽から見かけの角距離が最大になるときは？"],
      })),
    A("kou", 1, "ichi", "地心視黄経", "地心視黄経は、地球から見た黄道上の向きです。", "太陽と等しければ合、差が180°なら衝です。",
      NA + "合は、太陽と惑星の地心視黄経が等しくなる瞬間で、太陽より近くを通る内合と、遠くを通る外合があるとしています。", ["fa"],
      nameQ("ichi", [0, 1, 2], {
        0: ["太陽と惑星の地心視黄経が等しくなり、惑星が太陽より近くを通るのは？", "地心視黄経が太陽と等しくなる合のうち、太陽より近くを通るものは？"],
        1: ["太陽と惑星の地心視黄経が等しくなり、惑星が太陽より遠くを通るのは？", "地心視黄経が太陽と等しくなる合のうち、太陽より遠くを通るものは？"],
        2: ["太陽と外惑星の地心視黄経の差が180°になる瞬間は？", "外惑星の地心視黄経が太陽と180°ちがう瞬間は？"],
      })),
    A("aka", 1, "ugoki", "地心視赤経", "赤経の変化が止まる瞬間です。", "地心視赤経の時間変化が0になるとき、順行と逆行が入れ替わります。",
      NA + "留は、惑星の地心視赤経の時間変化が0となる瞬間で、順行と逆行が入れ替わるとしています。", ["fa"],
      nameQ("ugoki", [5], { 5: ["惑星の地心視赤経の時間変化が0となる瞬間は？", "地心視赤経の時間変化が0になるのは、どの瞬間？", "惑星の地心視赤経の変化が0になるときは？"] })),
    F("dare", 1, "最大離角のある惑星", "太陽に近い側をまわる惑星です。", "最大離角は、太陽と内惑星のあいだの角が最大になる瞬間です。",
      NA + "最大離角は、太陽と内惑星との地心真角距離が最大となる瞬間、すなわち内惑星が太陽からもっとも離れて見えるときとしています。", ["fa"],
      fact(["太陽からもっとも離れて見える「最大離角」があるのは、どの惑星？", "最大離角が起こるのは、どの惑星？", "太陽と惑星の角が最大になる最大離角があるのは？"], "内惑星", ["外惑星", "月", "地球", "すい星"])),
    // ---- むずかしい ----
    A("kuwashii", 2, "mie", "見え方と位置", "位置と見え方の両方から決まります。", "太陽の東側なら夕方の西の空、西側なら明け方の東の空、反対側なら一晩中です。",
      NA + "内惑星は東方最大離角のころは夕方西の空に、西方最大離角のころは明け方東の空にあり、外惑星は衝のころ真夜中ごろに南中するとしています。", ["fa", "sai"],
      nameQ("mie", [0, 1, 2, 3, 4], {
        0: ["太陽より近くを通る合の瞬間は？", "太陽と同じ方向で、太陽より近くを通る位置は？"],
        1: ["太陽より遠くを通る合の瞬間は？", "太陽と同じ方向で、太陽より遠くを通る位置は？"],
        2: ["太陽と外惑星の地心視黄経の差が180°で、真夜中ごろ南中するのは？", "外惑星が太陽の反対側に来て、ほぼ一晩中見えるときは？"],
        3: ["太陽と内惑星の地心真角距離が最大で、内惑星が太陽の東側にあるときは？", "内惑星が太陽の東側にもっとも離れ、夕方、西の空に見えるのは？"],
        4: ["太陽と内惑星の地心真角距離が最大で、内惑星が太陽の西側にあるときは？", "内惑星が太陽の西側にもっとも離れ、明け方、東の空に見えるのは？"],
      })),
    F("kakudo", 2, "衝の角度", "衝は、太陽の反対側です。", "反対側は、地心視黄経の差が180°です。",
      NA + "衝は、太陽と外惑星の地心視黄経の差が180°となる瞬間としています。", ["fa"],
      fact(["太陽と外惑星の地心視黄経の差が何度になる瞬間を「衝」という？", "衝は、太陽と外惑星の地心視黄経の差が何度のとき？", "外惑星が太陽の反対側に来る衝は、黄経の差が何度？"], "180°", ["0°", "45°", "90°", "270°"])),
    F("ya", 2, "矩", "直角の位置です。", "差が90°・270°になる瞬間は、矩といいます。",
      NA + "矩は、太陽と外惑星の地心視黄経の差がそれぞれ90°、270°となる瞬間としています。", ["fa"],
      fact(["太陽と外惑星の地心視黄経の差が90°、270°となる瞬間は？", "外惑星が太陽と直角の向きに来る瞬間は？", "黄経の差が90°と270°になる瞬間を何という？"], "矩", ["合", "衝", "留", "最大離角"])),
    F("gou0", 2, "合", "太陽と同じ向きです。", "地心視黄経が太陽と等しくなる瞬間を合といいます。",
      NA + "合は、太陽と惑星との地心視黄経が等しくなる瞬間、すなわち地球から見て惑星が太陽と同じ方向に来るときとしています。", ["fa"],
      fact(["太陽と惑星の地心視黄経が等しくなる瞬間は？", "地球から見て、惑星が太陽と同じ方向に来る瞬間を何という？", "太陽と惑星の地心視黄経が同じになる瞬間を何という？"], "合", ["衝", "矩", "留", "最大離角"])),
    F("yoru", 2, "衝のころの南中", "衝は、太陽の反対側です。", "太陽の反対側にある惑星は、真夜中ごろに南中します。",
      NA + "衝のころの外惑星は、真夜中ごろに南中し、ほぼ一晩中見えるとしています。", ["fa"],
      fact(["衝のころの外惑星は、いつごろ南中する？", "外惑星が衝のとき、南中するのは？", "衝のころ、外惑星はいつごろ空の南に来る？"], "真夜中ごろ", ["夕方", "明け方", "正午ごろ", "日の出の直後"])),
    F("toki", 2, "内惑星が見える時間", "太陽の近くにしか見えません。", "内惑星は、太陽が沈んだ直後か昇る直前に限られます。",
      NA + "最大離角のころの内惑星が見える時間は、太陽が沈んだ直後か昇る直前に限られるとしています。", ["sai"],
      fact(["最大離角のころの内惑星が見える時間は、いつに限られる？", "内惑星が見えるのは、いつに限られる？", "太陽に近い内惑星は、どんなときに見える？"], "太陽が沈んだ直後か昇る直前", ["真夜中ごろ", "正午ごろ", "一晩中", "日の入りの2時間後"])),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "t2|2026-12-07:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    FRESH = freshTag(tag, "2026-12-24");
    const p = k.make(rng(seedOf(tag)), k.lv), grp = p.grp || null;
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, ...p, grp, gwhy: grp ? p.gwhy || GRP_WHY[grp] : "", src: [...new Set([...k.src, ...(grp ? GSRC[grp] : [])])].map((s) => SRC[s]) };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const WKY = { KINDS, BY, GROUPS, GRP_WHY, GSRC, LV, SRC, TERMS, ORGS: TERMS, PAIR, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = WKY; else root.WKY = WKY;
})(typeof self !== "undefined" ? self : this);
